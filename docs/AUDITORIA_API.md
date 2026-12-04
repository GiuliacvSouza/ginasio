# Auditoria Técnica, Funcional e Arquitetural

## API de Clientes, Leads e Faturação

| Campo | Valor |
|---|---|
| Repositório | `C:\Users\giuli\Desktop\ginasio` |
| Commit auditado | `df77005` — `Primeiro commit: projeto existente` |
| Data da auditoria | 2026-12-02 |
| Âmbito | API Node.js/Express, PostgreSQL, integração Vendus, contrato OpenAPI, documentação e preparação Mendix |
| Natureza | Auditoria de leitura e verificação; não altera código, schema ou DER |
| Estado | Concluída com limitações externas documentadas |

---

## 1. Identificação, âmbito e critérios

Esta auditoria avalia a API existente como núcleo de um sistema de gestão de clientes, leads, faturação e integração com ERP, consumido por uma aplicação Mendix.

**Dentro do âmbito**

- Código-fonte TypeScript em `src/`.
- Esquema SQL, migrações e scripts em `database/` e `scripts/`.
- Testes unitários, HTTP e de integração em `tests/`.
- Configuração de build, dependências e ambiente.
- Contrato OpenAPI e documentação em `docs/`.
- Integração implementada com Vendus e preparação para Mendix.
- Verificação reproduzível de typecheck, testes e vulnerabilidades.

**Fora do âmbito**

- Testes de intrusão, carga, stress ou disponibilidade real.
- Validação com PostgreSQL, Mendix ou ERP em execução.
- Revisão jurídica, fiscal, contabilística ou de proteção de dados.
- Implementação de correções ou alterações ao DER.
- Avaliação de interfaces Mendix não presentes no repositório.

**Critérios**

- Correção funcional e cobertura do domínio.
- Segurança de autenticação, autorização, validação e tratamento de erros.
- Consistência entre código, contrato OpenAPI e documentação.
- Integridade e evolução segura do modelo de dados.
- Testabilidade, observabilidade, operação e dependências.
- Impacto no consumo Mendix e na integração com ERP.

---

## 2. Método, evidência e limitações

### 2.1 Método

Foram combinadas análise estática, inventário Git, execução local e uma verificação dirigida de erros HTTP.

| Verificação | Resultado |
|---|---|
| `git ls-files` | 63 ficheiros rastreados; um commit |
| `git status --short` | Limpo antes da criação deste documento; este ficheiro é a única alteração não rastreada |
| `npm ci` | Sucesso; 256 pacotes instalados |
| `npm run typecheck` | Sucesso |
| `npm test` | 6 ficheiros passaram, 1 ignorado; 31 testes passaram, 4 ignorados |
| `npm audit --omit=dev --audit-level=high` | 3 vulnerabilidades: 1 crítica e 2 altas |
| Sondagem de JSON inválido | `POST /api/v1/auth/login` devolveu 500 sem `X-Request-Id` |

### 2.2 Evidência principal

- Código de arranque, rotas, controladores, serviços, repositórios, validadores e middleware.
- Esquema SQL e migração inicial.
- OpenAPI, catálogo de endpoints, modelo de dados, decisões pendentes e documentos de integração.
- Testes existentes e respetivos resultados.
- `package.json`, `package-lock.json`, `README.md` e `.env.example`.

### 2.3 Limitações

- Não foi disponibilizada instância PostgreSQL; os testes de integração continuam dependentes de `RUN_DB_TESTS=1` e foram ignorados.
- Não foi executado o projeto Mendix nem validada a geração de SDK a partir do OpenAPI.
- Não foram feitas chamadas reais ao ERP; o modo por omissão é `mock`.
- Não foram localizados no repositório o relatório académico, `MODELO_DADOS(1).md`, BPMN, DER original, projeto Mendix, coleções Postman ou documentação Moloni.
- A pesquisa recursiva no ambiente de trabalho não foi conclusiva por limitação de tempo; a ausência é afirmada apenas em relação ao repositório auditado.
- Não foi feita análise de cobertura de testes nem teste de carga.
- As conclusões sobre o ERP são limitadas à evidência local: existe implementação/documentação Vendus; não existe evidência local de Moloni.

**Regra de leitura:** em caso de conflito, o comportamento do código e o contrato efetivamente registado prevalecem sobre a documentação descritiva até correção formal.

---

## 3. Resumo executivo

A API tem uma base técnica organizada: separação por rotas, controladores, serviços e repositórios; SQL parametrizado; validação central com Zod; autenticação JWT com bcrypt; Helmet e CORS; limite de corpo; erros centralizados; e testes que passam localmente.

O núcleo implementado é estreito. Existem **12 operações HTTP registadas**, essencialmente saúde, autenticação, CRUD de clientes e estado Vendus. O contrato documenta **21 operações planeadas**, sobretudo utilizadores, leads, faturas e sincronização/emissão ERP, num total de **33 operações**. Não existem rotas, serviços nem repositórios para leads ou faturas; existem apenas tipos, validadores e tabelas.

O domínio de clientes está funcional em termos de código, mas há decisões de negócio por fechar: modelo de estados de pagamento, atribuição de desconto por indicações, eliminação de clientes e perfis de acesso. Sem essas decisões, a implementação de faturas e ERP criaria regras inconsistentes.

O risco mais relevante não é a ausência de funcionalidades, mas a combinação de ausência de autorização por perfis, exposição de dados pessoais a qualquer token válido, falta de auditoria, uma rota de saúde da base de dados pública em contradição com o contrato e tratamento inadequado de JSON inválido.

| Dimensão | Estado | Leitura |
|---|---|---|
| Arquitetura | Razoável | Camadas coerentes, mas módulos de domínio em falta e sem transações de negócio |
| Funcional | Incompleto | Clientes e autenticação existem; leads, faturas e ERP não estão expostos |
| Segurança | Insuficiente para produção | Falta RBAC, auditoria e revogação de sessão; saúde da BD pública; CVEs |
| Dados | Razoável com decisões abertas | Esquema sólido; unicidade externa, normalização e histórico pendentes |
| Operação | Fraca | Sem CI/CD, Docker, lint, métricas ou testes de BD em execução |
| Documentação | Razoável com desvios | Extensa, mas com contradições e estados de teste otimistas |

**Contagem de referência:** 12 operações existentes; 21 planeadas; 33 recomendadas no contrato, com implementação faseada e sem exposição prematura no Mendix.

**Conclusão:** o projeto é adequado como base de desenvolvimento, não como solução pronta para produção. A prioridade é decidir o ERP e as regras de negócio, fechar RBAC/auditoria, corrigir o contrato e só depois implementar leads, faturas e integração ERP ao vivo.

---

## 4. Estado do repositório e inventário de artefactos

- Repositório Git com um único commit: `df77005 Primeiro commit: projeto existente`.
- 63 ficheiros rastreados; o repositório estava limpo antes da criação deste documento e este é agora a única alteração não rastreada.
- `node_modules` foi instalado para verificação, mas é ignorado e não altera o repositório.
- Não existe `.github/`, CI/CD, Dockerfile, `docker-compose`, configuração de lint, formatação ou cobertura.
- Existe um único ficheiro YAML de contrato: `docs/openapi.yaml`.
- Existe uma única migração aplicável: `database/migrations/001_initial_schema.sql`.
- `database/schema.sql` duplica o esquema da migração e não é aplicado pelo runner.
- Documentação presente: catálogo de endpoints, OpenAPI, modelo de dados, decisões pendentes, integração Mendix e integração Vendus.
- Não foram encontrados no repositório os artefactos externos indicados na secção 2.3.

**Inventário resumido**

| Área | Conteúdo |
|---|---|
| `src/` | Configuração, rotas, controladores, serviços, repositórios, validadores, middleware, tipos e integração Vendus |
| `database/` | Esquema e migração inicial |
| `scripts/` | Runner de migrações |
| `tests/` | Unitários, HTTP e integração |
| `docs/` | Contrato e documentação funcional/técnica |
| Raiz | `package.json`, lockfile, TypeScript, Vitest, README e ambiente de exemplo |

---

## 5. Stack, build e configuração

### 5.1 Stack

