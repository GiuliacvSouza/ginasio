# API REST de Clientes, Leads e Faturação

API académica em Node.js, Express, TypeScript e PostgreSQL para gestão de clientes, leads, utilizadores internos e referências locais a faturas. O projeto mantém rigorosamente o DER original de quatro entidades — `utilizador`, `cliente`, `lead` e `fatura` — e está preparado para ser consumido por Mendix e, futuramente, integrado com a Cegid Vendus.

Documentação principal:

- `docs/API_ENDPOINTS.md` — catálogo completo, contratos, validações e estados de todos os endpoints.
- `docs/openapi.yaml` — contrato OpenAPI 3.0.3 para importação no Mendix.
- `docs/MODELO_DADOS.md` — DER, tipos SQL, constraints e decisões mantidas.
- `docs/INTEGRACAO_MENDIX.md` — configuração de Consumed REST Service, mappings e microflows.
- `docs/INTEGRACAO_VENDUS.md` — contratos confirmados, modo mock e bloqueio fiscal.
- `docs/DECISOES_PENDENTES.md` — decisões abertas para a equipa.

## Tecnologias e versões

Versões instaladas nesta entrega:

| Tecnologia | Versão | Finalidade |
|---|---|---|
| Node.js | v24.16.0 | Runtime |
| npm | 11.13.0 | Gestão de dependências |
| Express | 4.22.3 | Camada HTTP |
| TypeScript | 5.9.3 | Tipagem estática, `strict: true` |
| PostgreSQL + `pg` | 8.23.1 | Persistência com SQL parametrizado |
| Zod | 3.25.76 | Validação de entrada |
| bcrypt | 5.1.1 | Hash de palavras-passe |
| jsonwebtoken | 9.0.3 | Sessões Bearer JWT HS256 |
| helmet | 7.2.0 | Cabeçalhos de segurança |
| cors | 2.8.6 | Origens permitidas |
| dotenv | 16.6.1 | Variáveis de ambiente |
| Vitest | 3.2.7 | Testes unitários e HTTP |
| Supertest | 7.3.2 | Testes de rotas Express |
| tsx | 4.23.15 | Execução TypeScript em desenvolvimento |

A API usa `fetch` nativo e `AbortSignal.timeout` no cliente Vendus. Não foi introduzido ORM.

## Estrutura de ficheiros

```text
api-clientes/
├── database/
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   └── schema.sql
├── docs/
│   ├── API_ENDPOINTS.md
│   ├── DECISOES_PENDENTES.md
│   ├── INTEGRACAO_MENDIX.md
│   ├── INTEGRACAO_VENDUS.md
│   ├── MODELO_DADOS.md
│   └── openapi.yaml
├── scripts/
│   └── migrate.mjs
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── database.ts
│   │   └── env.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── cliente.controller.ts
│   │   ├── health.controller.ts
│   │   └── vendus.controller.ts
│   ├── integrations/vendus/
│   │   ├── vendus.client.ts
│   │   ├── vendus.service.ts
│   │   └── vendus.types.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── not-found.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   ├── request-id.middleware.ts
│   │   └── validate.middleware.ts
│   ├── repositories/
│   │   ├── cliente.repository.ts
│   │   └── utilizador.repository.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── cliente.routes.ts
│   │   ├── health.routes.ts
│   │   ├── index.ts
│   │   └── vendus.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── cliente.mapper.ts
│   │   └── cliente.service.ts
│   ├── types/
│   │   ├── api.types.ts
│   │   ├── cliente.types.ts
│   │   ├── fatura.types.ts
│   │   ├── lead.types.ts
│   │   └── utilizador.types.ts
│   ├── utils/
│   │   ├── async-handler.ts
│   │   └── http-error.ts
│   └── validators/
│       ├── auth.validators.ts
│       ├── cliente.validators.ts
│       ├── fatura.validators.ts
│       └── lead.validators.ts
├── tests/
│   ├── integration/
│   │   └── cliente.integration.test.ts
│   ├── unit/
│   │   ├── app.routes.test.ts
│   │   ├── auth.service.test.ts
│   │   ├── cliente.validators.test.ts
│   │   ├── fatura.validators.test.ts
│   │   ├── lead.validators.test.ts
│   │   └── vendus.client.test.ts
│   └── setup.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.test.json
└── vitest.config.ts
```

