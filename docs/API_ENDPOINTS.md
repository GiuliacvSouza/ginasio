# API_ENDPOINTS — API REST de Clientes, Leads e Faturação

## 1. Introdução e objetivo

Esta API REST expõe, de forma controlada, as operações de gestão de **clientes**, **leads**, **utilizadores internos** e **referências locais a faturas**, para consumo pela aplicação **Mendix** e, futuramente, para integração com o **Vendus** (sistema externo de faturação).

O modelo de dados é o DER original de quatro entidades (UTILIZADOR, CLIENTE, LEAD, FATURA). As migrações preservam as quatro entidades e acrescentam campos e restrições incrementais.

Prefixo geral: `/api/v1`. Exceção operacional: `GET /health` também existe na raiz para sondas de carga.

Todos os exemplos usam dados fictícios (`@example.test`, NIF `123456789`, nomes genéricos). Não utilizar dados pessoais reais em exemplos, testes ou logs.

## 2. Arquitetura geral

```text
Mendix / cliente HTTP
        |
   Express (app.ts)
   request-id -> helmet -> cors -> json
        |
   rotas (/api/v1) -> autenticação JWT -> RBAC -> validação Zod
        |
   controllers -> services -> repositories -> pg (SQL parametrizado)
        |
   PostgreSQL                      VendusService -> VendusClient (HTTP, mock/live)
```

- `routes/`: definição de URLs e composição de middleware.
- `controllers/`: leitura de dados validados e resposta HTTP.
- `services/`: regras de aplicação e mapeamento para DTOs.
- `repositories/`: único local com SQL parametrizado.
- `integrations/vendus/`: cliente HTTP isolado, serviço de domínio e tipos da API externa.
- `middleware/`: autenticação, limitação de login, validação, erro centralizado e `request-id`.

## 3. Tecnologias escolhidas

| Tecnologia | Versão instalada | Finalidade |
|---|---|---|
| Node.js | v24.16.0 (LTS) | Runtime |
| npm | 11.13.0 | Gestão de dependências |
| Express | 4.x | Camada HTTP |
| TypeScript | 5.x, `strict: true` | Tipagem estática |
| PostgreSQL + `pg` | 8.x | Persistência com SQL parametrizado |
| Zod | 4.x | Validação de entrada |
| `dotenv` | 16.x | Variáveis de ambiente |
| `cors` | 2.x | Origens permitidas (restritivas) |
| `helmet` | 7.x | Cabeçalhos de segurança |
| `bcrypt` | 6.x | Hash de palavras-passe |
| `jsonwebtoken` | 9.x | Sessões Bearer (JWT) |
| Vitest + Supertest | 5.x / 7.x | Testes unitários e HTTP |
| `fetch` nativo + `AbortSignal.timeout` | Node 24 | Cliente HTTP mantido para o Vendus |

## 4. Entidades e relacionamentos

- **UTILIZADOR** — entidade independente; sem FK para CLIENTE.
- **CLIENTE** — raiz funcional; `1:N` com LEAD e FATURA.
- **LEAD** — `indicado_por_id → cliente.id`; email único; tentativas entre 0 e 3.
- **FATURA** — `cliente_id → cliente.id`; desconto entre 0 e 100; documento Vendus único quando preenchido.

Detalhe completo em `MODELO_DADOS.md`.

## 5. Convenções REST

- Prefixo `/api/v1`; nomes de recursos no plural, exceto entidades com nome singular no DER quando usadas em integração.
- `GET` não altera estado; `POST` cria ou executa ação; `PATCH` altera parcialmente; `DELETE` remove registo local.
- Corpos em `application/json`; respostas em `application/json` (exceto `204`).
- DTOs de API em **camelCase**; colunas PostgreSQL em **snake_case**. Mapeamento explícito nos mappers dos services.
- Datas em **ISO 8601 com fuso horário** (`2026-11-24T10:30:00.000Z`).
- Listagens: `?page=1&pageSize=20` (máx. 100), resposta `{ data, pagination }`.
- Identificadores de URL devem ser inteiros positivos; caso contrário `400`.
- Formato de erro: `{ "error": { "code", "message", "details?", "requestId?" } }`.
- `X-Request-Id` é devolvido em todas as respostas e deve ser incluído em relatórios de erro.

## 6. Autenticação e permissões

A autenticação usa `Authorization: Bearer <JWT>`. O login devolve o perfil no DTO do utilizador. A autorização consulta o perfil e a versão da sessão na base. O JWT inclui emissor, audiência e expiração. Tokens de versões anteriores à migração 004 exigem novo login.