- Node.js `>=20 <25`.
- Express 4, TypeScript 5, PostgreSQL via `pg`, Zod 3.
- bcrypt, jsonwebtoken, Helmet, CORS, dotenv.
- Vitest, Supertest, tsx.
- Sem ORM, sem framework de migração dedicado e sem sistema de filas.

### 5.2 Versões

O `package-lock.json` fixa, entre outras:

| Pacote | Versão resolvida |
|---|---|
| express | 4.22.3 |
| typescript | 5.9.3 |
| pg | 8.23.1 |
| zod | 3.25.76 |
| vitest | 3.2.7 |
| supertest | 7.3.2 |
| tsx | 4.23.15 |
| bcrypt | 5.1.1 |
| jsonwebtoken | 9.0.3 |
| cors | 2.8.6 |
| dotenv | 16.6.1 |

O ambiente observado foi Node `v24.13.1` e npm `11.8.0`. O `README.md` declara Node `v24.16.0` e npm `11.13.0`; a discrepância não impede a execução, mas torna a documentação de ambiente não reproduzível.

### 5.3 Scripts

- `dev`: `tsx watch src/server.ts`.
- `build`: `tsc -p tsconfig.json`.
- `start`: `node dist/server.js`.
- `typecheck`: verificação sem emissão.
- `test`: Vitest em execução única.
- `migrate`: runner SQL.

Não existem scripts de lint, formatação, cobertura ou auditoria de dependências.

### 5.4 Configuração

- Variáveis obrigatórias: `DATABASE_URL`, `JWT_SECRET`.
- Opcionais: `PORT`, `DB_SSL`, `CORS_ORIGINS`, `VENDUS_MODE`, `VENDUS_API_KEY`, `VENDUS_BASE_URL`, `VENDUS_TIMEOUT_MS`, `VENDUS_DOCUMENT_MODE`.
- `DB_SCHEMA` existe em `src/config/env.ts:17`, mas não é usado por nenhum repositório ou migração.
- O SQL usa `public.` explicitamente, pelo que `DB_SCHEMA` é uma promessa de configuração não cumprida.
- O CORS usa lista separada por vírgulas; sem origens configuradas, não devolve cabeçalho CORS.
- O limite JSON é `100kb`, aplicado antes do middleware de identificação do pedido.

### 5.5 Verificação

- `npm ci` concluiu com 256 pacotes.
- `npm run typecheck` passou.
- `npm test` passou com 31 testes e 4 ignorados.
- `npm run build` não foi executado separadamente; o typecheck cobre a compilação sem emissão.
- `npm audit` reportou vulnerabilidades, detalhadas na secção 21.

---

## 6. Arquitetura e organização do código

### 6.1 Fluxo

`server.ts` carrega ambiente, cria a app, testa a base de dados e inicia o servidor. A app monta CORS, Helmet, parser JSON, identificação de pedido, rotas, 404 e tratamento central de erros. As rotas delegam em controladores; estes validam implicitamente via middleware e chamam serviços; os serviços usam repositórios SQL.

### 6.2 Pontos fortes

- Separação de responsabilidades clara e consistente.
- SQL parametrizado; não há concatenação de valores.
- Validação de entrada centralizada com Zod.
- Erros e 404 centralizados.
- `X-Request-Id` presente na maioria das respostas.
- Serviço Vendus isolado e testável.
- Pool PostgreSQL com encerramento gracioso.
- Testes unitários e HTTP rápidos, sem dependência de BD.

### 6.3 Lacunas arquiteturais

- Não existem módulos de domínio para leads e faturas, apesar de tipos, validadores e tabelas.
- Não há camada de transações; operações multi-passo, como eliminação de cliente, fazem verificações separadas e podem sofrer corridas.
- Não há unidade de trabalho para conversão de lead, criação de fatura ou sincronização ERP.
- Não há política de autorização; a autenticação é o único gate.
- O contrato OpenAPI é manual e já divergiu do código.
- Não há idempotência, outbox ou fila para operações externas.
- Não há auditoria de negócio nem histórico de transições.

---

## 7. Modelo de dados e integridade

### 7.1 Entidades

| Entidade | Papel | Observações |
|---|---|---|
| `utilizador` | Autenticação | `username` único, `password_hash`, `criado_em`; sem perfil/role |
| `cliente` | Cliente do ginásio | NIF único quando preenchido, estado, email, morada, dados pessoais e ID Vendus |
| `lead` | Potencial cliente | Email único, estado, indicador, tentativas; sem histórico |
| `fatura` | Referência local de fatura | Cliente, desconto, ID externo único; sem valores, estado ou pagamento |
| `schema_migrations` | Controlo técnico | Criada pelo runner |

### 7.2 Integridade existente

- Chaves primárias `integer GENERATED BY DEFAULT AS IDENTITY`.
- `cliente.nif` com `UNIQUE` quando preenchido.
- `lead.email` com `UNIQUE`.
- `fatura.vendus_documento_id` com `UNIQUE` quando preenchido.
- Chaves estrangeiras com `ON DELETE RESTRICT` e `ON UPDATE CASCADE`.
- Checks de estado, email, NIF, desconto e tentativas.
- Timestamps `criado_em`, `indicado_em` e `emitida_em`.

### 7.3 Problemas e decisões abertas

- `cliente.vendus_cliente_id` não tem `UNIQUE`; a documentação afirma que tem, mas o esquema não o garante.
- `lead.email` é único com comparação sensível a maiúsculas; não há normalização nem índice funcional em `lower(email)`.
- `cliente.email` não é único; duplicados por email são possíveis.
- `cliente.estado` inclui `PAGO` e `CANCELADO`, mas não existe entidade de pagamento, evidência ou data de pagamento.
- `fatura` não tem estado, valor pago, data de pagamento ou ligação a pagamento; é uma referência, não um documento fiscal completo.
- `lead` tem contador de tentativas, mas não histórico; a atomicidade do incremento ainda não está implementada porque não existe serviço/rota.
- Não há `updated_at` nem tabela de auditoria.
- Não há ligação explícita entre lead convertido e cliente criado.
- `numero_cc` e `genero` são dados pessoais sensíveis do ponto de vista de minimização e acesso.
- `database/schema.sql` e a migração duplicam definições; qualquer alteração futura pode divergir.
- O esquema não aplica perfis/roles; RBAC exigirá decisão e provável alteração DER.

---

## 8. Superfície HTTP implementada

Existem **12 operações registadas**.

| # | Método e caminho | Autenticação | Estado | Observações |
|---|---|---|---|---|
| 1 | `GET /health` | Pública | Implementada e testada | Liveness simples |
| 2 | `GET /api/v1/health` | Pública | Implementada | Sem teste dedicado |
| 3 | `GET /api/v1/health/db` | Pública no código | Implementada | Contrato diz protegida; ver secção 12 |
| 4 | `POST /api/v1/auth/login` | Pública | Implementada | Validação e serviço testados; sucesso HTTP só no teste de integração ignorado |
| 5 | `POST /api/v1/auth/logout` | Pública | Implementada | Stateless; não revoga token |
| 6 | `GET /api/v1/auth/me` | Bearer | Implementada | Devolve utilizador autenticado |
| 7 | `GET /api/v1/clientes` | Bearer | Implementada | Lista com paginação e pesquisa |
| 8 | `POST /api/v1/clientes` | Bearer | Implementada | Cria cliente; `estado` obrigatório no pedido |
| 9 | `GET /api/v1/clientes/:id` | Bearer | Implementada | Detalhe |
| 10 | `PATCH /api/v1/clientes/:id` | Bearer | Implementada | Atualização parcial; pode alterar `estado` |
| 11 | `DELETE /api/v1/clientes/:id` | Bearer | Implementada | Bloqueia se existirem leads/faturas |
| 12 | `GET /api/v1/integracoes/vendus/estado` | Bearer | Implementada | Apenas estado; sem sincronização/emissão |

**Notas**

- Não há operações de utilizadores, leads ou faturas.
- `registar` existe no controlador de autenticação, mas não está exposto por rota.
- `logout` não invalida o JWT; é apenas uma resposta de sucesso.
- A rota 3 é a principal divergência entre código, documentação e OpenAPI.

---

## 9. Contrato planeado e lacunas funcionais

