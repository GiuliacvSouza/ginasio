# API_ENDPOINTS — API REST de Clientes, Leads e Faturação

## 1. Introdução e objetivo

Esta API REST expõe, de forma controlada, as operações de gestão de **clientes**, **leads**, **utilizadores internos** e **referências locais a faturas**, para consumo pela aplicação **Mendix** e, futuramente, para integração com o **Vendus** (sistema externo de faturação).

O modelo de dados é o DER original de quatro entidades (UTILIZADOR, CLIENTE, LEAD, FATURA). Esta API **não altera** esse modelo: relações, campos e restrições adicionais ficam identificadas como decisões pendentes em `DECISOES_PENDENTES.md`.

Prefixo geral: `/api/v1`. Exceção operacional: `GET /health` também existe na raiz para sondas de carga.

Todos os exemplos usam dados fictícios (`@example.test`, NIF `123456789`, nomes genéricos). Não utilizar dados pessoais reais em exemplos, testes ou logs.

## 2. Arquitetura geral

```text
Mendix / cliente HTTP
        |
   Express (app.ts)
   helmet -> cors -> json -> request-id
        |
   rotas (/api/v1) -> validação Zod -> autenticação JWT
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
| Zod | 3.x | Validação de entrada |
| `dotenv` | 16.x | Variáveis de ambiente |
| `cors` | 2.x | Origens permitidas (restritivas) |
| `helmet` | 7.x | Cabeçalhos de segurança |
| `bcrypt` | 5.x | Hash de palavras-passe |
| `jsonwebtoken` | 9.x | Sessões Bearer (JWT) |
| Vitest + Supertest | 3.x / 7.x | Testes unitários e HTTP |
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

## 6. Autenticação e autorização previstas

- Implementada: `Authorization: Bearer <jwt>` emitido por `POST /api/v1/auth/login` (bcrypt + JWT HS256, expiração configurável, 3600 s por omissão).
- Endpoints públicos: `GET /health`, `GET /api/v1/health`, `POST /api/v1/auth/login`.
- Endpoints protegidos: todos os de clientes, `GET /api/v1/auth/me`, `GET /api/v1/health/db` e os endpoints Vendus registados.
- `POST /auth/logout` é stateless: confirma apenas o descarte do token no cliente. Não existe blacklist — ver decisões pendentes.
- Limitação de login: 5 tentativas por IP+utilizador em 15 minutos (`429` com `Retry-After`). Em produção, substituir o mapa em memória por Redis.
- **Perfis não existem no DER.** A autorização fina (admin/gestor/visualizador) está pendente; atualmente qualquer token válido acede aos endpoints protegidos implementados.
- Nunca devolver `password_hash`, `JWT_SECRET` ou `VENDUS_API_KEY`.

## 7. Catálogo completo de endpoints

| # | Método | URL | Estado |
|---|---|---|---|
| 1 | POST | `/api/v1/auth/login` | TESTADO |
| 2 | POST | `/api/v1/auth/logout` | IMPLEMENTADO |
| 3 | GET | `/api/v1/auth/me` | IMPLEMENTADO |
| 4 | POST | `/api/v1/utilizadores` | PLANEADO |
| 5 | GET | `/api/v1/utilizadores` | PLANEADO |
| 6 | GET | `/api/v1/utilizadores/:id` | PLANEADO |
| 7 | PATCH | `/api/v1/utilizadores/:id` | PLANEADO |
| 8 | DELETE | `/api/v1/utilizadores/:id` | PLANEADO |
| 9 | GET | `/api/v1/clientes` | IMPLEMENTADO |
| 10 | GET | `/api/v1/clientes/:id` | IMPLEMENTADO |
| 11 | POST | `/api/v1/clientes` | IMPLEMENTADO |
| 12 | PATCH | `/api/v1/clientes/:id` | IMPLEMENTADO |
| 13 | DELETE | `/api/v1/clientes/:id` | IMPLEMENTADO |
| 14 | GET | `/api/v1/clientes/:id/leads` | PLANEADO |
| 15 | GET | `/api/v1/clientes/:id/faturas` | PLANEADO |
| 16 | GET | `/api/v1/leads` | PLANEADO |
| 17 | GET | `/api/v1/leads/:id` | PLANEADO |
| 18 | POST | `/api/v1/leads` | PLANEADO |
| 19 | PATCH | `/api/v1/leads/:id` | PLANEADO |
| 20 | DELETE | `/api/v1/leads/:id` | PLANEADO |
| 21 | POST | `/api/v1/leads/:id/tentativas-contacto` | PLANEADO |
| 22 | PATCH | `/api/v1/leads/:id/estado` | PLANEADO |
| 23 | GET | `/api/v1/faturas` | PLANEADO |
| 24 | GET | `/api/v1/faturas/:id` | PLANEADO |
| 25 | POST | `/api/v1/faturas` | PLANEADO |
| 26 | PATCH | `/api/v1/faturas/:id` | PLANEADO |
| 27 | GET | `/api/v1/integracoes/vendus/estado` | IMPLEMENTADO |
| 28 | POST | `/api/v1/integracoes/vendus/clientes/:id/sincronizar` | PLANEADO |
| 29 | POST | `/api/v1/integracoes/vendus/faturas` | PLANEADO |
| 30 | GET | `/api/v1/integracoes/vendus/faturas/:id/estado` | PLANEADO |
| 31 | GET | `/health` e `/api/v1/health` | TESTADO |
| 32 | GET | `/api/v1/health/db` | IMPLEMENTADO |

`TESTADO` = existe teste automatizado executado nesta entrega; `IMPLEMENTADO` = código funcional registado, sem teste de integração executado; `PLANEADO` = sem rota registada.

### 1. POST `/api/v1/auth/login`

- **Objetivo:** autenticar utilizador interno e emitir token Bearer.
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL:** nenhum.
- **Query parameters:** nenhum.
- **Headers:** `Content-Type: application/json`.
- **Autenticação:** não. **Permissões:** nenhuma.
- **Request:**
```json
{ "username": "mendix.user", "password": "palavra-passe-longa" }
```
- **Response 200:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOjF9.exemplo",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "utilizador": { "id": 1, "username": "mendix.user", "criadoEm": "2026-01-01T10:00:00.000Z" }
}
```
- **Sucesso:** 200. **Erros:** 400 (validação), 401 (credenciais inválidas), 429 (demasiadas tentativas), 500.
- **Validação:** `username` 3–100 caracteres; `password` 10–128; campos extras rejeitados.
- **Efeito BD:** leitura de `utilizador`.
- **Vendus:** nenhuma chamada.
- **Mendix:** guardar `accessToken` apenas no servidor Mendix (constant/HTTP session), nunca numa página.
- **Estado:** **TESTADO** (validação, serviço com bcrypt e mapeamento sem `password_hash`; fluxo HTTP real com BD pendente).

