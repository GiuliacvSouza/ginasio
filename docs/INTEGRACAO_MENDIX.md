# INTEGRACAO_MENDIX — Consumo da API por aplicação Mendix

## 1. Configurar o endereço base da API

| Ambiente | URL base |
|---|---|
| Desenvolvimento local (Studio Pro no mesmo PC) | `http://localhost:3000/api/v1` |
| Desenvolvimento com Docker/WSL | `http://host.docker.internal:3000/api/v1` |
| Produção | `https://<dominio>/api/v1` (HTTPS obrigatório) |

A sonda simples está em `/health` (fora do prefixo). Registar a URL numa **Constant** ou **Environment variable** do Mendix; nunca a fixar em vários microflows.

## 2. Configurar um Consumed REST Service

1. No Studio Pro, abrir o módulo de integração → **Consumed REST Services** → **Add**.
2. Selecionar **OpenAPI 3.0** e importar `docs/openapi.yaml` deste repositório.
3. Definir o *Base URL* a partir da constante do ponto 1.
4. Para operações protegidas, configurar o Header `Authorization` com valor `Bearer <token>` calculado no microflow.
5. Gerar os mesmos tipos de dados para request/response; confirmar que os nomes ficam em camelCase.
6. Publicar o REST Service e verificar no *Console* que não há avisos de esquema.

## 3. Utilizar o contrato OpenAPI

`docs/openapi.yaml` descreve todos os endpoints com esquemas reutilizáveis (`ClienteResponse`, `Sessao`, `ErroResponse`, etc.). Usá-lo como fonte única de verdade: quando a equipa alterar um DTO, atualizar primeiro o YAML e voltar a importar no Mendix.

## 4. Import Mappings e Export Mappings

- **Export Mapping:** converter o objeto Mendix `Cliente` para o JSON de `CriarClienteRequest`/`AtualizarClienteRequest`. mapear `numeroCc → numeroCc`, `vendusClienteId` **não** deve ser enviado pelo cliente.
- **Import Mapping:** converter `ClienteResponse` para a entidade Mendix; mapear `criadoEm` (string ISO) para um atributo `DateTime`.
- **Lista:** mapear `data[]` para uma lista de objetos e `pagination` para um objeto de paginação.
- **Erros:** criar um Import Mapping para `ErroResponse` com `code`, `message`, `details[]` e `requestId`.
- Exemplo de JSON compatível (somente camelCase):

```json
{
  "nome": "Cliente Exemplo Lda",
  "email": "geral@example.test",
  "nif": "123456789",
  "estado": "NAO_PAGO"
}
```

## 5. Invocar operações através de microflows

Fluxo recomendado:

```text
[Botão/Evento] -> Chamada REST "POST /auth/login" (se não houver token válido)
               -> guardar accessToken na sessão do utilizador
               -> Chamada REST "POST /clientes" com Authorization: Bearer ...
               -> Import Mapping do corpo 201
               -> Commit do objeto Cliente
```

Criar um microflow central `ACT_API_Call` que recebe operação, parâmetros e corpo, e devolve: sucesso, código HTTP, corpo e `requestId`. Assim o tratamento de erro é uniforme.

## 6. Enviar objetos JSON

- Usar **Export Mapping** com *JSON* como destino; não concatenar strings manualmente.
- Definir o header `Content-Type: application/json`.
- Enviar apenas campos alterados em `PATCH`.
- Datas sempre em ISO 8601 com fuso: `2026-11-24T10:30:00.000Z`.
- `null` é aceite para campos opcionais; omitir o campo também é aceite.
- Nunca enviar `password_hash`, `JWT_SECRET` ou credenciais Vendus.

## 7. Ler e tratar respostas

- Verificar o código HTTP **antes** de aplicar o Import Mapping.
- `204` não tem corpo: não invocar Import Mapping.
- Guardar `X-Request-Id` junto de qualquer erro apresentado ao utilizador.
- Verificar que o JSON de sucesso não contém campos sensíveis; a API nunca devolve `password_hash`.
- Para listas, percorrer `data` e usar `pagination.totalPages` para paginação.

## 8. Gerir autenticação sem expor credenciais

- Guardar `username`/`password` apenas numa configuração segura do servidor Mendix (ou usar utilizador de serviço dedicado); **nunca** em páginas, URLs ou logs.
- O token recebido pode ser mantido na sessão do utilizador Mendix; o Mendix deve renová-lo quando expirar (401).
- Não recorrer a endpoints públicos temporários para facilitar testes.
- Em ambiente publicado, exigir HTTPS para que o token não circule em claro.
- Se o runtime Mendix chamar a API no servidor, **CORS não é necessário**; CORS só afeta chamadas `fetch`/XHR a partir do navegador (por exemplo, widget personalizado). A API mantém `CORS_ORIGINS` restritivo de qualquer forma.

## 9. Tratar erros 400, 401, 403, 404, 409 e 500

| Código | Interpretação no Mendix | Ação sugerida |
|---|---|---|
| 400 | Dados inválidos | Mostrar `error.details[].message` no campo correspondente; não gravar |
| 401 | Token inválido/expirado | Tentar login uma vez; se falhar, terminar sessão |
| 403 | Sem permissão (perfis pendentes) | Mostrar "Sem permissão" e registar `requestId` |
| 404 | Recurso inexistente | Atualizar lista/voltar ao ecrã anterior |
| 409 | Conflito (NIF duplicado, dependências) | Mensagem específica por `error.code`; não repetir automaticamente |
| 500 | Erro interno | Mensagem genérica + `requestId`; nunca mostrar detalhes técnicos |

Todas as respostas de erro seguem `{ "error": { "code", "message", "details?", "requestId?" } }`.

## 10. Testar uma operação real

1. Com PostgreSQL em execução, aplicar migrações: `npm run migrate`.
2. Criar utilizador de teste diretamente na BD com hash bcrypt, ou usar o registo preparado quando a rota for exposta.
3. Iniciar a API: `npm run dev`.
4. No Studio Pro, executar o microflow de login com o utilizador de teste.
5. Criar um cliente de exemplo e confirmar que o objeto Mendix fica com `id` e `criadoEm`.
6. Repetir com NIF duplicado e confirmar mensagem de 409.
7. Verificar nos logs da API que o `X-Request-Id` do Mendix corresponde ao apresentado no ecrã.
8. Confirmar que nenhum dado pessoal aparece nos logs.

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"mendix.user\",\"password\":\"palavra-passe-longa\"}"
```