O contrato documenta **21 operações planeadas**, além das 12 implementadas, totalizando **33 operações**. O catálogo `API_ENDPOINTS.md` tem 32 linhas porque a linha de saúde agrega duas operações.

| Grupo | Operações planeadas | Estado real |
|---|---|---|
| Utilizadores | 5 | Sem rotas, controlador, serviço ou repositório de escrita |
| Subrotas de cliente | 2 | Sem rotas; leads/faturas por cliente não implementados |
| Leads | 7 | Tipos, validação e tabela existem; sem API |
| Faturas | 4 | Tipos, validação e tabela existem; sem API |
| Vendus | 3 | Apenas estado; sync/emissão não expostos |
| **Total** | **21** | **0 implementadas** |

**Lacunas funcionais**

- Não é possível criar, consultar, atualizar, eliminar ou transitar leads via API.
- Não é possível registar tentativas de contacto nem obter histórico.
- Não é possível converter lead em cliente com rastreabilidade.
- Não é possível criar, listar, consultar ou atualizar faturas locais.
- Não é possível calcular desconto no servidor; o valor é enviado pelo cliente quando o módulo existir.
- Não é possível sincronizar cliente com Vendus nem emitir documento fiscal.
- Não é possível gerir utilizadores nem perfis.
- O fluxo Mendix está limitado a login, clientes e consulta de estado Vendus.

**Recomendação de contagem:** manter **33 operações** como contrato alvo, mas implementar por fases e retirar ou marcar como não consumíveis no Mendix as 21 planeadas até estarem registadas.

---

## 10. Autenticação e sessão

### 10.1 Fluxo atual

1. O utilizador envia `username` e `password`.
2. O validador verifica formato.
3. O rate limiter de login é aplicado depois da validação.
4. O serviço procura o utilizador, compara bcrypt e emite JWT HS256 com `sub` e `username`.
5. O middleware de autenticação valida o Bearer token e coloca o utilizador em `req.utilizador`.
6. As rotas protegidas não verificam perfil.

### 10.2 Pontos fortes

- Passwords armazenadas com bcrypt, custo 12.
- `password_hash` não é devolvido nas respostas.
- JWT com segredo mínimo de 32 caracteres validado no arranque.
- Erros de login genéricos, sem revelar se o utilizador existe.
- Rate limit por IP e username no login.
- Helmet e CORS ativos.

### 10.3 Riscos

| Risco | Gravidade | Evidência |
|---|---|---|
| Logout não revoga token | Média | `auth.service.ts` emite JWT; `logout` não tem blacklist/versão de sessão |
| Verificação JWT sem `algorithms`, `issuer` ou `audience` | Média | `auth.middleware.ts:26` usa `jwt.verify(token, secret)` |
| Rate limit em memória e sem limpeza | Média | `rate-limit.middleware.ts:10` usa `Map`; não há purge nem Redis |
| `req.ip` sem `trust proxy` | Média | Não há configuração de proxy; chave pode ser incorreta atrás de proxy |
| Limite de password maior que bcrypt | Baixa | Validador aceita 128 caracteres; bcrypt trunca a 72 bytes |
| Sem refresh, MFA ou recuperação de password | Baixa/Produto | Fora do âmbito atual; exige decisão |
| Sem bootstrap de administrador | Alta | Não há rota de utilizadores; criação manual em SQL |
| Limiter aplicado após validação | Baixa | Pedidos inválidos não consomem tentativas; não há bcrypt nesses pedidos |

---

## 11. Autorização e segregação de funções

Não existe autorização por perfis. O modelo `utilizador` não tem `perfil`, `role` ou relação com permissões. O OpenAPI reserva 403, mas o código nunca o produz.

**Consequências**

- Qualquer token válido pode listar todos os clientes e respetivos dados pessoais.
- Qualquer token válido pode criar, atualizar e eliminar clientes.
- Qualquer token válido pode alterar `estado` para `PAGO` ou `CANCELADO`.
- Não há separação entre administração, gestão comercial, backoffice e leitura.
- Não há conta de serviço Mendix com permissões mínimas.
- Não há auditoria de quem fez o quê.

**Recomendação**

- Definir perfis mínimos: administrador, gestor e consulta.
- Aplicar negação por omissão e autorização explícita por operação.
- Criar bootstrap seguro de administrador, fora da API pública ou com comando administrativo.
- Registar alterações de estado, eliminações e acessos a dados pessoais.
- Testar 401, 403 e isolamento entre perfis.

**Bloqueio:** a implementação de RBAC depende de decisão de produto/segurança e de alteração DER (perfil ou tabela de papéis).

---

## 12. Validação de entrada e contrato de erros

### 12.1 O que está bem

- Zod valida body, query e parâmetros.
- `.strict()` rejeita campos desconhecidos nos pedidos de cliente.
- Erros de validação devolvem 400 com código e detalhes por campo.
- Erros de domínio usam `HttpError`.
- Não há logging de passwords ou tokens.
- O parser JSON tem limite de 100 KB.
- SQL é parametrizado.

### 12.2 Problemas confirmados

| Problema | Evidência | Impacto |
|---|---|---|
| JSON malformado devolve 500 | Pedido `{` em login devolveu `INTERNAL_ERROR` | Contrato incorreto; dificulta diagnóstico; Mendix mostra erro genérico |
| JSON malformado não tem `X-Request-Id` | `express.json` corre antes de `identificadorPedido` (`src/app.ts:29-30`) | Perde rastreabilidade precisamente em erros de cliente |
| Corpo demasiado grande tende a 500 | O handler não trata erros do body-parser com `status` 413 | Deveria ser 413 com `X-Request-Id` |
| `/health/db` público | `health.routes.ts:6-7` monta sem autenticação | Divergência de segurança e contrato |
| `totalPages` mínimo 0 no OpenAPI | Implementação usa `Math.max(1, ...)` (`cliente.service.ts:27`) | Contrato não reflete a resposta real |
| Pesquisa não escapa `%`/`_` | `cliente.repository.ts:24-27` interpola `q` em `ILIKE` | Resultados inesperados; não é injeção SQL |
| `estado` obrigatório na criação | `cliente.validators.ts:18` e `:30` | Cliente não pode confiar no default da BD; API impõe estado |
| Desconto enviado pelo cliente | `fatura.validators.ts` aceita 0–100 | Mass assignment de regra de negócio quando o módulo existir |
| Transições de lead não validadas | Apenas enum de estado; sem serviço | Estado pode ser arbitrário quando a API for criada |

### 12.3 Divergências de contrato

- `docs/API_ENDPOINTS.md:78` e `:687` indicam autenticação em `/api/v1/health/db`; o código não a exige.
- `docs/openapi.yaml:39` aplica `bearerAuth` globalmente e a operação `/health/db` não tem `security: []`; logo, o contrato também a considera protegida.
- `README.md` marca login como testado; em execução normal apenas a validação e o serviço são cobertos, e o login HTTP válido está no teste de integração ignorado.
- `GET /api/v1/health` é marcado como testado no contrato, mas não tem teste dedicado.
- `docs/API_ENDPOINTS.md:818` fala em 12 decisões, o `README.md` lista 14 e `docs/DECISOES_PENDENTES.md` regista 18.
- `AtualizarLeadRequest.estado` é opcional no TypeScript, mas o validador exige o campo; o contrato deve ser alinhado.
- O catálogo de endpoints mistura operações implementadas, planeadas e testadas sem uma taxonomia máquina-legível.

**Correção mínima:** tratar erros do parser como 400/413, garantir `X-Request-Id` em todas as respostas, alinhar `/health/db` e regenerar o OpenAPI a partir de uma fonte única.

---

## 13. Regras de negócio

### 13.1 Clientes

- CRUD implementado.
- NIF opcional, mas único quando preenchido.
- Estado inicial pode ser imposto pelo cliente no pedido, apesar de a BD ter default.
- Eliminação bloqueada por leads/faturas com `ON DELETE RESTRICT`.
- Não há verificação de dígito de controlo do NIF.
- Não há confirmação de email.
- Não há regra de duplicados por email; o modelo não tem telefone.
- Não há histórico de alterações.

### 13.2 Leads