### 2. POST `/api/v1/auth/logout`

- **Objetivo:** encerrar sessão no cliente.
- **Entidade:** UTILIZADOR (sessão lógica).
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>` recomendado.
- **Autenticação:** não obrigatória nesta fase stateless. **Permissões:** nenhuma.
- **Request:** sem corpo.
- **Response:** 204 sem corpo.
- **Sucesso:** 204. **Erros:** 500.
- **Validação:** nenhuma.
- **Efeito BD:** nenhum.
- **Vendus:** nenhuma.
- **Mendix:** eliminar o token da sessão e redirecionar para login.
- **Estado:** **IMPLEMENTADO**.

### 3. GET `/api/v1/auth/me`

- **Objetivo:** devolver o utilizador associado ao token.
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200:**
```json
{ "id": 1, "username": "mendix.user", "criadoEm": "2026-01-01T10:00:00.000Z" }
```
- **Sucesso:** 200. **Erros:** 401 (token ausente/inválido/expirado), 500.
- **Validação:** assinatura e expiração do JWT.
- **Efeito BD:** leitura de `utilizador`.
- **Vendus:** nenhuma.
- **Mendix:** validar sessão ao iniciar microflows sensíveis.
- **Estado:** **IMPLEMENTADO** (teste de 401 sem token executado).

### 4. POST `/api/v1/utilizadores`

- **Objetivo:** criar utilizador interno (registo preparado, não registado como rota).
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>` (previsto).
- **Autenticação:** prevista. **Permissões:** perfil administrador (pendente de definição).
- **Request (previsto):**
```json
{ "username": "novo.user", "password": "palavra-passe-longa" }
```
- **Response 201 (previsto):**
```json
{ "id": 2, "username": "novo.user", "criadoEm": "2026-11-24T10:30:00.000Z" }
```
- **Sucesso:** 201. **Erros:** 400, 401, 403, 409, 500.
- **Validação:** username único 3–100; password 10–128; hash bcrypt antes de gravar.
- **Efeito BD:** `INSERT INTO utilizador`.
- **Vendus:** nenhuma.
- **Mendix:** formulário administrativo, após definição de perfis.
- **Estado:** **PLANEADO** (service e controller preparados; rota não exposta para evitar criação de utilizadores por qualquer autenticado).

### 5. GET `/api/v1/utilizadores`

- **Objetivo:** listar utilizadores internos.
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL:** nenhum. **Query:** `page`, `pageSize` (previstos).
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** administrador (pendente).
- **Request:** sem corpo.
- **Response 200 (previsto):**
```json
{ "data": [{ "id": 1, "username": "mendix.user", "criadoEm": "2026-01-01T10:00:00.000Z" }], "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 } }
```
- **Sucesso:** 200. **Erros:** 400, 401, 403, 500.
- **Validação:** paginação; representation nunca inclui `password_hash`.
- **Efeito BD:** leitura. **Vendus:** nenhuma.
- **Mendix:** ecrã de administração de contas.
- **Estado:** **PLANEADO**.

### 6. GET `/api/v1/utilizadores/:id`

- **Objetivo:** consultar um utilizador.
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL:** `id` inteiro positivo. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** administrador (pendente).
- **Request:** sem corpo.
- **Response 200 (previsto):** `{ "id": 1, "username": "mendix.user", "criadoEm": "2026-01-01T10:00:00.000Z" }`
- **Sucesso:** 200. **Erros:** 400, 401, 403, 404, 500.
- **Validação:** `id` positivo; DTO público sem hash.
- **Efeito BD:** leitura. **Vendus:** nenhuma.
- **Mendix:** detalhe da conta.
- **Estado:** **PLANEADO**.

### 7. PATCH `/api/v1/utilizadores/:id`