| Perfil | Permissões propostas e aplicadas |
|---|---|
| ADMIN | Gestão de utilizadores, dados operacionais, eliminações, pagamento, faturas locais e integração Vendus. |
| GESTOR | Leitura dos módulos operacionais, criação e edição de contactos e clientes, criação de clientes com `NAO_PAGO` e gestão dos contactos e estados de leads. |
| VISUALIZADOR | Leitura de clientes e leads. Email de lead e dados de contacto, NIF, género, número CC e ID Vendus de clientes devolvidos como `null`. O filtro `q` pesquisa só por nome. |

O logout com JWT revoga os tokens da versão apresentada para o utilizador. A resposta sem Bearer continua a ser 204. Alterar a palavra-passe ou o perfil também invalida sessões anteriores. O último administrador não pode ser despromovido nem eliminado.

O primeiro administrador é criado com `POST /api/v1/auth/bootstrap-admin`, cabeçalho `Authorization: Bootstrap <segredo>` e corpo `{ "username": "admin.exemplo", "password": "<aleatória>" }`. A palavra-passe tem no mínimo 10 caracteres e no máximo 72 bytes UTF-8. O segredo de arranque é temporário e o primeiro sucesso bloqueia novos bootstraps. Retire o segredo da configuração após a inicialização.

## 7. Catálogo de endpoints

As 35 operações abaixo estão registadas. Os contratos de parâmetros, corpos e respostas estão no [OpenAPI](openapi.yaml).

| Método | URL | Acesso | Resposta esperada |
|---|---|---|---|
| GET | `/health` | Público | 200 · Sonda simples de disponibilidade |
| GET | `/api/v1/health` | Público | 200 · Sonda simples de disponibilidade sob o prefixo da API |
| GET | `/api/v1/health/db` | JWT | 200 · Sonda de ligação à base de dados |
| GET | `/health/db` | JWT | 200 · Sonda de ligação à base de dados |
| POST | `/api/v1/auth/login` | Público | 200 · Autenticar utilizador interno |
| POST | `/api/v1/auth/logout` | Público, Bearer opcional | 204 · Encerrar sessão no cliente |
| GET | `/api/v1/auth/me` | JWT | 200 · Obter utilizador associado ao token |
| GET | `/api/v1/clientes` | ADMIN, GESTOR, VISUALIZADOR | 200 · Listar clientes |
| POST | `/api/v1/clientes` | ADMIN, GESTOR | 201 · Criar cliente |
| GET | `/api/v1/clientes/{id}` | ADMIN, GESTOR, VISUALIZADOR | 200 · Consultar cliente por identificador |
| PATCH | `/api/v1/clientes/{id}` | ADMIN, GESTOR | 200 · Atualizar cliente |
| DELETE | `/api/v1/clientes/{id}` | ADMIN | 204 · Eliminar cliente |
| GET | `/api/v1/clientes/{id}/leads` | ADMIN, GESTOR, VISUALIZADOR | 200 · Listar leads indicados por um cliente |
| GET | `/api/v1/clientes/{id}/faturas` | ADMIN, GESTOR | 200 · Listar faturas locais de um cliente |
| GET | `/api/v1/leads` | ADMIN, GESTOR, VISUALIZADOR | 200 · Listar leads |
| POST | `/api/v1/leads` | ADMIN, GESTOR | 201 · Criar lead |
| GET | `/api/v1/leads/{id}` | ADMIN, GESTOR, VISUALIZADOR | 200 · Consultar lead |
| PATCH | `/api/v1/leads/{id}` | ADMIN, GESTOR | 200 · Editar lead |
| DELETE | `/api/v1/leads/{id}` | ADMIN | 204 · Eliminar lead |
| POST | `/api/v1/leads/{id}/tentativas-contacto` | ADMIN, GESTOR | 200 · Registar tentativa de contacto |
| PATCH | `/api/v1/leads/{id}/estado` | ADMIN, GESTOR | 200 · Alterar estado do lead |
| GET | `/api/v1/faturas` | ADMIN, GESTOR | 200 · Listar referências locais de faturas |
| POST | `/api/v1/faturas` | ADMIN | 201 · Criar referência local a fatura |
| GET | `/api/v1/faturas/{id}` | ADMIN, GESTOR | 200 · Consultar fatura local |
| PATCH | `/api/v1/faturas/{id}` | ADMIN | 200 · Atualizar desconto local da fatura |
| GET | `/api/v1/integracoes/vendus/estado` | ADMIN | 200 · Estado da integração Vendus |
| POST | `/api/v1/integracoes/vendus/clientes/{id}/sincronizar` | ADMIN | 200 · Sincronizar cliente com o Vendus |
| POST | `/api/v1/integracoes/vendus/faturas` | ADMIN | 200, 201 · Simular documento Vendus |
| GET | `/api/v1/integracoes/vendus/faturas/{id}/estado` | ADMIN | 200 · Consultar estado de documento no Vendus |
| POST | `/api/v1/auth/bootstrap-admin` | Bootstrap | 201 · Criar primeiro administrador |
| GET | `/api/v1/utilizadores` | ADMIN | 200 · Listar utilizadores |
| POST | `/api/v1/utilizadores` | ADMIN | 201 · Criar utilizador |
| GET | `/api/v1/utilizadores/{id}` | ADMIN | 200 · Consultar utilizador |
| PATCH | `/api/v1/utilizadores/{id}` | ADMIN | 200 · Atualizar utilizador |
| DELETE | `/api/v1/utilizadores/{id}` | ADMIN | 204 · Eliminar utilizador |