- Estados previstos: `NOVO`, `PENDENTE`, `SEM_RESPOSTA`, `RECUSADO`, `INSCRITO`.
- Transições previstas: `NOVO → PENDENTE`; `PENDENTE → SEM_RESPOSTA | RECUSADO | INSCRITO`; `SEM_RESPOSTA → PENDENTE | RECUSADO | INSCRITO`; `RECUSADO` e `INSCRITO` terminais.
- Máximo de três tentativas previsto na BD e nas constantes.
- Email globalmente único.
- `indicado_por_id` referencia cliente.
- Não existe API nem serviço.
- Não existe histórico de tentativas.
- Não existe ligação de conversão para cliente.
- Não existe regra de transição aplicada.
- A atomicidade do incremento de tentativas continua por implementar.

### 13.3 Faturas

- Tabela local com cliente, desconto percentual e ID externo; não tem valor base, IVA, total, estado ou pagamento.
- Não há estado de pagamento, valor pago, data de pagamento ou meio de pagamento.
- Não há emissão fiscal.
- Não há cálculo de desconto no servidor.
- Não há ligação a documento ERP para além do ID.
- O nome `emitida_em` é preenchido por default, mesmo antes de emissão externa, o que pode ser semanticamente enganador.

### 13.4 Decisões de negócio abertas

| Tema | Decisão necessária | Impacto |
|---|---|---|
| Estado de pagamento | `cliente.estado` é fonte de verdade ou derivado de faturas/pagamentos? | DER, API, Mendix |
| Evidência de pagamento | Quem pode marcar `PAGO` e com que prova? | Autorização, auditoria |
| Desconto | Percentagem, escalões, limite e momento de atribuição | Serviço de faturas, DER, ERP |
| Indicações | Bónus por indicador, acumulação e expiração | Modelo de dados |
| Conversão de lead | Relação lead-cliente e preservação do indicador | DER, relatórios |
| Eliminação de cliente | Bloqueio com dependências já decidido; faltam retenção, anonimização e hard delete | DER, conformidade |
| Histórico de tentativas | Contador ou tabela de eventos? | DER, auditoria |
| ERP | Vendus, Moloni API v1 ou Moloni ON? | Arquitetura, Mendix, fiscalidade |

---

## 14. Integração com ERP (Vendus/Moloni)

### 14.1 Estado local

- Apenas Vendus está implementado e documentado no repositório.
- `VENDUS_MODE=mock` é o default.
- `VENDUS_MODE=live` exige `VENDUS_API_KEY`.
- O cliente live consulta `GET /clients/?fiscal_id=...&per_page=1` e cria clientes.
- `VendusService` live devolve `501 INTEGRACAO_PENDENTE` na sincronização.
- A emissão live também devolve 501.
- `fiscalOperationsEnabled` é `false`.
- `VENDUS_DOCUMENT_MODE` aceita `tests` e `normal` (default `tests`); `normal` não pode ser ativado sem aprovação.
- Existe rota de estado; não existem rotas de sincronização ou emissão.
- O ID remoto não é persistido pelo fluxo atual, porque não há fluxo exposto.
- O mock devolve sempre o ID `900001`, o que não serve como simulação realista de unicidade.
- Erros 429 do ERP são convertidos em 502 e perdem `Retry-After`.

### 14.2 Moloni

Não foi encontrada no repositório qualquer implementação, contrato, teste ou documentação Moloni. Se o requisito original admitir Moloni, a escolha do ERP continua **não resolvida** e é bloqueante. Não é tecnicamente seguro assumir Vendus como definitivo apenas porque é o único presente.

### 14.3 Riscos

- Escolha errada de ERP contamina modelo, faturação e Mendix.
- Duplicação de clientes por falta de mapeamento idempotente.
- Falta de transação entre criação local e remota.
- Emissão fiscal sem aprovação legal/contabilística.
- Dependência de rede com timeout (`VENDUS_TIMEOUT_MS`, 5 s por omissão), mas sem retry, circuit breaker, fila ou idempotência.
- Divergência entre NIF local e NIF remoto.
- Perda de documentos se a chamada falhar após criação local.
- Exposição de chaves em logs ou configuração mal gerida.

### 14.4 Abordagem recomendada

1. Decidir ERP e âmbito fiscal (ADR).
2. Manter `mock` em desenvolvimento.
3. Implementar sincronização idempotente e persistência do ID remoto.
4. Testar em ambiente de testes do ERP.
5. Ativar leitura/criação de clientes antes de documentos.
6. Só permitir `normal` após aprovação formal e testes de recuperação.

---

## 15. Integração com Mendix

### 15.1 O que está preparado

- Documento de integração com URL base, autenticação e fluxo de erros.
- OpenAPI importável.
- Login e CRUD de clientes disponíveis.
- Códigos de erro normalizados para mapeamento.
- `X-Request-Id` na maioria das respostas.

### 15.2 Riscos para o consumo Mendix

- O OpenAPI inclui 21 operações planeadas que devolvem 404 se forem geradas e chamadas.
- `/health/db` está marcado como protegido no contrato, mas é público no código.
- Erros de JSON inválido chegam como 500, não 400, e sem `X-Request-Id`.
- 403 está previsto mas não é produzido, porque não há RBAC.
- 409 de NIF duplicado é genérico; a UI não distingue a causa.
- Não foi validado o projeto Mendix nem a geração de SDK.
- Não há coleções Postman nem testes de contrato partilhados.

### 15.3 Recomendação

- Marcar operações planeadas com `x-status: planned` e excluí-las do SDK até implementação.
- Regenerar o SDK após cada alteração de contrato.
- Usar conta de serviço com permissões mínimas, nunca credenciais de pessoa.
- Mapear 400/401/403/404/409/422/503 de forma explícita.
- Testar o fluxo login → cliente → lead → fatura num ambiente integrado.
- Não guardar segredos no projeto Mendix.

---

## 16. Segurança aplicacional

### 16.1 Controlos positivos

- Helmet com CSP, HSTS, frame guard e no-sniff.
- CORS restrito por lista de origens.
- Sem `X-Powered-By`.
- Limite de corpo JSON.
- SQL parametrizado.
- bcrypt custo 12.
- JWT com segredo mínimo.
- Erros genéricos sem stack trace.
- Sem logging de body, passwords ou tokens.
- `X-Request-Id` na maioria dos pedidos.
- Encerramento gracioso do pool.

### 16.2 Achados

| ID | Achado | Gravidade | Evidência | Efeito |
|---|---|---|---|---|
| SEC-01 | Sem RBAC | Alta | Nenhum perfil no modelo; nenhuma verificação de role | Qualquer token acede a tudo |
| SEC-02 | Sem auditoria de operações sensíveis | Alta | Nenhuma tabela/log de auditoria | Não há rastreabilidade de alterações |
| SEC-03 | `/health/db` público | Média | `health.routes.ts:6-7`; contrato diz protegido | Exposição de estado da BD |
| SEC-04 | JSON inválido devolve 500 sem request ID | Média | Sondagem reproduzida | Contrato e diagnóstico incorretos |
| SEC-05 | JWT sem restrição de algoritmo/emissor/audiência | Média | `auth.middleware.ts:26` | Superfície de validação excessiva |
| SEC-06 | Logout sem revogação | Média | JWT stateless; sem blacklist | Token continua válido |
| SEC-07 | Rate limit em memória e dependente de IP | Média | `rate-limit.middleware.ts` | Escala horizontal e proxy quebram proteção |
| SEC-08 | Dependências vulneráveis | Alta | `npm audit`: 1 crítica, 2 altas | Risco de DoS/consumo excessivo |
| SEC-09 | Dados pessoais expostos a qualquer token | Alta | Listagem de clientes sem perfis | Divergência de menor privilégio |
| SEC-10 | `PAGO`/`CANCELADO` controlados pelo cliente | Alta | Validador de cliente | Estado financeiro sem evidência |
| SEC-11 | Sem TLS obrigatório na API/BD | Média | Configuração e deployment ausentes | Risco em trânsito |
| SEC-12 | Password pode exceder 72 bytes | Baixa | Validador 128; bcrypt trunca | Colisões teóricas de password |

**Nota:** não foi executado teste de intrusão; os achados são de revisão de código e configuração.

---

## 17. Proteção de dados e conformidade

### 17.1 Dados tratados