- **Objetivo:** alterar username ou palavra-passe.
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** administrador ou próprio utilizador (pendente).
- **Request (previsto):** `{ "username": "novo.nome" }` ou `{ "password": "nova-palavra-passe" }`.
- **Response 200 (previsto):** DTO público do utilizador.
- **Sucesso:** 200. **Erros:** 400, 401, 403, 404, 409, 500.
- **Validação:** pelo menos um campo; username único; password 10–128 com novo hash.
- **Efeito BD:** `UPDATE utilizador`.
- **Vendus:** nenhuma.
- **Mendix:** formulário de conta.
- **Estado:** **PLANEADO**.

### 8. DELETE `/api/v1/utilizadores/:id`

- **Objetivo:** remover utilizador interno.
- **Entidade:** UTILIZADOR.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** administrador (pendente).
- **Request:** sem corpo. **Response:** 204 (previsto).
- **Sucesso:** 204. **Erros:** 400, 401, 403, 404, 409, 500.
- **Validação:** não permitir remover o último administrador (regra pendente).
- **Efeito BD:** `DELETE FROM utilizador`.
- **Vendus:** nenhuma.
- **Mendix:** administração.
- **Estado:** **PLANEADO**.

### 9. GET `/api/v1/clientes`

- **Objetivo:** listar clientes com paginação e filtros opcionais.
- **Entidade:** CLIENTE.
- **Parâmetros de URL:** nenhum.
- **Query:** `page` (padrão 1), `pageSize` (padrão 20, máx. 100), `estado` (`NAO_PAGO|PAGO|CANCELADO`), `q` (nome/email, até 100 caracteres).
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (real):**
```json
{
  "data": [{
    "id": 1,
    "nome": "Cliente Exemplo Lda",
    "email": "geral@example.test",
    "morada": null,
    "nif": "123456789",
    "numeroCc": null,
    "genero": null,
    "estado": "NAO_PAGO",
    "vendusClienteId": null,
    "criadoEm": "2026-11-24T10:30:00.000Z"
  }],
  "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```
- **Sucesso:** 200. **Erros:** 400, 401, 500.
- **Validação:** Zod nos query params; `q` usa `ILIKE` parametrizado.
- **Efeito BD:** `SELECT` em `cliente`.
- **Vendus:** nenhuma.
- **Mendix:** listar clientes num data grid; mapear `data[]`.
- **Estado:** **IMPLEMENTADO** (integração real pendente de PostgreSQL).

### 10. GET `/api/v1/clientes/:id`

- **Objetivo:** consultar cliente por identificador.
- **Entidade:** CLIENTE.
- **Parâmetros de URL:** `id` inteiro positivo. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (real):** mesmo objeto de `data[]` do endpoint 9.
- **Sucesso:** 200. **Erros:** 400, 401, 404 (`CLIENTE_NAO_ENCONTRADO`), 500.
- **Validação:** `id` positivo.
- **Efeito BD:** `SELECT`. **Vendus:** nenhuma.
- **Mendix:** popular formulário de detalhe.
- **Estado:** **IMPLEMENTADO**.

### 11. POST `/api/v1/clientes`

- **Objetivo:** criar cliente. Não exige indicação de lead.
- **Entidade:** CLIENTE.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado.
- **Request (real):**
```json
{
  "nome": "Cliente Exemplo Lda",
  "email": "geral@example.test",
  "morada": "Rua Exemplo 12",
  "nif": "123456789",
  "numeroCc": "PT50 0000 0000 0000 0000 0000 0",
  "genero": "NAO_ESPECIFICADO",
  "estado": "NAO_PAGO"
}
```
- **Response 201 (real):** objeto Cliente com `id`, `vendusClienteId: null` e `criadoEm` ISO.
- **Sucesso:** 201. **Erros:** 400, 401, 409 (NIF duplicado), 500.
- **Validação:** nome 1–200; email RFC válido até 254; NIF exatamente 9 dígitos; `estado` no enum; campos extras rejeitados.
- **Efeito BD:** `INSERT INTO cliente`; `vendus_cliente_id` permanece `null` até sincronização aprovada.
- **Vendus:** nenhuma chamada automática.
- **Mendix:** Export Mapping a partir do formulário; tratar 409 como "NIF já existe".
- **Estado:** **IMPLEMENTADO**.

### 12. PATCH `/api/v1/clientes/:id`

- **Objetivo:** atualizar campos do cliente.
- **Entidade:** CLIENTE.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado.
- **Request (real):** `{ "estado": "PAGO", "morada": "Rua Nova 8" }`
- **Response 200 (real):** cliente atualizado em camelCase.
- **Sucesso:** 200. **Erros:** 400, 401, 404, 409, 500.
- **Validação:** pelo menos um campo; `vendusClienteId` **não é aceite** neste endpoint (só a integração controlada o deve definir).
- **Efeito BD:** `UPDATE cliente` com colunas permitidas.
- **Vendus:** nenhuma.
- **Mendix:** enviar apenas campos alterados.
- **Estado:** **IMPLEMENTADO**.

### 13. DELETE `/api/v1/clientes/:id`

- **Objetivo:** eliminar cliente local sem dependências.
- **Entidade:** CLIENTE.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado (perfil de eliminação pendente).
- **Request:** sem corpo. **Response:** 204 sem corpo.
- **Sucesso:** 204. **Erros:** 400, 401, 404, 409 (`CLIENTE_COM_DEPENDENCIAS`), 500.
- **Validação:** decisão confirmada pelo utilizador — bloquear se existirem faturas **ou** leads; `ON DELETE RESTRICT` reforça a regra na BD.
- **Efeito BD:** `DELETE FROM cliente` apenas quando seguro.
- **Vendus:** nenhuma; nunca apaga documentos fiscais externos.
- **Mendix:** confirmar ao utilizador; apresentar 409 como "Cliente com registos associados".
- **Estado:** **IMPLEMENTADO**.

