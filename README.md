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
| Zod | 4.6.7 | Validação de entrada |
| bcrypt | 6.0.0 | Hash de palavras-passe |
| jsonwebtoken | 9.0.3 | Sessões Bearer JWT HS256 |
| helmet | 7.2.0 | Cabeçalhos de segurança |
| cors | 2.8.6 | Origens permitidas |
| dotenv | 16.6.1 | Variáveis de ambiente |
| nodemailer | 10.6.3 | Envio de emails e MailHog |
| Vitest | 5.1.2 | Testes unitários e HTTP |
| Supertest | 7.3.2 | Testes de rotas Express |
| tsx | 4.23.15 | Execução TypeScript em desenvolvimento |

A API usa `fetch` nativo e `AbortSignal.timeout` no cliente Vendus. Não foi introduzido ORM.

## Estrutura de ficheiros

```text
api-clientes/
├── database/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_lead_data_ultimo_contacto.sql
│   │   ├── 003_lead_email_case_insensitive.sql
│   │   ├── 004_utilizador_rbac.sql
│   │   └── 005_fatura_simulada.sql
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
│   │   ├── fatura.controller.ts
│   │   ├── health.controller.ts
│   │   ├── lead.controller.ts
│   │   └── vendus.controller.ts
│   ├── integrations/
│   │   ├── email/
│   │   │   └── email.service.ts
│   │   └── vendus/
│   │       ├── vendus.client.ts
│   │       ├── vendus.service.ts
│   │       └── vendus.types.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── not-found.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   ├── request-id.middleware.ts
│   │   └── validate.middleware.ts
│   ├── repositories/
│   │   ├── cliente.repository.ts
│   │   ├── fatura.repository.ts
│   │   ├── lead.repository.ts
│   │   └── utilizador.repository.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── cliente.routes.ts
│   │   ├── fatura.routes.ts
│   │   ├── health.routes.ts
│   │   ├── index.ts
│   │   ├── lead.routes.ts
│   │   └── vendus.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── cliente.mapper.ts
│   │   ├── cliente.service.ts
│   │   ├── fatura.mapper.ts
│   │   ├── fatura.service.ts
│   │   ├── lead-email.service.ts
│   │   ├── lead.mapper.ts
│   │   └── lead.service.ts
│   ├── types/
│   │   ├── api.types.ts
│   │   ├── cliente.types.ts
│   │   ├── fatura.types.ts
│   │   ├── lead.types.ts
│   │   └── utilizador.types.ts
│   ├── utils/
│   │   ├── async-handler.ts
│   │   ├── audit.ts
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
│   │   ├── auth.validators.test.ts
│   │   ├── cliente.validators.test.ts
│   │   ├── fatura.service.test.ts
│   │   ├── fatura.validators.test.ts
│   │   ├── lead-email.service.test.ts
│   │   ├── lead.service.test.ts
│   │   ├── lead.validators.test.ts
│   │   └── vendus.client.test.ts
│   └── setup.ts
├── PLANO_CORRECOES_API.md
├── RELATORIO_CORRECOES_API.md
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

```powershell
npm ci
Copy-Item .env.example .env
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
| `MIGRATION_DATABASE_URL` | URL PostgreSQL com autorização DDL | não | Alternativa à `DATABASE_URL` só para migrações |
| `ADMIN_BOOTSTRAP_SECRET` | Aleatório de 32 bytes em base64url | só no primeiro arranque administrativo | Segredo temporário de bootstrap |
| `TRUST_PROXY_HOPS` | `0` | não | Número exato de proxies de confiança; configurar apenas após verificar a topologia |
| `DB_SSL` | `false` | não | Ativa SSL com verificação de certificado |
| `CORS_ORIGINS` | `http://localhost:8080` | não | Lista separada por vírgulas; vazia desativa CORS |
| `JWT_SECRET` | texto aleatório com 32+ caracteres | sim | Assinatura HS256 |
| `JWT_EXPIRES_IN_SEGUNDOS` | `3600` | não | Duração do token |
| `JWT_ISSUER` | `api-clientes` | não | Emissor esperado no token |
| `JWT_AUDIENCE` | `mendix` | não | Audiência esperada no token |
| `LOGIN_MAX_ATTEMPTS` | `5` | não | Tentativas de login por janela |
| `LOGIN_WINDOW_MS` | `900000` | não | Janela em milissegundos |
| `VENDUS_MODE` | `mock` | não | `mock` ou `live` |
| `VENDUS_BASE_URL` | `https://www.vendus.pt/ws/v1.1` | não | Base URL Vendus |
| `VENDUS_API_KEY` | vazia | só em `live` | Chave privada da API externa |
| `VENDUS_TIMEOUT_MS` | `5000` | não | Timeout HTTP |
| `VENDUS_DOCUMENT_MODE` | `tests` | não | `tests` ou `normal` |
| `EMAIL_ENABLED` | `false` | não | Ativa o agendador de lembretes por email |
| `SMTP_HOST` | `localhost` | não | Servidor SMTP (MailHog em desenvolvimento) |
| `SMTP_PORT` | `1025` | não | Porta SMTP |
| `SMTP_SECURE` | `false` | não | Liga TLS imediato |
| `SMTP_USER` | vazio | não | Utilizador SMTP, se aplicável |
| `SMTP_PASS` | vazio | com `SMTP_USER` | Palavra-passe SMTP |
| `EMAIL_FROM` | `Ginasio <no-reply@ginasio.local>` | não | Remetente dos emails |
| `EMAIL_AUTOMATION_INTERVAL_MS` | `3600000` | não | Intervalo mínimo entre ciclos |
| `RUN_DB_TESTS` | `0` | não | `1` ativa testes de integração real |
| `TEST_DATABASE_URL` | `postgresql://test@127.0.0.1:5432/ginasio_test` | nos testes de integração | Base local descartável com nome terminado em `_test` |