- Nome, email, morada.
- NIF.
- `numero_cc` e `genero`.
- Dados de autenticação.
- Dados de faturação e integração ERP.

### 17.2 Estado

- Não há classificação formal de dados.
- Não há política de retenção ou eliminação.
- Não há auditoria de acesso a PII.
- Não há processo de resposta a pedidos de titular.
- Não há confirmação de email nem consentimento.
- A eliminação é física e restrita por FKs; não há anonimização.
- Não há encriptação ao nível da aplicação.
- Não há menção a encriptação de backups.
- Os logs não incluem body, o que é positivo.
- `error.middleware.ts` regista a mensagem do erro; não foram observados valores de PII nesses logs.

### 17.3 Recomendações

- Classificar PII e definir base legal/retenção.
- Minimizar campos devolvidos por perfil.
- Registar acessos e alterações relevantes.
- Definir anonimização/eliminação segura.
- Garantir TLS, encriptação em repouso e backups protegidos.
- Rever `numero_cc` e `genero` quanto a necessidade real.
- Formalizar política de retenção antes de produção.

---

## 18. Base de dados, migrações e operação

### 18.1 Pontos fortes

- Pool com limite e timeouts.
- SQL parametrizado.
- FKs e checks no esquema.
- Migração registada em `schema_migrations`.
- Encerramento gracioso.

### 18.2 Problemas

- `DB_SCHEMA` não é usado; `public.` está hardcoded nos repositórios e SQL.
- `schema.sql` e a migração são duplicados.
- O runner de migração não usa advisory lock; execuções concorrentes podem duplicar migrações.
- Não há migrações de rollback.
- Não há timeout de query configurado.
- Não há testes de migração.
- Não há documentação de backup/restore.
- Não há role de BD com privilégio mínimo para a aplicação.
- A eliminação de cliente faz verificação e `DELETE` em passos separados; pode haver corrida com criação de lead/fatura.
- A listagem faz `COUNT(*)` e `SELECT` em duas queries; pode haver inconsistência sob escrita concorrente.
- Não há índice em `vendus_cliente_id`.
- Não há índice funcional para email case-insensitive.

### 18.3 Operação

- `server.ts` testa a BD antes de escutar.
- `/health/db` já existe, mas é público.
- Não há readiness/liveness diferenciados.
- Não há métricas, tracing ou alertas.
- Não há fila/outbox para ERP.
- Não há Docker, CI ou infraestrutura como código.

---

## 19. Observabilidade e resiliência

### 19.1 Existente

- `X-Request-Id` gerado ou propagado.
- Log de arranque, encerramento e erros.
- Health checks.
- Erros normalizados.
- Pool com timeout de ligação.

### 19.2 Lacunas

- JSON inválido não tem `X-Request-Id`.
- Logs em `console`, sem formato estruturado.
- Não há logs de sucesso nem de operações de negócio.
- Não há métricas de latência, erro, pool ou ERP.
- Não há tracing distribuído.
- O timeout existe (`VENDUS_TIMEOUT_MS`), mas não há retry nem circuit breaker; erros do ERP são convertidos em 502.
- Não há retry, circuit breaker, fila ou idempotência.
- Não há alertas.
- Não há distinção formal entre liveness e readiness.
- Não há health do ERP.
- Não há proteção contra duplicação em retries.

### 19.3 Recomendação

- Logs estruturados com `requestId`, operação e resultado.
- Métricas de HTTP, BD e ERP.
- Timeout e retry com backoff para ERP.
- Fila/outbox para operações fiscais.
- Readiness separado.
- Alertas para 5xx, pool esgotado e falhas ERP.

---

## 20. Testes, qualidade e CI/CD

### 20.1 Resultados atuais

- `npm run typecheck`: sucesso.
- `npm test`: 6 ficheiros passaram, 1 ignorado; 31 testes passaram, 4 ignorados.
- Testes unitários: validadores de cliente, lead e fatura; serviço de autenticação; cliente Vendus.
- Testes HTTP: saúde pública, 404, validação de login, proteção de clientes/Vendus/me, ausência de `X-Powered-By`.
- Teste de integração: ignorado sem PostgreSQL.

### 20.2 Lacunas

- Sem cobertura de `/health/db`.
- Sem teste de JSON inválido ou 413.
- Sem teste de RBAC/403.
- Sem teste de rate limit.
- Sem teste de JWT expirado, algoritmo ou claims.
- Sem teste de `cliente.service` e `cliente.repository`.
- Sem teste de pesquisa/paginação.
- Sem teste de eliminação concorrente.
- Sem teste de leads/faturas porque não há API.
- Sem teste de migrações.
- Sem teste de Vendus live/429/timeout além do 401.
- Sem teste de contrato OpenAPI.
- Sem cobertura mínima.
- Sem lint/formatação.
- Sem CI/CD.
- Sem Docker para PostgreSQL em testes.
- Sem SCA no pipeline.

### 20.3 Pipeline recomendado

1. Instalação reprodutível (`npm ci`).
2. Typecheck.
3. Lint e formatação.
4. Testes unitários e HTTP.
5. Testes de integração com PostgreSQL em serviço.
6. Validação do OpenAPI.
7. Auditoria de dependências.
8. Build.
9. Migração e smoke test.
10. Deteção de segredos.

---

## 21. Dependências e vulnerabilidades

`npm audit --omit=dev --audit-level=high` reportou **3 vulnerabilidades: 1 crítica e 2 altas**.

| Pacote | Gravidade | Contexto | Nota |
|---|---|---|---|
| `tar <=8.0.1` | Crítica | Transitiva via `bcrypt`/`node-pre-gyp` | Necessita atualização e teste de instalação nativa |
| `zod` | Alta | Dependência direta | Correção implica, muito provavelmente, migração para Zod 4 (breaking) |

Existem também avisos de pacotes transitivos descontinuados (`inflight`, `glob`, `rimraf`, `npmlog`, `gauge`, `are-we-there-yet`) e avisos `DEP0169` durante os testes, sem impacto funcional direto observado.

**Riscos**

- A correção automática forçada pode quebrar a API ou o build.
- `zod` é central na validação; a migração exige revisão de schemas e mensagens.
- `bcrypt` é nativo; atualizar `tar` pode exigir rebuild e validação em Windows/Linux.
- Não há política de atualização nem SCA no CI.

**Recomendação**

- Avaliar atualização de `zod` e `bcrypt`/`tar` com testes completos.
- Não usar `npm audit fix --force` sem revisão.
- Adicionar auditoria ao CI e definir prazo para CVEs altas/críticas.
- Rever `@types/node` 22 face ao runtime Node 24.

---

## 22. Matriz de riscos e prioridades

| ID | Risco | Probabilidade | Impacto | Prioridade |
|---|---|---|---|---|
| R-01 | ERP definitivo indefinido | Alta | Muito alto | P0 |
| R-02 | Modelo de pagamento/desconto indefinido | Alta | Alto | P0 |
| R-03 | Perfis e bootstrap indefinidos | Alta | Alto | P0 |
| R-04 | Sem RBAC em operações e PII | Alta | Muito alto | P1 |
| R-05 | Sem auditoria de alterações sensíveis | Alta | Alto | P1 |
| R-06 | Leads/faturas inexistentes na API | Certa | Alto | P1 |
| R-07 | Dependências com CVE crítica/alta | Média | Alto | P1 |
| R-08 | Duplicação de clientes no ERP | Média | Alto | P1 (quando live) |
| R-09 | `/health/db` público | Certa | Médio | P2 |
| R-10 | JSON inválido devolve 500 sem request ID | Certa | Médio | P2 |
| R-11 | Rate limit/JWT insuficientes para escala | Média | Médio | P2 |
| R-12 | Contrato/documentação divergentes | Alta | Médio | P2 |
| R-13 | `DB_SCHEMA` e migrações frágeis | Média | Médio | P2 |
| R-14 | Sem CI/testes de BD | Alta | Médio | P2 |
| R-15 | Mendix gera operações planeadas | Média | Médio | P2 |
| R-16 | Password >72 bytes e tipos Node desalinhados | Baixa | Baixo | P3 |

---

## 23. Alterações mínimas ao DER/schema