## Instalação e execução

Requisitos: Node.js 20–24 e PostgreSQL acessível por `DATABASE_URL`.

```bash
cd C:/Users/giuli/Desktop/API_ginasio/api-clientes
npm install
copy .env.example .env
npm run migrate
npm run dev
```

A API fica disponível em `http://localhost:3000`.

Para produção:

```bash
npm run build
npm start
```

## Variáveis de ambiente

| Variável | Exemplo | Obrigatória | Finalidade |
|---|---|---|---|
| `NODE_ENV` | `development` | não | `development`, `test` ou `production` |
| `PORT` | `3000` | não | Porta HTTP |
| `DATABASE_URL` | `postgresql://app_user:change-me@localhost:5432/api_clientes` | sim | Ligação PostgreSQL |
| `DB_SSL` | `false` | não | Ativa SSL com verificação de certificado |
| `DB_SCHEMA` | `public` | não | Esquema usado pela API |
| `CORS_ORIGINS` | `http://localhost:8080` | não | Lista separada por vírgulas; vazia desativa CORS |
| `JWT_SECRET` | texto aleatório com 32+ caracteres | sim | Assinatura HS256 |
| `JWT_EXPIRES_IN_SEGUNDOS` | `3600` | não | Duração do token |
| `LOGIN_MAX_ATTEMPTS` | `5` | não | Tentativas de login por janela |
| `LOGIN_WINDOW_MS` | `900000` | não | Janela em milissegundos |
| `VENDUS_MODE` | `mock` | não | `mock` ou `live` |
| `VENDUS_BASE_URL` | `https://www.vendus.pt/ws/v1.1` | não | Base URL Vendus |
| `VENDUS_API_KEY` | vazia | só em `live` | Chave privada da API externa |
| `VENDUS_TIMEOUT_MS` | `5000` | não | Timeout HTTP |
| `VENDUS_DOCUMENT_MODE` | `tests` | não | `tests` ou `normal` |
| `RUN_DB_TESTS` | `0` | não | `1` ativa testes de integração real |

A configuração é validada com Zod ao arrancar. Em `VENDUS_MODE=live`, a aplicação recusa iniciar sem `VENDUS_API_KEY`.

## Base de dados

O esquema físico está em `database/schema.sql`. A migração idempotente `database/migrations/001_initial_schema.sql` cria as quatro tabelas, constraints, índices e é controlada por `public.schema_migrations`.

Regras aplicadas:

- `utilizador.username` único; `password_hash` nunca exposto.
- `cliente.nif` `char(9)`, único e validado por formato; não é inteiro.
- `lead.indicado_por_id → cliente.id` com `ON DELETE RESTRICT`.
- `lead.tentativas_contacto` entre 0 e 3.
- `fatura.cliente_id → cliente.id` com `ON DELETE RESTRICT`.
- `fatura.desconto_percentagem` `numeric(5,2)` entre 0 e 100.
- `fatura.vendus_documento_id` único quando preenchido.
- Datas em `timestamptz`.

### Estado da ligação PostgreSQL nesta entrega

Não foi possível validar uma ligação real neste ambiente: `pg_isready` não está disponível e o daemon do Docker não está em execução. Consequentemente, `npm run migrate`, `RUN_DB_TESTS=1 npm test` e os testes de integração não foram executados. Os testes unitários e HTTP com mocks foram executados com sucesso.

Para validar assim que existir PostgreSQL:

```bash
npm run migrate
RUN_DB_TESTS=1 npm test
```