### 14. GET `/api/v1/clientes/:id/leads`

- **Objetivo:** listar leads indicados por um cliente.
- **Entidade:** LEAD (filtrado por CLIENTE).
- **Parâmetros de URL:** `id` do cliente. **Query:** `page`, `pageSize` (previstos).
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (previsto):**
```json
{ "data": [{ "id": 5, "email": "potencial@example.test", "indicadoPorId": 1, "indicadoEm": "2026-11-24T10:30:00.000Z", "estado": "NOVO", "tentativasContacto": 0 }], "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 } }
```
- **Sucesso:** 200. **Erros:** 400, 401, 404, 500.
- **Validação:** cliente existente; paginação.
- **Efeito BD:** `SELECT lead WHERE indicado_por_id = $1`.
- **Vendus:** nenhuma.
- **Mendix:**DETALHE do cliente com lista de indicações.
- **Estado:** **PLANEADO**.

### 15. GET `/api/v1/clientes/:id/faturas`

- **Objetivo:** listar faturas locais de um cliente.
- **Entidade:** FATURA (filtrada por CLIENTE).
- **Parâmetros de URL:** `id` do cliente. **Query:** `page`, `pageSize` (previstos).
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (previsto):**
```json
{ "data": [{ "id": 3, "clienteId": 1, "vendusDocumentoId": "12345", "descontoPercentagem": 5.00, "emitidaEm": "2026-11-24T10:30:00.000Z" }], "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 } }
```
- **Sucesso:** 200. **Erros:** 400, 401, 404, 500.
- **Validação:** cliente existente; paginação.
- **Efeito BD:** `SELECT fatura WHERE cliente_id = $1`.
- **Vendus:** nenhuma (a lista é local).
- **Mendix:** histórico de faturas na ficha do cliente.
- **Estado:** **PLANEADO**.

### 16. GET `/api/v1/leads`

- **Objetivo:** listar leads com filtros.
- **Entidade:** LEAD.
- **Parâmetros de URL:** nenhum. **Query:** `page`, `pageSize`, `estado`, `indicadoPorId` (previstos).
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (previsto):** `{ "data": [LeadResponse], "pagination": {...} }`.
- **Sucesso:** 200. **Erros:** 400, 401, 500.
- **Validação:** filtros Zod; `estado` no enum de LEAD.
- **Efeito BD:** `SELECT lead`. **Vendus:** nenhuma.
- **Mendix:** listagem global de indicações.
- **Estado:** **PLANEADO**.

### 17. GET `/api/v1/leads/:id`

- **Objetivo:** consultar lead.
- **Entidade:** LEAD.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (previsto):** `{ "id": 5, "email": "potencial@example.test", "indicadoPorId": 1, "indicadoEm": "2026-11-24T10:30:00.000Z", "estado": "NOVO", "tentativasContacto": 0 }`.
- **Sucesso:** 200. **Erros:** 400, 401, 404, 500.
- **Validação:** `id` positivo.
- **Efeito BD:** leitura. **Vendus:** nenhuma.
- **Mendix:** ecrã de detalhe do lead.
- **Estado:** **PLANEADO**.

### 18. POST `/api/v1/leads`

- **Objetivo:** registar lead indicado por cliente existente.
- **Entidade:** LEAD.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request (previsto):** `{ "email": "potencial@example.test", "indicadoPorId": 1 }`.
- **Response 201 (previsto):** LeadResponse com `estado: "NOVO"`, `tentativasContacto: 0`.
- **Sucesso:** 201. **Erros:** 400, 401, 404 (cliente indicador inexistente), 409 (email duplicado), 500.
- **Validação:** email obrigatório e único; cliente indicador obrigatório; `estado` inicial `NOVO`; contador inicial 0.
- **Efeito BD:** `INSERT INTO lead`; `indicado_por_id` com FK RESTRICT.
- **Vendus:** nenhuma.
- **Mendix:** formulário de indicação; escolher cliente existente.
- **Estado:** **PLANEADO** (validador Zod e tipos criados).

### 19. PATCH `/api/v1/leads/:id`

- **Objetivo:** editar lead (fora do fluxo de estado, que tem endpoint próprio).
- **Entidade:** LEAD.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request (previsto):** `{ "estado": "PENDENTE" }`.
- **Response 200 (previsto):** LeadResponse.
- **Sucesso:** 200. **Erros:** 400, 401, 404, 409 (transição inválida), 500.
- **Validação:** transições propostas: `NOVO → PENDENTE`; `PENDENTE → SEM_RESPOSTA|RECUSADO|INSCRITO`; `SEM_RESPOSTA → PENDENTE|RECUSADO|INSCRITO`; `RECUSADO` e `INSCRITO` terminais. Confirmação pendente.
- **Efeito BD:** `UPDATE lead SET estado`.
- **Vendus:** nenhuma. Não criar cliente automaticamente quando `INSCRITO`.
- **Mendix:** workflow de acompanhamento.
- **Estado:** **PLANEADO**.

### 20. DELETE `/api/v1/leads/:id`