**Nenhuma alteração foi aplicada.** As propostas abaixo são mínimas e dependem de aprovação; não devem ser executadas antes das decisões da secção 13.

| Alteração | Necessidade | Tipo | Nota |
|---|---|---|---|
| Perfil/role no utilizador ou tabela de papéis | RBAC | Obrigatória para P1 | Decidir coluna simples vs tabela normalizada |
| Tabela de auditoria de operações | Rastreabilidade | Recomendada | Ator, ação, entidade, ID, `request_id`, timestamp; evitar duplicar PII |
| Relação lead convertido → cliente | Conversão rastreável | Recomendada | `cliente_convertido_id` nullable ou tabela de conversão |
| Histórico de tentativas de contacto | Auditoria de leads | Recomendada | Tabela de eventos em vez de apenas contador |
| Regra de desconto/indicação | Faturação | A decidir | Pode exigir tabela de escalões/atribuições |
| Estado/evidência de pagamento | Faturação | A decidir | Alternativa: manter estado no cliente e registar eventos |
| `UNIQUE` em `vendus_cliente_id` | Idempotência ERP | Recomendada | Índice único parcial `WHERE ... IS NOT NULL` |
| Unicidade case-insensitive de email | Qualidade | Recomendada | Índice funcional em `lower(email)`; sem nova coluna |
| `updated_at` | Auditoria/UX | Opcional | Não substitui auditoria |
| Campos fiscais completos na fatura | Faturação local | Só se necessária | Se a fatura for apenas referência, evitar duplicar o ERP |

**Impacto Mendix:** qualquer alteração de DTO, estado ou perfil exige regeneração do OpenAPI/SDK e revisão de formulários. **Impacto ERP:** `vendus_cliente_id` único e estados de fatura afetam sincronização e emissão.

---

## 24. Backlog técnico AUD-001 a AUD-026

**Escala de esforço:** S ≤ 0,5 dia; M 1–2 dias; L 3–5 dias; XL > 5 dias; D decisão/reunião.  
**Prioridade:** P0 bloqueante; P1 alta; P2 média; P3 baixa.

### AUD-001 — Decidir ERP definitivo e âmbito fiscal

- **Prioridade:** P0
- **Categoria:** Arquitetura/ERP
- **Evidência:** Apenas Vendus no repositório; `VENDUS_MODE=live` devolve 501; `fiscalOperationsEnabled: false`; ausência de Moloni.
- **Impacto:** Define modelo, contrato, Mendix e operação fiscal. Sem decisão, qualquer implementação ERP é descartável.
- **Alteração DER:** Nenhuma nesta fase.
- **Impacto Mendix:** Define conectores, campos e fluxo de fatura.
- **Dependência ERP:** Sim.
- **Dependências:** Nenhuma; alimenta AUD-002, AUD-003, AUD-008 e AUD-009.
- **Aprovação:** Produto, arquitetura e responsável fiscal/contabilístico.
- **Passos:** Comparar Vendus/Moloni; confirmar requisitos fiscais; registar ADR; definir modo `mock/tests/normal`.
- **Critérios de aceitação:** ADR aprovado com ERP, âmbito, ambientes e responsáveis; nenhuma chamada `normal` sem aprovação.
- **Esforço:** D

### AUD-002 — Definir modelo de estado de pagamento e fatura

- **Prioridade:** P0
- **Categoria:** Regras de negócio/DER
- **Evidência:** `cliente.estado` inclui `PAGO`/`CANCELADO`; `fatura` não tem estado nem pagamento; qualquer token pode alterar estado.
- **Impacto:** Evita estados financeiros sem evidência e inconsistência com ERP.
- **Alteração DER:** A decidir (estado/eventos de pagamento).
- **Impacto Mendix:** Formulários e permissões de alteração de estado.
- **Dependência ERP:** Parcial.
- **Dependências:** AUD-001.
- **Aprovação:** Produto e finanças.
- **Passos:** Definir fonte de verdade; quem pode transitar; evidência; relação com fatura; documentar.
- **Critérios de aceitação:** Máquina de estados aprovada; regras de autorização; casos de teste definidos.
- **Esforço:** D

### AUD-003 — Definir regra de desconto por indicações

- **Prioridade:** P0
- **Categoria:** Regras de negócio
- **Evidência:** Validador de fatura aceita desconto 0–100 enviado pelo cliente; não há cálculo no servidor.
- **Impacto:** Impede manipulação de preço e inconsistência fiscal.
- **Alteração DER:** A decidir (escalões/atribuições).
- **Impacto Mendix:** UI deixa de enviar desconto livre; passa a mostrar valor calculado.
- **Dependência ERP:** Parcial.
- **Dependências:** AUD-001, AUD-002.
- **Aprovação:** Produto e finanças.
- **Passos:** Definir base de cálculo, escalões, limite, acumulação, expiração e momento de atribuição.
- **Critérios de aceitação:** Regra documentada; desconto calculado no servidor; testes de limites.
- **Esforço:** D

### AUD-004 — Definir perfis, permissões e bootstrap de administrador

- **Prioridade:** P0
- **Categoria:** Segurança/DER
- **Evidência:** Sem perfil no modelo; sem rota de utilizadores; criação manual de admin.
- **Impacto:** Base para RBAC e menor privilégio.
- **Alteração DER:** Sim (perfil ou tabela de papéis), sujeita a aprovação.
- **Impacto Mendix:** Menus e ações condicionados por perfil; 403.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma; alimenta AUD-005.
- **Aprovação:** Produto e segurança.
- **Passos:** Definir perfis; matriz de permissões; processo de bootstrap; política de passwords.
- **Critérios de aceitação:** Matriz aprovada; bootstrap seguro; utilizadores mínimos definidos.
- **Esforço:** D/M

### AUD-005 — Implementar RBAC e negação por omissão

- **Prioridade:** P1
- **Categoria:** Segurança
- **Evidência:** Qualquer token acede a clientes, altera estado e elimina.
- **Impacto:** Reduz exposição de PII e alterações indevidas.
- **Alteração DER:** Depende de AUD-004.
- **Impacto Mendix:** 403 e visibilidade por perfil.
- **Dependência ERP:** Não.
- **Dependências:** AUD-004.
- **Aprovação:** Segurança e produto.
- **Passos:** Middleware de autorização; políticas por rota; conta de serviço; testes 401/403; logs de negação.
- **Critérios de aceitação:** Todas as rotas protegidas têm política; consulta não escreve; sem política = negar; testes cobrem perfis.
- **Esforço:** L

### AUD-006 — Corrigir `/api/v1/health/db`

- **Prioridade:** P1
- **Categoria:** Segurança/Contrato
- **Evidência:** Código público em `health.routes.ts:6-7`; contrato e OpenAPI indicam proteção.
- **Impacto:** Elimina divergência e exposição de estado da BD.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Health check e contrato.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica/segurança.
- **Passos:** Decidir proteger ou tornar público no contrato; alinhar OpenAPI; adicionar teste.
- **Critérios de aceitação:** Código, OpenAPI e documentação coerentes; teste cobre 200/401/503.
- **Esforço:** S

### AUD-007 — Implementar módulo de leads

- **Prioridade:** P1
- **Categoria:** Funcional
- **Evidência:** Tabela, tipos e validadores existem; sem rotas/serviço/repositório.
- **Impacto:** Desbloqueia o fluxo comercial e a conversão.
- **Alteração DER:** Sim (conversão e histórico), sujeita a aprovação.
- **Impacto Mendix:** 7 operações novas.
- **Dependência ERP:** Não.
- **Dependências:** AUD-004, AUD-005, AUD-002/003 quando aplicável.
- **Aprovação:** Produto.
- **Passos:** Repositório; serviço de transições; tentativas atómicas; conversão; rotas; testes.
- **Critérios de aceitação:** CRUD e transições válidas; máximo de tentativas; conversão rastreável; 403/409 testados.
- **Esforço:** L/XL

### AUD-008 — Implementar módulo de faturas locais