## 8. Regras de dados

- Cliente requer `nome` e `estado`. O NIF é opcional, tem nove dígitos e é único. A mudança de estado de pagamento exige ADMIN. O Desconto explícito das faturas locais também exige ADMIN. O cálculo automático de descontos e o checksum NIF aguardam regra aprovada.
- Lead começa em `NOVO`, progride para `PENDENTE` e pode passar a `SEM_RESPOSTA`, `RECUSADO` ou `INSCRITO`. De `SEM_RESPOSTA` pode voltar a `PENDENTE` ou ir para um dos dois estados terminais. O contador de contacto admite até três tentativas. Emails são normalizados e únicos sem distinguir maiúsculas.
- A eliminação de cliente com faturas ou leads devolve `409 CLIENTE_COM_DEPENDENCIAS`. As FKs também protegem a integridade em pedidos concorrentes.
- As listas usam `page` entre 1 e 1 000 000, `pageSize` entre 1 e 100 e ordenação por ID. Uma lista sem resultados devolve `totalPages: 0`. As listas aninhadas filtram pelo ID do cliente e aceitam apenas os parâmetros de paginação.
- A fatura comum é local, aceita desconto entre 0 e 100 e pode referenciar um documento externo. A referência é única quando preenchida. `simulada` identifica as faturas produzidas pelo mock. O desconto de uma fatura simulada é fixo.
- Em modo mock, `POST /api/v1/integracoes/vendus/faturas` grava uma simulação local quando recebe `{ "simular": true, "clienteId": 1, "referenciaOperacao": "teste-1", "descontoPercentagem": 5 }`. A primeira chamada devolve 201 e a repetição do mesmo conteúdo devolve 200. A mesma referência com dados diferentes devolve 409. A consulta inclui referências `MOCK-<referenciaOperacao>`. Uma tentativa de emissão sem opt-in, ou em live, devolve 501. O mock não faz pedidos à rede.
- Lembretes usam SMTP quando ativados. Em testes remotos preserve endereços `example.test` e mantenha `EMAIL_ENABLED=false`, salvo se estiver comprovadamente configurado um capturador SMTP de teste.

## 9. Códigos e diagnóstico

| Código | Uso |
|---|---|
| 400 | Validação ou JSON inválido |
| 401 | Credenciais, JWT ou segredo de bootstrap ausentes ou inválidos |
| 403 | Perfil sem permissão |
| 404 | Recurso ou rota inexistente |
| 409 | Unicidade, estado, dependências, conflito de bootstrap ou último administrador |
| 413 | Corpo superior a 100 KiB |
| 422 | Sincronização Vendus sem NIF |
| 429 | Limite de login com `Retry-After` |
| 500 | Erro interno |
| 501 | Emissão fiscal ou operações Vendus em live desativadas |
| 503 | Ligação à base indisponível ou esquema incompatível |

Atribua um `X-Request-Id` para correlação com os logs do Render. A sonda pública `/health` pode devolver o SHA anunciado pelo Render em `revision`. A sonda de BD autenticada executa `SELECT 1` e verifica a sessão quando a ligação está disponível. O código de erro de diagnóstico no servidor omite mensagens e credenciais da base.

Consulte a [configuração de deploy](../README.md), as [decisões abertas](DECISOES_PENDENTES.md) e a [auditoria no Render](RELATORIO_TESTES_RENDER_NEON.md) para distinguir as validações locais das publicadas.