- **Objetivo:** remover lead local.
- **Entidade:** LEAD.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado (política de eliminação pendente).
- **Request:** sem corpo. **Response:** 204 (previsto).
- **Sucesso:** 204. **Erros:** 400, 401, 404, 500.
- **Validação:** `id` positivo; confirmação de eliminação pendente.
- **Efeito BD:** `DELETE FROM lead`.
- **Vendus:** nenhuma.
- **Mendix:** ação administrativa com confirmação.
- **Estado:** **PLANEADO**.

### 21. POST `/api/v1/leads/:id/tentativas-contacto`

- **Objetivo:** registar uma tentativa de contacto, incrementando o contador.
- **Entidade:** LEAD.
- **Parâmetros de URL:** `id` do lead. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request (previsto):** `{}` — sem dados adicionais; não existe tabela de histórico no DER.
- **Response 200 (previsto):**
```json
{ "leadId": 5, "tentativasContacto": 1, "limiteAtingido": false }
```
- **Sucesso:** 200. **Erros:** 400, 401, 404, 409 (`LIMITE_TENTATIVAS`, quando já são 3), 500.
- **Validação:** contador entre 0 e 3; atualização atómica `SET tentativas_contacto = tentativas_contacto + 1 WHERE ... AND tentativas_contacto < 3`; `CHECK` na BD.
- **Efeito BD:** `UPDATE lead SET tentativas_contacto = tentativas_contacto + 1`.
- **Vendus:** nenhuma.
- **Mendix:** botão "Registar contacto"; desativar quando `limiteAtingido: true`.
- **Estado:** **PLANEADO** (limite validado em tipos e restrição SQL).

### 22. PATCH `/api/v1/leads/:id/estado`

- **Objetivo:** alterar o estado do lead com validação de transição.
- **Entidade:** LEAD.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request (previsto):** `{ "estado": "INSCRITO" }`.
- **Response 200 (previsto):** LeadResponse.
- **Sucesso:** 200. **Erros:** 400 (estado inválido), 401, 404, 409 (transição não permitida), 500.
- **Validação:** mesma matriz do endpoint 19; confirmação da equipa pendente.
- **Efeito BD:** `UPDATE lead SET estado`.
- **Vendus:** nenhuma; não cria cliente nem fatura.
- **Mendix:** microflow de alteração de estado.
- **Estado:** **PLANEADO**.

### 23. GET `/api/v1/faturas`

- **Objetivo:** listar referências locais de faturas.
- **Entidade:** FATURA.
- **Parâmetros de URL:** nenhum. **Query:** `page`, `pageSize`, `clienteId` (previstos).
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (previsto):** `{ "data": [FaturaResponse], "pagination": {...} }`.
- **Sucesso:** 200. **Erros:** 400, 401, 500.
- **Validação:** paginação e filtros.
- **Efeito BD:** leitura. **Vendus:** nenhuma.
- **Mendix:** lista de faturas.
- **Estado:** **PLANEADO**.

### 24. GET `/api/v1/faturas/:id`

- **Objetivo:** consultar fatura local.
- **Entidade:** FATURA.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (previsto):** `{ "id": 3, "clienteId": 1, "vendusDocumentoId": "12345", "descontoPercentagem": 5.00, "emitidaEm": "2026-11-24T10:30:00.000Z" }`.
- **Sucesso:** 200. **Erros:** 400, 401, 404, 500.
- **Validação:** `id` positivo.
- **Efeito BD:** leitura. **Vendus:** nenhuma.
- **Mendix:** detalhe da fatura.
- **Estado:** **PLANEADO**.

### 25. POST `/api/v1/faturas`

- **Objetivo:** criar referência local a documento fiscal já emitido no Vendus.
- **Entidade:** FATURA.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** utilizador autenticado com perfil financeiro (pendente).
- **Request (previsto):**
```json
{ "clienteId": 1, "vendusDocumentoId": "12345", "descontoPercentagem": 5.00, "emitidaEm": "2026-11-24T10:30:00.000Z" }
```
- **Response 201 (previsto):** FaturaResponse.
- **Sucesso:** 201. **Erros:** 400, 401, 404 (cliente inexistente), 409 (`vendusDocumentoId` duplicado), 500.
- **Validação:** `clienteId` obrigatório e existente; desconto numérico 0–100; `vendusDocumentoId` opcional e único; data ISO 8601.
- **Efeito BD:** `INSERT INTO fatura`. **Não emite documento fiscal.**
- **Vendus:** nenhuma chamada de emissão; o identificador deve provir de confirmação externa.
- **Mendix:** registar apenas após confirmação da equipa financeira.
- **Estado:** **PLANEADO** (validadores e tipos criados).

### 26. PATCH `/api/v1/faturas/:id`

- **Objetivo:** alterar apenas campos locais permitidos.
- **Entidade:** FATURA.
- **Parâmetros de URL:** `id`. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** perfil financeiro (pendente).
- **Request (previsto):** `{ "descontoPercentagem": 7.50 }`.
- **Response 200 (previsto):** FaturaResponse.
- **Sucesso:** 200. **Erros:** 400, 401, 404, 500.
- **Validação:** apenas `descontoPercentagem` entre 0 e 100; alterações ao documento externo exigem operação no Vendus, não nesta API.
- **Efeito BD:** `UPDATE fatura SET desconto_percentagem`.
- **Vendus:** nenhuma alteração a documento emitido.
- **Mendix:** editor de desconto local, com aviso de que o fiscal não é alterado.
- **Estado:** **PLANEADO**.