A configuração é validada com Zod ao arrancar. Em `VENDUS_MODE=live`, a aplicação recusa iniciar sem `VENDUS_API_KEY`. Os lembretes por email só são enviados com `EMAIL_ENABLED=true`; em desenvolvimento deve ser usado MailHog em `localhost:1025`.

## Base de dados

O esquema físico está em `database/schema.sql`. As migrações idempotentes em `database/migrations/` criam as quatro tabelas, constraints, índices e a coluna opcional `lead.data_ultimo_contacto`, sendo controladas por `public.schema_migrations` e protegidas por advisory lock para evitar execução concorrente.

Regras aplicadas:

- `utilizador.username` único; `password_hash` nunca exposto.
- `cliente.nif` `char(9)`, único e validado por formato; não é inteiro.
- `lead.indicado_por_id → cliente.id` com `ON DELETE RESTRICT`.
- `lead.tentativas_contacto` entre 0 e 3.
- `fatura.cliente_id → cliente.id` com `ON DELETE RESTRICT`.
- `fatura.desconto_percentagem` `numeric(5,2)` entre 0 e 100.
- `fatura.vendus_documento_id` único quando preenchido.
- Datas em `timestamptz`.

### Migrações e deployment

As migrações são a fonte de evolução do esquema. O ficheiro `database/schema.sql` fornece o snapshot de referência. A migração `003` garante a unicidade de `lower(lead.email)`. Se houver duplicados históricos, a migração falha e reverte a alteração. A consulta abaixo identifica quantos grupos exigem decisão sobre os dados.

```sql
SELECT count(*) AS grupos_duplicados
FROM (SELECT lower(email) FROM public.lead GROUP BY lower(email) HAVING count(*) > 1) AS grupos;
```