- **Prioridade:** P1
- **Categoria:** Funcional
- **Evidência:** Tabela, tipos e validadores existem; sem rotas/serviço/repositório; desconto livre.
- **Impacto:** Permite preparar faturação sem emissão fiscal.
- **Alteração DER:** A decidir (estado/pagamento).
- **Impacto Mendix:** 4 operações novas e campos calculados.
- **Dependência ERP:** Parcial.
- **Dependências:** AUD-002, AUD-003, AUD-001.
- **Aprovação:** Produto/finanças.
- **Passos:** Serviço de cálculo; repositório; rotas; estados; testes; integração com cliente.
- **Critérios de aceitação:** Desconto calculado no servidor; sem emissão fiscal; desconto e referência externa validados; estados definidos; testes de limites.
- **Esforço:** L

### AUD-009 — Expor sincronização e emissão Vendus com idempotência

- **Prioridade:** P1 (após AUD-001)
- **Categoria:** Integração ERP
- **Evidência:** Serviço live devolve 501; sem rotas; sem persistência do ID; sem idempotência.
- **Impacto:** Necessário para operação real; risco de duplicados e perda de documentos.
- **Alteração DER:** Sim (unicidade/mapeamento).
- **Impacto Mendix:** 3 operações e estados de erro.
- **Dependência ERP:** Sim.
- **Dependências:** AUD-001, AUD-014, AUD-005.
- **Aprovação:** Produto, finanças e responsável ERP.
- **Passos:** Rotas; timeout/retry; chave de idempotência; persistência; testes em `tests`; rollback.
- **Critérios de aceitação:** Repetição não duplica; ID remoto persistido; falhas recuperáveis; `normal` bloqueado sem aprovação.
- **Esforço:** L/XL

### AUD-010 — Corrigir erros de parser JSON e garantir `X-Request-Id`

- **Prioridade:** P1
- **Categoria:** Erros/Contrato
- **Evidência:** JSON `{` devolveu 500 `INTERNAL_ERROR` sem `X-Request-Id`; parser antes do request ID.
- **Impacto:** Contrato correto, diagnóstico e experiência Mendix.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** 400/413 em vez de 500.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica.
- **Passos:** Mover identificação para antes do parser ou tratar erros; mapear 400/413; testes.
- **Critérios de aceitação:** JSON inválido = 400; corpo grande = 413; ambas com `X-Request-Id`; logs sem PII.
- **Esforço:** S

### AUD-011 — Criar auditoria de operações sensíveis

- **Prioridade:** P1
- **Categoria:** Segurança/Conformidade
- **Evidência:** Sem tabela/log de auditoria; alterações e eliminações não rastreáveis.
- **Impacto:** Responsabilização, investigação e conformidade.
- **Alteração DER:** Sim (tabela de auditoria), sujeita a aprovação.
- **Impacto Mendix:** Nenhum direto; pode expor consulta a administradores.
- **Dependência ERP:** Não.
- **Dependências:** AUD-004/005.
- **Aprovação:** Segurança/DPO.
- **Passos:** Definir eventos; tabela; escrita transacional; retenção; consulta restrita.
- **Critérios de aceitação:** Criação/edição/eliminação/estado e acessos relevantes registados com ator e request ID.
- **Esforço:** L

### AUD-012 — Reduzir exposição de PII e mutação de estado

- **Prioridade:** P1
- **Categoria:** Segurança/Dados
- **Evidência:** Listagem devolve PII a qualquer token; `PAGO`/`CANCELADO` controlados pelo cliente.
- **Impacto:** Menor privilégio e integridade financeira.
- **Alteração DER:** Nenhuma imediata; depende de AUD-002/004.
- **Impacto Mendix:** Campos condicionados por perfil; ações restritas.
- **Dependência ERP:** Não.
- **Dependências:** AUD-002, AUD-005.
- **Aprovação:** Segurança/produto.
- **Passos:** Campos por perfil; remover `estado` do create/PATCH livre; validar transições; testes.
- **Critérios de aceitação:** Consulta não vê campos sensíveis desnecessários; só perfil autorizado altera estado; testes 403.
- **Esforço:** M

### AUD-013 — Normalizar email e validar NIF/duplicados

- **Prioridade:** P1
- **Categoria:** Qualidade de dados
- **Evidência:** `lead.email` único case-sensitive; `cliente.email` sem unicidade; NIF sem checksum.
- **Impacto:** Duplicados e dados inconsistentes.
- **Alteração DER:** Índice funcional e eventual normalização; sem coluna obrigatória.
- **Impacto Mendix:** Validação e mensagens de duplicado.
- **Dependência ERP:** Parcial (NIF).
- **Dependências:** Nenhuma.
- **Aprovação:** Produto.
- **Passos:** Normalizar; índice `lower(email)`; decidir duplicados de cliente; validar NIF.
- **Critérios de aceitação:** Emails equivalentes não duplicam leads; regra de cliente documentada; NIF validado.
- **Esforço:** M

### AUD-014 — Garantir unicidade e consistência do ID Vendus

- **Prioridade:** P1 (quando ERP ativo)
- **Categoria:** Integração/DER
- **Evidência:** `vendus_cliente_id` sem `UNIQUE`; documentação contraditória.
- **Impacto:** Evita duplicação e associações erradas.
- **Alteração DER:** Sim, índice único parcial.
- **Impacto Mendix:** Nenhum direto.
- **Dependência ERP:** Sim.
- **Dependências:** AUD-001, AUD-009.
- **Aprovação:** Técnica/ERP.
- **Passos:** Índice; validação; migração de dados; testes de concorrência.
- **Critérios de aceitação:** Um cliente local por ID remoto; conflitos tratados; migração testada.
- **Esforço:** S/M

### AUD-015 — Criar testes de integração, contrato e CI

- **Prioridade:** P1
- **Categoria:** Qualidade
- **Evidência:** 4 testes ignorados; sem CI; sem validação OpenAPI.
- **Impacto:** Regressões e divergência de contrato.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Contrato estável.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica.
- **Passos:** PostgreSQL em CI; migrações; testes HTTP; contrato; typecheck; audit; build.
- **Critérios de aceitação:** Pipeline bloqueia falhas; integração corre em cada PR; OpenAPI validado.
- **Esforço:** L

### AUD-016 — Remediar dependências vulneráveis

- **Prioridade:** P1
- **Categoria:** Segurança/Dependências
- **Evidência:** `tar` crítica e `zod` alta no `npm audit`.
- **Impacto:** Risco de DoS/consumo e dívida de segurança.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Nenhum direto.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica/segurança.
- **Passos:** Avaliar versões; testar Zod 4/bcrypt; atualizar lock; rever breaking changes.
- **Critérios de aceitação:** Sem CVEs altas/críticas não aceites; testes passam; build nativo validado.
- **Esforço:** M

### AUD-017 — Fortalecer rate limiting

- **Prioridade:** P2
- **Categoria:** Segurança/Operação
- **Evidência:** `Map` em memória, sem purge; `req.ip` sem `trust proxy`.
- **Impacto:** Proteção inconsistente em escala/proxy.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Nenhum direto.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica.
- **Passos:** Definir proxy; armazenamento partilhado; expiração; limites por conta/IP; testes.
- **Critérios de aceitação:** Limite funciona atrás de proxy e em múltiplas instâncias; memória controlada.
- **Esforço:** M

### AUD-018 — Endurecer JWT e sessão

- **Prioridade:** P2
- **Categoria:** Segurança
- **Evidência:** `jwt.verify` sem algoritmos/emissor/audiência; logout sem revogação.
- **Impacto:** Reduz superfície de tokens e sessões antigas.
- **Alteração DER:** A decidir (versão de sessão/revogação).
- **Impacto Mendix:** Renovação/expiração.
- **Dependência ERP:** Não.
- **Dependências:** AUD-004.
- **Aprovação:** Segurança.
- **Passos:** Fixar algoritmo; claims; expiração; decidir revogação/refresh; testes.
- **Critérios de aceitação:** Tokens inválidos/expirados rejeitados; política de logout documentada.
- **Esforço:** M

### AUD-019 — Alinhar `DB_SCHEMA`, esquema e migrações

- **Prioridade:** P2
- **Categoria:** Base de dados
- **Evidência:** `DB_SCHEMA` não usado; SQL hardcoded; `schema.sql` duplicado; sem lock.
- **Impacto:** Ambientes e migrações inconsistentes.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Nenhum.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica.
- **Passos:** Fonte única; advisory lock; schema configurável; testes de migração; documentação.
- **Critérios de aceitação:** Migração concorrente segura; `DB_SCHEMA` funciona ou é removido; sem duplicação.
- **Esforço:** M