### Criar utilizador inicial

`POST /api/v1/utilizadores` não está exposto até definir perfis. Crie o primeiro utilizador diretamente na base de dados.

```bash
node -e "console.log(require('bcrypt').hashSync('palavra-passe-longa', 12))"
```

```sql
INSERT INTO public.utilizador (username, password_hash)
VALUES ('mendix.user', '<hash-gerado>');
```

## Convenções da API

- Prefixo: `/api/v1`; sonda simples também em `/health`.
- DTOs em `camelCase`; colunas PostgreSQL em `snake_case`.
- Datas ISO 8601 com fuso horário.
- Listas: `{ "data": [...], "pagination": { "page", "pageSize", "total", "totalPages" } }`.
- Erros: `{ "error": { "code", "message", "details?", "requestId?" } }`.
- Todas as respostas incluem `X-Request-Id`.
- Autenticação: `Authorization: Bearer <jwt>`.
- Corpos com `application/json`; JSON limitado a 100 kb.
- Zod `.strict()` rejeita campos não previstos.
- SQL sempre parametrizado.

## Endpoints

### Implementados e testados

| Método | URL | Estado |
|---|---|---|
| GET | `/health` | TESTADO |
| GET | `/api/v1/health` | TESTADO |
| POST | `/api/v1/auth/login` | TESTADO |

### Implementados

| Método | URL | Estado |
|---|---|---|
| POST | `/api/v1/auth/logout` | IMPLEMENTADO |
| GET | `/api/v1/auth/me` | IMPLEMENTADO |
| GET | `/api/v1/clientes` | IMPLEMENTADO |
| GET | `/api/v1/clientes/:id` | IMPLEMENTADO |
| POST | `/api/v1/clientes` | IMPLEMENTADO |
| PATCH | `/api/v1/clientes/:id` | IMPLEMENTADO |
| DELETE | `/api/v1/clientes/:id` | IMPLEMENTADO |
| GET | `/api/v1/integracoes/vendus/estado` | IMPLEMENTADO |
| GET | `/api/v1/health/db` | IMPLEMENTADO |

`DELETE /api/v1/clientes/:id` devolve `409 CLIENTE_COM_DEPENDENCIAS` se o cliente tiver leads ou faturas, conforme decisão confirmada.

### Planeados

- Utilizadores: `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id`.
- Cliente: `GET /:id/leads`, `GET /:id/faturas`.
- Leads: listar, obter, criar, editar, eliminar, registar tentativa de contacto e alterar estado.
- Faturas: listar, obter, criar referência local e atualizar desconto local.
- Vendus: sincronizar cliente, emitir documento e consultar estado do documento.

Validadores Zod e tipos TypeScript de leads e faturas já existem, mas nenhuma rota desses módulos foi registada. O contrato completo está em `docs/openapi.yaml` e `docs/API_ENDPOINTS.md`.

## Exemplos rápidos

```bash
curl http://localhost:3000/health
curl -X POST http://localhost:3000/api/v1/auth/login -H "Content-Type: application/json" -d '{"username":"mendix.user","password":"palavra-passe-longa"}'
curl http://localhost:3000/api/v1/clientes -H "Authorization: Bearer <accessToken>"
curl -X POST http://localhost:3000/api/v1/clientes -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" -d '{"nome":"Cliente Exemplo Lda","email":"geral@example.test","nif":"123456789","estado":"NAO_PAGO"}'
curl -X DELETE http://localhost:3000/api/v1/clientes/1 -H "Authorization: Bearer <accessToken>"
```

## Testes

```bash
npm test
npm run test:unit
npm run test:integration
npm run typecheck
npm run build
```

Resultado local sem PostgreSQL:

```text
Test Files  6 passed | 1 skipped (7)
Tests       31 passed | 4 skipped (35)
```