### 27. GET `/api/v1/integracoes/vendus/estado`

- **Objetivo:** indicar modo da integração sem revelar segredos.
- **Entidade:** integração (nenhuma entidade do DER).
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória. **Permissões:** utilizador autenticado (perfil de integração pendente).
- **Request:** sem corpo.
- **Response 200 (real):**
```json
{ "mode": "mock", "configured": true, "baseUrl": "https://www.vendus.pt/ws/v1.1", "documentMode": "tests", "fiscalOperationsEnabled": false }
```
- **Sucesso:** 200. **Erros:** 401, 500.
- **Validação:** nunca devolver `VENDUS_API_KEY`.
- **Efeito BD:** nenhum. **Vendus:** nenhuma chamada.
- **Mendix:** painel de diagnóstico da integração.
- **Estado:** **IMPLEMENTADO** (modo mock testado no serviço; 401 sem token testado).

### 28. POST `/api/v1/integracoes/vendus/clientes/:id/sincronizar`

- **Objetivo:** procurar/criar cliente no Vendus e guardar `vendus_cliente_id`.
- **Entidade:** CLIENTE + integração.
- **Parâmetros de URL:** `id` do cliente. **Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** perfil de integração (pendente).
- **Request (previsto):** `{}`.
- **Response 200 (previsto):** `{ "vendusClienteId": "900001", "criado": true }`.
- **Sucesso:** 200. **Erros:** 400, 401, 403, 404, 422 (sem NIF), 501 (live pendente), 502, 500.
- **Validação:** NIF obrigatório; não duplicar cliente na API externa; escrever identificador externo apenas após confirmação.
- **Efeito BD:** `UPDATE cliente SET vendus_cliente_id` após sucesso externo.
- **Vendus:** `GET /clients/?fiscal_id=...`, depois `POST /clients/` (documentação v1.1). Modo mock já implementado no serviço; live bloqueado até aprovação.
- **Mendix:** botão "Sincronizar com Vendus" na ficha do cliente.
- **Estado:** **PLANEADO** (lógica de serviço preparada e testada em mock; rota não exposta).

### 29. POST `/api/v1/integracoes/vendus/faturas`

- **Objetivo:** preparar/envio de documento fiscal (integração proposta).
- **Entidade:** FATURA + integração.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Content-Type: application/json`; `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** perfil financeiro + aprovação explícita (pendente).
- **Request (previsto):** `{ "clienteId": 1, "descontoPercentagem": 5.00 }` — mapeamento fiscal completo pendente.
- **Response (previsto):** `{ "vendusDocumentoId": "12345", "estado": "tests" }`.
- **Sucesso:** 201 (previsto). **Erros:** 400, 401, 403, 422, 501, 502, 500.
- **Validação:** requisitos fiscais e campos obrigatórios do Vendus (pelo menos `items` com `qty` e `id`/`reference`) ainda por confirmar com a equipa.
- **Efeito BD:** criar referência local apenas após resposta confirmada do Vendus.
- **Vendus:** `POST /documents/` com `mode: "tests"` enquanto não houver aprovação. **Nenhuma emissão real é executada nesta entrega.**
- **Mendix:** ação financeira com dupla confirmação (previsto).
- **Estado:** **PLANEADO**.

### 30. GET `/api/v1/integracoes/vendus/faturas/:id/estado`

- **Objetivo:** consultar estado do documento no Vendus (leitura).
- **Entidade:** FATURA + integração.
- **Parâmetros de URL:** `id` do documento Vendus. **Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** prevista. **Permissões:** perfil financeiro (pendente).
- **Request:** sem corpo.
- **Response 200 (previsto):**
```json
{ "id": 12345, "number": "FT 01P2026/220", "type": "FT", "status": "N", "externalReference": null, "amountGross": 123.00, "date": "2026-01-02" }
```
- **Sucesso:** 200. **Erros:** 400, 401, 404, 502, 500.
- **Validação:** estados Vendus documentados: `N` normal, `A` anulado, `F` faturado.
- **Efeito BD:** nenhum ou atualização de estado local se vier a existir campo próprio (não existe no DER).
- **Vendus:** `GET /documents/:id/`.
- **Mendix:** acompanhamento do documento.
- **Estado:** **PLANEADO**.

### 31. GET `/health` e `/api/v1/health`

- **Objetivo:** sonda simples de disponibilidade do processo.
- **Entidade:** nenhuma.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** nenhum.
- **Autenticação:** não. **Permissões:** nenhuma.
- **Request:** sem corpo.
- **Response 200 (real):**
```json
{ "status": "ok", "uptimeSeconds": 1234, "timestamp": "2026-11-24T10:30:00.000Z", "version": "0.1.0" }
```
- **Sucesso:** 200. **Erros:** 500.
- **Validação:** nenhuma.
- **Efeito BD:** nenhum. **Vendus:** nenhuma.
- **Mendix:** monitorização básica.
- **Estado:** **TESTADO**.

### 32. GET `/api/v1/health/db`