### AUD-020 — Melhorar observabilidade e readiness

- **Prioridade:** P2
- **Categoria:** Operação
- **Evidência:** Logs simples; sem métricas/tracing; health do ERP ausente.
- **Impacto:** Diagnóstico e operação.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Health e request ID.
- **Dependência ERP:** Parcial.
- **Dependências:** AUD-006.
- **Aprovação:** Técnica.
- **Passos:** Logs estruturados; métricas; readiness; timeout; alertas.
- **Critérios de aceitação:** Erros correlacionáveis por request ID; readiness reflete BD/ERP; alertas definidos.
- **Esforço:** M

### AUD-021 — Corrigir desvios de contrato e documentação

- **Prioridade:** P2
- **Categoria:** Documentação/Contrato
- **Evidência:** `/health/db`; decisões 12/14/18; `vendus_cliente_id`; `totalPages`.
- **Impacto:** Evita más integrações Mendix e decisões erradas.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Regeneração do SDK.
- **Dependência ERP:** Não.
- **Dependências:** AUD-006.
- **Aprovação:** Técnica/produto.
- **Passos:** Corrigir OpenAPI; marcar planeadas; alinhar contagens; validar exemplos; revisão.
- **Critérios de aceitação:** OpenAPI valida; código e docs coerentes; operações planeadas não consumíveis.
- **Esforço:** M

### AUD-022 — Corrigir pesquisa e paginação

- **Prioridade:** P2
- **Categoria:** Funcional/Contrato
- **Evidência:** `q` sem escape; `totalPages` mínimo 0 vs 1; sem limite máximo de página.
- **Impacto:** Resultados inesperados e contrato incorreto.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Paginação.
- **Dependência ERP:** Não.
- **Dependências:** Nenhuma.
- **Aprovação:** Técnica.
- **Passos:** Escapar `%`/`_`; alinhar mínimo; limite; testes.
- **Critérios de aceitação:** Pesquisa literal previsível; contrato igual ao código; testes de limites.
- **Esforço:** S

### AUD-023 — Melhorar erros de conflito e concorrência

- **Prioridade:** P2
- **Categoria:** Dados/Erros
- **Evidência:** 23505 genérico; eliminação com verificação e delete separados.
- **Impacto:** UX e integridade sob concorrência.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Mensagens 409.
- **Dependência ERP:** Não.
- **Dependências:** AUD-019.
- **Aprovação:** Técnica.
- **Passos:** Mapear NIF duplicado; transação/`DELETE ...` com condição; testes concorrentes.
- **Critérios de aceitação:** 409 específico; sem cliente eliminado com dependências criadas em corrida.
- **Esforço:** M

### AUD-024 — Criar artefactos de deployment e operação

- **Prioridade:** P2
- **Categoria:** Operação
- **Evidência:** Sem Docker, compose, CI, HTTPS ou backup documentado.
- **Impacto:** Reprodutibilidade e operação segura.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** URL e ambientes.
- **Dependência ERP:** Não.
- **Dependências:** AUD-001.
- **Aprovação:** Técnica/operações.
- **Passos:** Docker; compose de dev; pipeline; TLS; segredos; backup/restore.
- **Critérios de aceitação:** Ambiente reprodutível; segredos fora do código; backup testado.
- **Esforço:** L

### AUD-025 — Corrigir política de password e tipos Node

- **Prioridade:** P3
- **Categoria:** Segurança/Qualidade
- **Evidência:** Password 128 vs bcrypt 72 bytes; `@types/node` 22 com Node 24.
- **Impacto:** Consistência e clareza.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Mensagens de password.
- **Dependência ERP:** Não.
- **Dependências:** AUD-004.
- **Aprovação:** Segurança.
- **Passos:** Limite efetivo; política; alinhar tipos; testes.
- **Critérios de aceitação:** Password validada antes do bcrypt; sem truncamento silencioso; typecheck limpo.
- **Esforço:** S

### AUD-026 — Atualizar README e documentação Mendix

- **Prioridade:** P3
- **Categoria:** Documentação
- **Evidência:** Versões de Node/npm; caminho `API_ginasio`; estados de teste otimistas; contagem de decisões.
- **Impacto:** Onboarding e confiança.
- **Alteração DER:** Nenhuma.
- **Impacto Mendix:** Instruções corretas.
- **Dependência ERP:** Não.
- **Dependências:** AUD-021.
- **Aprovação:** Técnica.
- **Passos:** Corrigir caminho/versões; alinhar contagens; distinguir implementado/planeado/testado.
- **Critérios de aceitação:** README reproduzível; documentação sem contradições conhecidas.
- **Esforço:** S

---

## 25. Plano de execução, decisões bloqueantes e critérios de saída

### 25.1 Ordem recomendada

1. **Decidir antes de construir:** AUD-001 a AUD-004 (ERP, pagamento, desconto, perfis).
2. **Fechar segurança e contrato:** AUD-005, AUD-006, AUD-010, AUD-011, AUD-012, AUD-016 e AUD-021.
3. **Estabilizar qualidade:** AUD-015, AUD-019 e AUD-022.
4. **Implementar domínio:** AUD-007, AUD-008, AUD-013, AUD-014 e AUD-023.
5. **Integrar ERP:** AUD-009 apenas depois de AUD-001 e com modo `tests`.
6. **Endurecer operação:** AUD-017, AUD-018, AUD-020, AUD-024, AUD-025 e AUD-026.

### 25.2 Fases

| Fase | Objetivo | Entregáveis | Bloqueios |
|---|---|---|---|
| Fase 0 — Decisão | Fixar regras e ERP | ADRs, matriz de permissões, modelo de estados | Produto/finanças/segurança |
| Fase 1 — Segurança | Reduzir risco imediato | RBAC, auditoria, erros 400/413, health/db, CVEs | Fase 0 (RBAC) |
| Fase 2 — Contrato e qualidade | Tornar o contrato fiável | OpenAPI alinhado, CI, testes de BD, docs | Fase 1 |
| Fase 3 — Domínio | Completar leads e faturas | 11 operações locais (7 leads + 4 faturas), transições e conversão | Fase 0 e 2 |
| Fase 4 — ERP | Sincronização/emissão controlada | 3 operações, idempotência, testes ERP | Fase 0 e 3 |
| Fase 5 — Operação | Preparar produção | Docker, métricas, backups, TLS, runbooks | Fase 1–4 |

### 25.3 Bloqueios

- Escolha do ERP e âmbito fiscal.
- Modelo de estado de pagamento e evidência.
- Regra de desconto por indicações.
- Perfis, permissões e bootstrap de administrador.
- Aprovação para alterações DER.
- PostgreSQL e ambiente Mendix/ERP reais para validação.
- Artefactos externos em falta (relatório, BPMN, DER original, projeto Mendix, Postman, Moloni).

### 25.4 Critérios de saída para produção

- Nenhuma decisão P0 em aberto.
- RBAC aplicado e testado em todas as rotas.
- Auditoria de operações sensíveis ativa.
- `/health/db`, OpenAPI e documentação coerentes.
- JSON inválido e corpo excessivo devolvem 400/413 com `X-Request-Id`.
- Sem CVEs críticas/altas não aceites formalmente.
- Testes unitários, HTTP, integração e contrato a passar em CI.
- Leads e faturas implementados com regras aprovadas.
- ERP em modo `tests` validado; `normal` apenas com aprovação formal.
- Backups, TLS, segredos e runbooks operacionais definidos.
- Política de retenção e acesso a PII aprovada.

### 25.5 Recomendação final

Manter o núcleo de clientes como base, mas **não ativar produção, `VENDUS_MODE=live` ou `VENDUS_DOCUMENT_MODE=normal`** antes de fechar as decisões P0 e os controlos P1. A ordem mais segura é: decidir, proteger, alinhar contrato, testar, implementar domínio e só depois integrar ERP.

A documentação existente é uma boa base, mas deve ser tratada como contrato em evolução, não como prova de implementação. As operações planeadas não devem ser geradas no Mendix até estarem registadas e testadas.