Os testes cobrem validação de cliente/lead/fatura, regras de autenticação sem expor hash, transições de lead, limites de desconto e tentativas, rotas HTTP, 404, 401, health e integração Vendus em mock. Os quatro testes saltados pertencem a `tests/integration/cliente.integration.test.ts`.

## Mendix

1. Registar a URL base numa Constant: `http://localhost:3000/api/v1` em desenvolvimento ou `https://<dominio>/api/v1` em produção.
2. Criar um *Consumed REST Service* OpenAPI 3.0 e importar `docs/openapi.yaml`.
3. Configurar o header `Authorization: Bearer <token>` nas operações protegidas.
4. Guardar o token apenas no servidor Mendix; nunca em páginas, URLs ou logs.
5. Usar Export/Import Mappings com DTOs camelCase.
6. Verificar o código HTTP antes de aplicar Import Mappings; `204` não tem corpo.
7. Apresentar `requestId` em erros e remover a sessão em `401` após uma tentativa de renovação.
8. Detalhes em `docs/INTEGRACAO_MENDIX.md`.

## Vendus

Factos confirmados na documentação oficial v1.1:

- Base URL: `https://www.vendus.pt/ws/v1.1/`.
- Autenticação: API key via Bearer, Basic ou parâmetro `api_key`; esta API usa Bearer.
- Identificadores de `clients` e `documents` são inteiros na API externa; localmente são `varchar(100)` por decisão do DER e são convertidos com `String(id)`.
- `external_reference` suporta string e pode evitar duplicações.
- Criação de documento exige `items` com `qty` e `id` ou `reference`.
- `mode` aceita `tests` e `normal`.
- Estados de documento: `N`, `A`, `F`.
- Paginação: `page` e `per_page`; padrão 20, máximo 1000.

Estado atual:

- Modo predefinido: `VENDUS_MODE=mock`.
- Rotas de sincronização/emissão/consulta ainda não registadas.
- `VendusService.emitirDocumento()` lança `501` deliberadamente.
- Nenhuma chamada fiscal real, cancelamento ou emissão em `normal` foi executada.
- Em `live`, a chave fica apenas no backend e nunca aparece em logs, DTOs ou respostas.

Detalhes em `docs/INTEGRACAO_VENDUS.md`.

## Segurança e dados pessoais

- Helmet, CORS restritivo, JSON limitado, SQL parametrizado e Zod strict.
- bcrypt com 12 saltos para palavras-passe; JWT HS256 com segredo de 32+ caracteres.
- Limitação de login por IP e utilizador em memória; substituir por Redis em produção.
- Middleware de erro não devolve mensagens internas do PostgreSQL.
- Nome, email, morada, NIF e IBAN são dados sensíveis: não logar, não expor publicamente e não partilhar sem base legal.
- Exigir HTTPS no ambiente publicado.
- Não expor `password_hash`, `JWT_SECRET`, `DATABASE_URL` nem `VENDUS_API_KEY`.

## Decisões pendentes

1. Estado de pagamento em `cliente.estado` e eventual derivação das faturas.
2. Ausência de relação `UTILIZADOR–CLIENTE` no DER.
3. Ausência de histórico de tentativas de contacto.
4. Ausência de ligação explícita entre lead convertido e cliente resultante.
5. Ausência de escalões de desconto por quantidade de indicações.
6. Momento de atribuição do desconto.
7. Política completa de eliminação de clientes; bloqueio com dependências já decidido.
8. Perfis e permissões por endpoint.
9. Confirmação de email e validação de checksum do NIF.
10. Tipo do identificador Vendus: `int` externo vs `varchar(100)` local.
11. Blacklist de tokens no logout e duração das sessões.
12. Substituir o limitador de login em memória por Redis em produção.
13. Confirmação final das transições de estado do lead.
14. Operações fiscais no Vendus: credenciais, mapeamento e aprovação de `mode: tests`.

Lista completa em `docs/DECISOES_PENDENTES.md`.