- **Objetivo:** sonda de ligação à base de dados, sem detalhes internos.
- **Entidade:** nenhuma.
- **Parâmetros de URL / Query:** nenhum.
- **Headers:** `Authorization: Bearer <jwt>`.
- **Autenticação:** obrigatória (protegida, conforme solicitado). **Permissões:** utilizador autenticado.
- **Request:** sem corpo.
- **Response 200 (real):** `{ "status": "ok", "database": "connected", "latencyMs": 3 }`.
- **Response 503 (real):** `{ "status": "error", "database": "unavailable", "latencyMs": 5000 }`.
- **Sucesso:** 200. **Erros:** 401, 503.
- **Validação:** `SELECT 1`; não devolver `DATABASE_URL`, versão do PostgreSQL ou mensagens internas.
- **Efeito BD:** leitura mínima. **Vendus:** nenhuma.
- **Mendix:** painel operacional.
- **Estado:** **IMPLEMENTADO** (execução real pendente de PostgreSQL).

## 8. Contratos de request e response

| DTO | Direção | Campos (camelCase) |
|---|---|---|
| `CriarClienteRequest` | in | `nome`, `email?`, `morada?`, `nif?`, `numeroCc?`, `genero?`, `estado` |
| `AtualizarClienteRequest` | in | qualquer um dos anteriores, exceto identificadores |
| `ClienteResponse` | out | `id`, `nome`, `email`, `morada`, `nif`, `numeroCc`, `genero`, `estado`, `vendusClienteId`, `criadoEm` |
| `AutenticarUtilizadorRequest` | in | `username`, `password` |
| `Sessao` | out | `accessToken`, `tokenType`, `expiresIn`, `utilizador` |
| `UtilizadorPublico` | out | `id`, `username`, `criadoEm` (nunca `password_hash`) |
| `CriarLeadRequest` | in | `email`, `indicadoPorId` |
| `LeadResponse` | out | `id`, `email`, `indicadoPorId`, `indicadoEm`, `estado`, `tentativasContacto` |
| `TentativaContactoResponse` | out | `leadId`, `tentativasContacto`, `limiteAtingido` |
| `CriarFaturaRequest` | in | `clienteId`, `vendusDocumentoId?`, `descontoPercentagem`, `emitidaEm?` |
| `FaturaResponse` | out | `id`, `clienteId`, `vendusDocumentoId`, `descontoPercentagem`, `emitidaEm` |
| `ListaPaginada<T>` | out | `data`, `pagination { page, pageSize, total, totalPages }` |
| `ErroResponse` | out | `error { code, message, details?, requestId? }` |

Mapeamento explícito (exemplo): `numeroCc ↔ numero_cc`, `vendusClienteId ↔ vendus_cliente_id`, `criadoEm ↔ criado_em`, `indicadoPorId ↔ indicado_por_id`, `tentativasContacto ↔ tentativas_contacto`, `descontoPercentagem ↔ desconto_percentagem`.

## 9. Validações e regras de negócio

- Cliente: `nome` obrigatório; `nif` opcional, único, exatamente 9 dígitos (não inteiro); `estado` em `NAO_PAGO|PAGO|CANCELADO`; email opcional sujeito a confirmação (confirmação não modelada — pendente).
- Lead: email obrigatório e único; indicador obrigatório; tentativas 0–3 com incremento atómico e bloqueio acima de 3; transições propostas no endpoint 19; lead `INSCRITO` **não** cria cliente automaticamente; qualquer pessoa pode ser cliente sem indicação.
- Fatura: cliente obrigatório; desconto `numeric(5,2)` entre 0 e 100; `vendus_documento_id` único quando preenchido; registo local **não** significa emissão fiscal; não apagar documentos fiscais.
- Eliminação de cliente: bloqueada com 409 se existirem leads ou faturas (decisão confirmada); `ON DELETE RESTRICT` nas FKs.
- Utilizador: `username` único; palavra-passe com hash bcrypt (12 saltos); DTO público sem hash.
- Zod com `.strict()` rejeita campos não previstos; SQL sempre parametrizado.

## 10. Códigos HTTP e tratamento de erros

| Código | Uso |
|---|---|
| 200 | Consulta ou atualização com sucesso |
| 201 | Criação com sucesso |
| 204 | Sem corpo (logout, eliminações) |
| 400 | Validação Zod, parâmetros inválidos, valores fora do intervalo |
| 401 | Token ausente/inválido/expirado ou credenciais erradas |
| 403 | Reservado para perfis insuficientes (após implementação de autorização) |
| 404 | Recurso ou rota inexistente |
| 409 | Conflito de unicidade, FK ou dependências do cliente |
| 422 | Regra de negócio não satisfeita (ex.: sincronização sem NIF) |
| 429 | Limite de tentativas de login |
| 500 | Erro interno genérico, sem detalhes do PostgreSQL |
| 501 | Integração fiscal pendente/desativada |
| 502 | Falha de comunicação com o Vendus |
| 503 | Base de dados indisponível (`/health/db`) |

