# Integração da API com Mendix

## Endereço e contrato

Configure uma constante de ambiente com a **origem** da API, sem barra final nem `/api/v1`. Use o caminho completo de cada operação, tal como está no OpenAPI.

| Ambiente | Origem |
|---|---|
| Desenvolvimento | `http://localhost:3000` |
| Mendix em Docker/WSL | `http://host.docker.internal:3000`, se o runtime resolver esse nome |
| Render | `https://ginasio-udl8.onrender.com` |

Importe [docs/openapi.yaml](openapi.yaml) num **Consumed REST Service** do módulo de integração no Studio Pro. Em versões em que a importação ou o mapeamento automático não cubram os filtros, os erros ou as respostas 201/204, use **Call REST Service** e inspecione `$latestHttpResponse`. Em chamadas server-side, CORS não interfere. Para chamadas de navegador, configure a origem exata do Mendix em `CORS_ORIGINS`. Mantenha HTTPS no Render. [Consumed REST Service](https://docs.mendix.com/refguide/consumed-rest-service/) · [Call REST Service](https://docs.mendix.com/refguide/call-rest-action/)

## Catálogo das 35 operações

**JWT** indica qualquer conta ativa. **A**, **G** e **V** correspondem a ADMIN, GESTOR e VISUALIZADOR. As respostas listadas são as de sucesso, salvo os resultados específicos do Vendus. Consulte os esquemas e erros de cada operação no [OpenAPI](openapi.yaml) e as regras no [catálogo](API_ENDPOINTS.md).

| Método | Caminho | Acesso | Resposta |
|---|---|---|---|
| GET | `/health` | Público | 200 |
| GET | `/api/v1/health` | Público | 200 |
| GET | `/health/db` | JWT | 200 |
| GET | `/api/v1/health/db` | JWT | 200 |
| POST | `/api/v1/auth/bootstrap-admin` | Segredo temporário | 201 |
| POST | `/api/v1/auth/login` | Público | 200 |
| GET | `/api/v1/auth/me` | JWT | 200 |
| POST | `/api/v1/auth/logout` | Bearer opcional | 204 |
| GET | `/api/v1/utilizadores` | A | 200 |
| POST | `/api/v1/utilizadores` | A | 201 |
| GET | `/api/v1/utilizadores/{id}` | A | 200 |
| PATCH | `/api/v1/utilizadores/{id}` | A | 200 |
| DELETE | `/api/v1/utilizadores/{id}` | A | 204 |
| GET | `/api/v1/clientes` | A, G, V | 200 |
| POST | `/api/v1/clientes` | A, G | 201 |
| GET | `/api/v1/clientes/{id}` | A, G, V | 200 |
| PATCH | `/api/v1/clientes/{id}` | A, G | 200 |
| DELETE | `/api/v1/clientes/{id}` | A | 204 |
| GET | `/api/v1/clientes/{id}/leads` | A, G, V | 200 |
| GET | `/api/v1/clientes/{id}/faturas` | A, G | 200 |
| GET | `/api/v1/leads` | A, G, V | 200 |
| POST | `/api/v1/leads` | A, G | 201 |
| GET | `/api/v1/leads/{id}` | A, G, V | 200 |
| PATCH | `/api/v1/leads/{id}` | A, G | 200 |
| DELETE | `/api/v1/leads/{id}` | A | 204 |
| POST | `/api/v1/leads/{id}/tentativas-contacto` | A, G | 200 |
| PATCH | `/api/v1/leads/{id}/estado` | A, G | 200 |
| GET | `/api/v1/faturas` | A, G | 200 |
| POST | `/api/v1/faturas` | A | 201 |
| GET | `/api/v1/faturas/{id}` | A, G | 200 |
| PATCH | `/api/v1/faturas/{id}` | A | 200 |
| GET | `/api/v1/integracoes/vendus/estado` | A | 200 |
| POST | `/api/v1/integracoes/vendus/clientes/{id}/sincronizar` | A | 200 em mock |
| POST | `/api/v1/integracoes/vendus/faturas` | A | 201 na primeira simulação; 200 na repetição; 501 para emissão |
| GET | `/api/v1/integracoes/vendus/faturas/{id}/estado` | A | 200 em mock |

## Bootstrap, JWT e autorização

1. **Inicialização.** Num ambiente novo, um operador configura temporariamente `ADMIN_BOOTSTRAP_SECRET` no servidor e chama `POST /api/v1/auth/bootstrap-admin` com `Authorization: Bootstrap <segredo>` e um objeto JSON com `username` e `password`. A primeira chamada válida devolve 201 e cria o ADMIN. Uma nova chamada autorizada com o segredo ainda ativo devolve 409 `BOOTSTRAP_CONCLUIDO`. Retire o segredo do serviço após o sucesso. Evite integrar este passo no fluxo de login do Mendix.
2. **Login.** Chame `POST /api/v1/auth/login` com `username` e `password`. Leia `accessToken` e `utilizador.perfil` da resposta. Use `Authorization: Bearer <JWT>` nas chamadas protegidas e confirme a identidade com `GET /api/v1/auth/me`. Mantenha credenciais e token do lado servidor, fora de objetos persistentes, URLs e logs.
3. **Sessão.** `POST /api/v1/auth/logout` devolve 204 sem corpo. Com JWT válido, revoga a versão de sessão apresentada para a conta. Sem Bearer devolve 204 e o cliente pode limpar a sessão local. A alteração de palavra-passe ou perfil invalida tokens anteriores. Não há endpoint de refresh. Perante 401, volte a autenticar e repita apenas leituras ou escritas cuja idempotência esteja assegurada.
4. **Perfis.** ADMIN gere utilizadores, eliminações, estado financeiro, faturas locais e Vendus. GESTOR pode ler faturas, gerir clientes e leads, e criar clientes em `NAO_PAGO`. O estado de pagamento é reservado a ADMIN. VISUALIZADOR lê clientes e leads com campos pessoais e identificador Vendus de cliente mascarados como `null`; o filtro de clientes só pesquisa nomes para este perfil. Trate 403 devolvidos pelo servidor, mesmo quando o ecrã já oculta a ação.

## Dados, paginação e erros

- Use import mappings distintos para a resposta de recurso e para listagens `{ "data": [...], "pagination": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 0 } }`. As listas ordenam por ID. Envie `page` de 1 a 1 000 000 e `pageSize` de 1 a 100. Preserve `totalPages: 0` quando a lista estiver vazia.
- Envie parâmetros de pesquisa e filtros com codificação de URL. Clientes aceitam `q` e `estado`; leads aceitam `estado` e `indicadoPorId`; faturas aceitam `clienteId`. As rotas aninhadas usam o ID do cliente no caminho e aceitam apenas paginação. O catálogo e o OpenAPI definem tipos, estados e casos especiais.
- Trate 200 e 201 com os respetivos DTOs camelCase, datas ISO 8601 e campos opcionais ou anuláveis. Para 204, encerre o fluxo sem interpretar JSON. Na interface, preserve o ID devolvido na criação para leituras e alterações posteriores.
- O erro tem o formato `{"error":{"code":"...","message":"...","requestId":"..."}}`, com `details` opcional e, quando presente, representado no contrato como lista ou objeto. Use `X-Request-Id` para correlação, inclusive quando não houver detalhe por campo.

| HTTP | Tratamento no Mendix |
|---|---|
| 400, 413 | Corrigir entrada inválida ou corpo acima de 100 KiB. Quando `details` for uma lista, mapear os campos indicados. |
| 401, 403 | Reautenticar perante 401 e mostrar falta de permissão perante 403. |
| 404 | Atualizar a vista ou informar que o recurso já não está disponível. |
| 409 | Distinguir duplicados, transições, dependências e referências idempotentes por `error.code`. Separar objetos de detalhe, como contagens de dependências, dos erros por campo. |
| 422 | Pedir NIF para sincronizar um cliente elegível no Vendus. |
| 429 | Respeitar `Retry-After` e adiar novas tentativas. |
| 500, 503 | Mostrar mensagem genérica ao utilizador e conservar o ID de pedido para diagnóstico. |
| 501 | Apresentar que a operação Vendus ou fiscal está desativada neste ambiente. |

## Vendus em mock

Consulte `GET /api/v1/integracoes/vendus/estado` antes de usar a integração. Em modo mock, sincronize o cliente com NIF. Para testar uma fatura, envie explicitamente `simular: true`, `clienteId`, uma `referenciaOperacao` única e `descontoPercentagem` entre 0 e 100. Uma repetição com a mesma referência e os mesmos parâmetros devolve a fatura existente. A mesma referência com parâmetros diferentes devolve 409. As faturas simuladas têm `simulada: true`, são imutáveis e podem ser consultadas com a referência `MOCK-<referenciaOperacao>`. Emissão fiscal real devolve 501.

## Homologação

Use uma base de testes, Vendus mock, `EMAIL_ENABLED=false` e dados fictícios. Valide login com cada perfil aplicável, 403 de um VISUALIZADOR, duplicados, paginação vazia, 201/204, revogação por logout, persistência após novo login e 501 fiscal. Correlacione pelo `X-Request-Id` sem guardar dados pessoais em logs. A coleção Postman cobre o contrato HTTP. A importação e execução dos microflows devem ser verificadas separadamente no Studio Pro. [Coleção e ambiente Postman](postman/README.md) · [Auditoria final](AUDITORIA_FINAL_API.md)