- **Neon.** Preserve `DATABASE_URL` com TLS. O runner usa um advisory lock de transação, compatível com ligações diretas e pooled. Configure `MIGRATION_DATABASE_URL` se a conta da API tiver permissões inferiores às exigidas para DDL. As alterações pendentes são aplicadas numa transação. [Ligações diretas e pooled no Neon](https://neon.com/docs/connect/connection-pooling)
- **Render.** Para o serviço existente, branch `main`, Build Command `npm ci && npm run build`, Start Command `npm run start:render` e Health Check Path `/health`. Em alternativa, nos planos com Pre-Deploy Command, use `npm run migrate` nesse passo e `npm start` no arranque. Use um único dos caminhos. Preserve `DATABASE_URL` e `JWT_SECRET`, configure `DB_SSL=true` e mantenha `VENDUS_MODE=mock`, `VENDUS_DOCUMENT_MODE=tests` e `EMAIL_ENABLED=false` na validação publicada. O Render fornece `PORT` e, no deploy ligado ao Git, `RENDER_GIT_COMMIT`. [Serviços web](https://render.com/docs/web-services) · [Etapas de deploy](https://render.com/docs/deploys)
- **MailHog local.** Use SMTP em `localhost:1025` e abra a caixa de entrada em `http://localhost:8025`. Ative `EMAIL_ENABLED=true` depois de configurar o SMTP e use endereços de teste. O ciclo inicial arranca após cinco segundos e os lembretes seguintes respeitam pelo menos 72 horas quando a data do último contacto é conhecida. São admitidas até três tentativas. A confirmação SMTP pode anteceder uma falha no commit, o que permite um reenvio no ciclo seguinte.

### Inicializar o primeiro administrador

Configure `ADMIN_BOOTSTRAP_SECRET` com 32 bytes aleatórios codificados em base64url. Um exemplo de geração local é `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Guarde o valor como segredo do Render. Envie `POST /api/v1/auth/bootstrap-admin`, com `Authorization: Bootstrap <segredo>`, `Content-Type: application/json` e um objeto JSON com `username` e `password`. Use HTTPS para pedidos remotos e uma palavra-passe própria do administrador. Após `201`, remova o segredo do serviço. Um novo bootstrap válido após sucesso recebe `409 BOOTSTRAP_CONCLUIDO` enquanto o último administrador permanecer protegido pela API.

As contas anteriores à migração recebem `VISUALIZADOR`. O CRUD de utilizadores exige ADMIN. O perfil e a revogação de sessão são verificados na base de dados. Consulte a [matriz de permissões](docs/API_ENDPOINTS.md#6-autenticação-e-permissões).

## Convenções da API

- Prefixo: `/api/v1`; sonda simples também em `/health`.
- DTOs em `camelCase`; colunas PostgreSQL em `snake_case`.
- Datas ISO 8601 com fuso horário.
- Listas: `{ "data": [...], "pagination": { "page", "pageSize", "total", "totalPages" } }`.
- Erros: `{ "error": { "code", "message", "details?", "requestId?" } }`.
- Todas as respostas incluem `X-Request-Id`. A resposta simulada do Vendus usa os nomes de campos externos.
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
| GET | `/api/v1/clientes/:id/leads` | IMPLEMENTADO |
| GET | `/api/v1/clientes/:id/faturas` | IMPLEMENTADO |
| GET/POST | `/api/v1/leads` | IMPLEMENTADO |
| GET/PATCH/DELETE | `/api/v1/leads/:id` | IMPLEMENTADO |
| PATCH | `/api/v1/leads/:id/estado` | IMPLEMENTADO |
| POST | `/api/v1/leads/:id/tentativas-contacto` | IMPLEMENTADO |
| GET/POST | `/api/v1/faturas` | IMPLEMENTADO |
| GET/PATCH | `/api/v1/faturas/:id` | IMPLEMENTADO |
| POST | `/api/v1/integracoes/vendus/clientes/:id/sincronizar` | IMPLEMENTADO |
| GET | `/api/v1/integracoes/vendus/estado` | IMPLEMENTADO |
| GET | `/api/v1/health/db` e `/health/db` | IMPLEMENTADO · JWT |
| GET | `/api/v1/integracoes/vendus/faturas/:id/estado` | MOCK · ID de documento externo |
| POST | `/api/v1/integracoes/vendus/faturas` | Simulação local · 501 para emissão fiscal |

`DELETE /api/v1/clientes/:id` devolve `409 CLIENTE_COM_DEPENDENCIAS` se o cliente tiver leads ou faturas, conforme decisão confirmada. Os lembretes a leads são processados por um agendador in-process quando `EMAIL_ENABLED=true`; a emissão fiscal Vendus continua bloqueada com `501`.

### Administração e integração

As cinco operações de gestão de utilizadores estão disponíveis para ADMIN. O [OpenAPI](docs/openapi.yaml) e o [catálogo](docs/API_ENDPOINTS.md) enumeram as 35 operações. Em Vendus mock, a rota de emissão grava uma simulação local mediante `simular: true`, `clienteId` e `referenciaOperacao`. A emissão fiscal real permanece desativada.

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

Para executar a suíte completa num PostgreSQL local descartável, crie primeiro a base `ginasio_test` e use o mesmo endereço para migrar e testar.

```powershell
$env:TEST_DATABASE_URL = "postgresql://test@127.0.0.1:5432/ginasio_test"
$env:MIGRATION_DATABASE_URL = $env:TEST_DATABASE_URL
$env:DB_SSL = "false"
npm run migrate
$env:RUN_DB_TESTS = "1"
npm test
npm audit --audit-level=high
```

A validação desta entrega correu em PostgreSQL 18 local. Consulte [os resultados e o âmbito dos testes](RELATORIO_CORRECOES_API.md).

## Mendix

1. Registar a URL base numa Constant: `http://localhost:3000/api/v1` em desenvolvimento ou `https://<dominio>/api/v1` em produção.
2. Criar um *Consumed REST Service* OpenAPI 3.0 e importar `docs/openapi.yaml`.
3. Configurar o header `Authorization: Bearer <token>` nas operações protegidas.
4. Guardar o token apenas no servidor Mendix; nunca em páginas, URLs ou logs.
5. Usar Export/Import Mappings com DTOs camelCase.
6. Verificar o código HTTP antes de aplicar Import Mappings; `204` não tem corpo.
7. Apresentar `requestId` em erros e remover a sessão em `401` e pedir novo login.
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
- A sincronização mock atribui um identificador por cliente, persiste-o e reutiliza vínculos existentes. A consulta mock devolve um documento sintético pelo ID externo.
- A criação de vínculos e a consulta de documentos em `live` devolvem 501.
- A emissão fiscal devolve `501`. A simulação explícita persiste uma fatura com `simulada: true` e referencia `MOCK-`.
- Nenhuma chamada fiscal real, cancelamento ou emissão em `normal` foi executada.
- Em `live`, a chave fica apenas no backend e nunca aparece em logs, DTOs ou respostas.

Detalhes em `docs/INTEGRACAO_VENDUS.md`.

## Segurança e dados pessoais

- Helmet, CORS restritivo, JSON limitado, SQL parametrizado e Zod strict.
- bcrypt com fator de custo 12 para palavras-passe; JWT HS256 com segredo de 32+ caracteres.
- Limitação de login por IP e utilizador em memória por instância. A coordenação entre instâncias permanece pendente.
- Middleware de erro não devolve mensagens internas do PostgreSQL.
- Operações sensíveis (autenticação, CRUD de clientes/leads/faturas, sincronização Vendus) geram auditoria JSON com IDs e campos alterados, sem valores de PII.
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
8. Revisão da matriz de perfis mínima já aplicada.
9. Confirmação de email e validação de checksum do NIF.
10. Tipo do identificador Vendus: `int` externo vs `varchar(100)` local.
11. Duração de sessões. O logout autenticado revoga a versão de sessão em uso.
12. Substituir o limitador de login em memória por Redis em produção.
13. Confirmação final das transições de estado do lead.
14. Operações fiscais no Vendus: credenciais, mapeamento e aprovação de `mode: tests`.
15. Cadência e texto dos lembretes automáticos a leads; implementado intervalo mínimo de 72h entre envios.

Lista completa em `docs/DECISOES_PENDENTES.md`.