Exemplo real de erro:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados de entrada invalidos",
    "details": [{ "field": "nif", "message": "NIF deve ter exatamente 9 digitos", "code": "custom" }],
    "requestId": "8f14e45f-ea0a-4d2b-9f2a-6e9f7a4c1d33"
  }
}
```

## 11. Integração com PostgreSQL

- Pool `pg` configurado por `DATABASE_URL`, com `max: 10`, `connectionTimeoutMillis: 5000` e SSL opcional.
- Consultas parametrizadas (`$1`, `$2`, ...) em todos os repositories; nunca concatenar valores do utilizador.
- Esquema em `database/schema.sql`; migração idempotente em `database/migrations/001_initial_schema.sql`, aplicada por `npm run migrate` com controlo em `public.schema_migrations`.
- Tipos: `timestamptz`, `char(9)` para NIF, `numeric(5,2)` para desconto, `smallint` para tentativas; sem `float` para valores percentuais.
- Índices nas FKs (`lead.indicado_por_id`, `fatura.cliente_id`) e em colunas de filtro.
- Erros PostgreSQL são traduzidos pelo middleware central (23505 → 409, 23503 → 409, 23514/22P02 → 400); a mensagem original nunca é devolvida.

## 12. Integração com Mendix

Ver `INTEGRACAO_MENDIX.md`. Resumo: configurar a URL base, importar `docs/openapi.yaml` como *Consumed REST Service*, usar DTOs camelCase, guardar o JWT no servidor Mendix e tratar 400/401/403/404/409/500 em microflows. CORS restritivo por `CORS_ORIGINS`; chamadas feitas no runtime Mendix não dependem de CORS do navegador.

## 13. Integração com Vendus

Ver `INTEGRACAO_VENDUS.md`. Factos confirmados na documentação oficial v1.1:
- Base URL `https://www.vendus.pt/ws/v1.1/`; autenticação por API key via Bearer, Basic ou parâmetro `api_key` (esta API usa Bearer).
- Recursos `clients` e `documents`; paginação `page`/`per_page` (padrão 20, máx. 1000).
- `clients.id` e `documents.id` são **inteiros** na resposta; o campo local `vendus_cliente_id`/`vendus_documento_id` é `varchar(100)` por decisão do DER — convertido para string, sem alterar o modelo (divergência documentada).
- `external_reference` é um campo suportado (string) e pode servir para evitar duplicações.
- Criação de fatura exige `items` com `qty` e `id`/`reference`; `mode` aceita `normal` e `tests`. Estados de documento: `N`, `A`, `F`.
- Códigos oficiais: 200/201/204, 400/401/403/404/415/422/429/5xx.
- Nenhuma operação fiscal real ou cancelamento está implementado nesta entrega.

## 14. Requisitos de segurança e proteção de dados

- Helmet, CORS com lista explícita de origens, JSON limitado a 100 kb.
- SQL parametrizado, Zod strict, bcrypt, JWT HS256 com segredo de 32+ caracteres.
- Limitação de tentativas de login por IP+utilizador.
- Erro centralizado sem mensagens do PostgreSQL nem dados de request nos logs.
- Dados pessoais (nome, email, morada, NIF, IBAN) são sensíveis: não devem ser devolvidos em listagens públicas, nem logados, nem partilhados com terceiros sem base legal.
- Nunca expor hashes, `JWT_SECRET` ou credenciais Vendus; todas em variáveis de ambiente.
- HTTPS obrigatório no ambiente publicado; princípio do menor privilígio na BD (a conta da API não deve ter `DROP`/`CREATE` em produção após migrações).

## 15. Endpoints já implementados e testados

**Implementados e com testes executados:** `GET /health`, `GET /api/v1/health` (sonda), `POST /api/v1/auth/login` (validação e serviço), verificação de autenticação obrigatória em rotas protegidas, tratamento de 404 e 400.

**Implementados sem teste de integração executado (PostgreSQL indisponível):** CRUD completo de `/api/v1/clientes`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`, `GET /api/v1/health/db`, `GET /api/v1/integracoes/vendus/estado`. A lógica Vendus em modo mock tem testes unitários executados.

## 16. Endpoints apenas planeados

Todos os utilizadores (excepto autenticação), `clientes/:id/leads`, `clientes/:id/faturas`, todos os de `leads`, todos os de `faturas`, e os endpoints de sincronização/emissão/estado Vendus. Os validadores Zod de leads e faturas e os tipos TypeScript já existem, mas nenhuma rota foi registada.

## 17. Decisões técnicas pendentes

1. Estado de pagamento em CLIENTE pode precisar de revisão.
2. Não existe relação UTILIZADOR–CLIENTE.
3. Não existe histórico de tentativas de contacto.
4. Não existe ligação explícita entre lead convertido e cliente resultante.
5. Não existem escalões de desconto por quantidade de indicações.
6. Não está definido quando o desconto é atribuído.
7. Política de eliminação de clientes: decisão parcial (bloquear com dependências); restante pendente.
8. Permissões por perfil.
9. Confirmação de email do cliente e validação de checksum do NIF.
10. Tipo do identificador Vendus (`int` na API externa vs `varchar(100)` local).
11. Blacklist de tokens no logout e duração das sessões.
12. Substituir limitador em memória por Redis em produção.

## 18. Próximas tarefas da equipa

1. Validar o DER e as 12 decisões acima, em especial os pontos 1, 4, 5, 6 e 8.
2. Disponibilizar PostgreSQL e executar `npm run migrate` + `RUN_DB_TESTS=1 npm test`.
3. Implementar módulos de LEAD e FATURA (rotas, services, repositories) com as regras já validadas.
4. Definir perfis e autorização antes de expor `POST /utilizadores`.
5. Obter credenciais Vendus, confirmar campos fiscais e aprovar `mode: tests`.
6. Configurar o Consumed REST Service no Mendix com o `openapi.yaml` e testar o fluxo de login → criar cliente.
7. Rever a política de retenção/eliminação de dados pessoais e o registo de operações sensíveis.

