# Auditoria final da API de clientes, leads e faturação

| Campo | Valor |
|---|---|
| Data | 3 de dezembro de 2026, hora de Lisboa. Ronda remota entre 23:37 e 23:42 |
| Referência histórica | Commit `df77005` |
| Revisão observada no Render | `ec9d72b02290ef99e2a2e50b387a5d11de5f2b43` |
| Ambiente | Cliente HTTP → Render → API REST → PostgreSQL no Neon |
| URL | [ginasio-udl8.onrender.com](https://ginasio-udl8.onrender.com) |
| Resultado | **35/35 operações exercitadas no Render**, **93/93 casos funcionais** e **32/32 sondas complementares** aprovados |
| Critérios da auditoria | **8 validados, 16 parciais, 3 pendentes** |

Os fluxos publicados permitem iniciar a homologação do Mendix. O ensaio local de concorrência revelou uma divergência no contrato de eliminação de clientes. Se uma dependência for criada entre a verificação e a eliminação, a API pode devolver **500 em vez de 409**. A base recusa a eliminação. A emissão fiscal continua bloqueada e o Vendus publicado opera em mock.

## 1. Comparação com a auditoria original

A auditoria de `df77005` registou 12 operações e 21 planeadas, de um alvo de 33. A revisão atual tem 35 operações no catálogo e no OpenAPI, incluindo o bootstrap inicial e o segundo caminho para a sonda de base de dados. O alcance foi confirmado pelos pedidos ao Render e pela comparação entre catálogo, OpenAPI e composição das rotas. A auditoria original foi preservada como referência histórica. [Auditoria original](AUDITORIA_API.md) · [Catálogo](API_ENDPOINTS.md) · [OpenAPI](openapi.yaml)

| Área original | Estado atual comprovado |
|---|---|
| Autenticação sem gestão de utilizadores, RBAC pendente | CRUD de utilizadores, bootstrap de uso único, três perfis, sessão revogável e minimização para VISUALIZADOR. Falta a aprovação formal das permissões e da operação da conta Mendix. |
| Leads e faturas no contrato, sem módulos operacionais | CRUD e transições de leads, faturas locais, listas aninhadas e persistência observada. Continuam abertas a conversão rastreável, as regras de pagamento e os descontos automáticos. |
| Vendus com sonda de estado | Sincronização e simulação idempotentes em mock, com persistência. A via fiscal devolve 501. O fluxo real e a unicidade global do vínculo externo continuam em aberto. |
| Contrato, erros e preparação operacional incompletos | OpenAPI válido, erros correlacionados e sonda de BD autenticada. Permanecem a corrida na eliminação, a ausência de evidência de alertas, a falta de CI por PR e a recuperação de backups por validar. |

O plano descreve a execução prevista. O relatório de correções descreve entregas declaradas. Esta auditoria classifica cada item pelo respetivo critério e pela evidência obtida. O AUD-027 foi acrescentado no plano e avaliado segundo os critérios ali definidos. [Plano de correções](../PLANO_CORRECOES_API.md) · [Relatório de correções](../RELATORIO_CORRECOES_API.md) · [Decisões pendentes](DECISOES_PENDENTES.md) · [Relatório Render–Neon, §12](RELATORIO_TESTES_RENDER_NEON.md#12-validação-end-to-end-autenticada-no-render)

## 2. Critérios de aceitação AUD-001 a AUD-027

**VALIDADO** indica que há evidência para os critérios da auditoria no âmbito descrito. **PARCIAL** indica que existe implementação ou evidência, com um critério ainda por cumprir ou validar. **PENDENTE** indica que a decisão ou o requisito central continua aberto. Os identificadores A e B remetem para os pedidos na secção 4.

| Item | Estado | Critério e evidência atual |
|---|---|---|
| AUD-001 · ERP e âmbito fiscal | PENDENTE | A62 devolveu 501 e bloqueou a emissão. Falta um ADR aprovado com ERP, âmbito, ambientes e responsáveis. |
| AUD-002 · Pagamento e faturas | PARCIAL | A29 aceitou `PAGO` com ADMIN. B19 recusou a alteração de estado com GESTOR. Falta aprovar a máquina de estados, as evidências de pagamento, a relação com faturas e os casos de teste correspondentes. |
| AUD-003 · Desconto por indicações | PENDENTE | A49, A50 e A53 validam limites do desconto explícito. Falta definir escalões e momento de atribuição, calcular o desconto no servidor e testar essa regra. |
| AUD-004 · Perfis e primeiro administrador | PARCIAL | Bootstrap 201 e proteção do último ADMIN no §12 do relatório Render–Neon. Nesta ronda A2 devolveu 409 e A3 autenticou o ADMIN existente. Falta aprovar a matriz e definir as contas mínimas de operação e integração. |
| AUD-005 · RBAC e negação por omissão | PARCIAL | A14–A16, B11–B13 e B17–B19 comprovam permissões dos três perfis. As rotas atuais têm controlos, mas o middleware é aplicado pelos routers. Falta uma verificação que negue por omissão ou detete uma futura rota autenticada sem política explícita. |
| AUD-006 · Sonda de base de dados | VALIDADO | A7/A8 devolveram 200 com `database: "connected"`; H04/H05 devolveram 401 sem JWT. Ensaio local com a BD inacessível devolveu 503 com `database: "unavailable"` em ambos os caminhos. OpenAPI e catálogo alinham. |
| AUD-007 · Leads e conversão | PARCIAL | A34–A48 validaram CRUD, transições, três tentativas e conflito na quarta. B12 validou a ocultação do email. O [teste de integração](../tests/integration/cliente.integration.test.ts#L237) verificou 403 ao criar um lead com VISUALIZADOR. `INSCRITO` fica persistido. Falta vincular o lead ao cliente convertido e provar a conversão de ponta a ponta. |
| AUD-008 · Faturas locais | PARCIAL | A49–A55, A62 e B7 confirmam limites 0 e 100, rejeição de 101, unicidade externa, imutabilidade do mock e bloqueio fiscal. Faltam estados de fatura aprovados e o cálculo automático no servidor. |
| AUD-009 · Vendus e idempotência | PARCIAL | A58/A59 repetiram a sincronização com o mesmo identificador, relido em B3. A63–A66 validaram simulação, repetição, conflito e consulta. A62 bloqueou a emissão. Falta validar o ID do serviço real e a recuperação de falhas externas. |
| AUD-010 · Parser de JSON e pedido correlacionado | VALIDADO | A sonda A02 devolveu 400 `INVALID_JSON`; A03 devolveu 413 `PAYLOAD_TOO_LARGE`. O identificador no corpo coincide com `X-Request-Id`. O [middleware de erros](../src/middleware/error.middleware.ts) omite corpo, credenciais e mensagem SQL nos eventos destas falhas. |
| AUD-011 · Auditoria de operações sensíveis | PARCIAL | A implementação regista login e mutações com contexto de ator e pedido. Os testes confirmaram a correlação HTTP. Falta cobertura explícita de leituras sensíveis e evidência de retenção e consulta dos eventos no Render. |
| AUD-012 · Minimização de dados pessoais | VALIDADO | B11/B12 confirmaram que VISUALIZADOR recebe `null` nos campos pessoais previstos e no email do lead. A15/A16, B13 e B19 confirmaram recusas 403 de escrita, leitura financeira, Vendus e alteração de pagamento. |
| AUD-013 · Email, duplicados e NIF | PARCIAL | A39 recusou um email de lead equivalente com maiúsculas diferentes. A27 recusou NIF duplicado e A22 rejeitou dados inválidos. A regra de cliente está documentada. Faltam decidir a verificação de email e validar o checksum português do NIF quando aprovado. |
| AUD-014 · Unicidade do cliente Vendus | PENDENTE | O mock mantém o vínculo por cliente (A58/A59 e B3). O [schema](../database/schema.sql) não garante um único cliente local por `vendus_cliente_id`. Faltam decisão, análise de duplicados e migração testada. |
| AUD-015 · Testes, contrato e CI | PARCIAL | A suíte completa aprovou 62 testes e o OpenAPI passou no validador. O diretório de trabalho não tem pipeline versionado que execute integração e bloqueie PRs em falha. |
| AUD-016 · Dependências | VALIDADO | `npm audit --audit-level=high` devolveu zero vulnerabilidades. Build, suíte completa e login com bcrypt no Render foram aprovados. |
| AUD-017 · Limite de tentativas | PARCIAL | De um mesmo cliente, cinco pedidos com credenciais fictícias devolveram 401 e o sexto devolveu 429 com `Retry-After`. O [limitador](../src/middleware/rate-limit.middleware.ts) limpa entradas expiradas, mantém estado por processo e não define limite absoluto de chaves. A coordenação entre instâncias e o tratamento do IP atrás do proxy ficaram por validar. |
| AUD-018 · JWT e sessão | VALIDADO | A17/A18 confirmaram revogação por logout, B26 confirmou invalidação após eliminação do utilizador. Localmente, JWT expirado, emissor, audiência e algoritmo incompatíveis foram rejeitados. O contrato documenta o alcance do logout. |
| AUD-019 · Esquema e migrações | PARCIAL | As cinco migrações são incrementais. O [runner](../scripts/migrate.mjs) usa `pg_advisory_xact_lock` e inventário por ficheiro. A configuração versionada deixou de expor `DB_SCHEMA` e usa `public`. O snapshot mantém definições também presentes nas migrações. A aplicação manual no Neon foi indicada pelo utilizador. A lista remota de migrações e a concorrência do runner ficaram fora da validação desta ronda. |
| AUD-020 · Observabilidade e readiness | PARCIAL | Sondas de BD operacionais, códigos estruturados e IDs HTTP correlacionáveis, com estado Vendus consultável (A57). Falta observar readiness perante falha de um ERP real e verificar alertas, métricas e retenção de logs no serviço. |
| AUD-021 · Contrato REST | VALIDADO | Validador OpenAPI aprovado. Catálogo e OpenAPI têm os mesmos 35 pares método/caminho, todos exercitados no Render. A exceção de concorrência na implementação do 409 está registada em AUD-023 e os desvios no guia Mendix em AUD-026. |
| AUD-022 · Pesquisa e paginação | VALIDADO | A31 combinou pesquisa, estado e paginação. A32 pesquisou `%_` como texto literal e devolveu lista vazia com `totalPages: 0`. A33 rejeitou `pageSize=101`; A11 e B6 aceitaram `100`. A documentação e o validador alinham para estes limites. |
| AUD-023 · Conflitos e concorrência | PARCIAL | Unicidades devolveram 409 (A27/A39/A51). Um cliente com vínculos conhecidos devolveu 409 (A56). No ensaio local de corrida, PostgreSQL devolveu `23001` e a API respondeu **500**, contrariando o 409 esperado. O middleware só mapeia `23503` para o erro de FK. |
| AUD-024 · Deployment e recuperação | PARCIAL | Build e execução verificados, ambiente publicado respondeu e o README descreve migrações, configuração e segredos. Falta evidência de restauro de backup e confirmação da remoção do segredo temporário no Render. O bootstrap já está fechado pela aplicação (A2). |
| AUD-025 · Palavra-passe e tipos Node | VALIDADO | Validação de 72 bytes UTF-8 antes de bcrypt, incluindo entrada multibyte nos testes. Typecheck e build aprovados. |
| AUD-026 · README e Mendix | PARCIAL | README dá instruções para execução e deploy. O [guia Mendix](INTEGRACAO_MENDIX.md#7-ler-e-tratar-respostas) ainda descreve perfis como pendentes, indica `INSERT` com bcrypt como preparação e apresenta um mapeamento de erro demasiado estreito para `details`. Falta validar um projeto Mendix real com o contrato atual. |
| AUD-027 · Lembretes por email | PARCIAL | O capturador SMTP local confirmou o agendador, a cadência mínima de 72h, o máximo de três envios e rollback quando o SMTP devolve 550. Faltam aprovação da cadência e do texto, e validação num capturador autorizado no Render. Uma aceitação SMTP seguida de falha no commit ainda pode causar reenvio. |

## 3. Testes locais executados

| Verificação | Resultado |
|---|---|
| `npm run typecheck` e `npm run build` | Ambos concluíram com código de saída 0. |
| `npm test` | 52 passaram, 10 testes de integração saltados pela configuração padrão. |
| `npm test` com `RUN_DB_TESTS=1` | 62 passaram em 11 ficheiros, incluindo os 10 de integração, com PostgreSQL local descartável já migrado. |
| `npm audit --audit-level=high` | 0 vulnerabilidades reportadas. |
| Validador Swagger CLI | `docs/openapi.yaml` válido. Catálogo e OpenAPI com os mesmos 35 pares método/caminho. |
| Sondas de BD e JWT | Dois 401 sem token, dois 503 autenticados com a BD local inacessível e quatro 401 para JWT expirado ou com emissor, audiência ou algoritmo incompatíveis. |
| SMTP loopback | Três entregas capturadas; três tentativas persistidas; cadência de 72h e agendamento verificados; resposta SMTP 550 deixou a contagem intacta. |
| Eliminação concorrente | **FALHOU**. Esperado 409 `CLIENTE_COM_DEPENDENCIAS`, obtido 500, SQLSTATE `23001`. |

A suíte correu com Node.js 24.13.1, npm 11.8.0 e Vitest 5.1.2. O Vite avisou sobre a futura compatibilidade de `vitest.config.ts` com o carregador nativo. O aviso não impediu a execução. O ensaio de concorrência foi adicional à suíte de 62 testes.

Para reproduzir o defeito em isolamento, inserir uma dependência de um cliente fictício com uma transação ainda aberta, solicitar a eliminação por HTTP e confirmar que o SQL de eliminação aguarda pelo lock. Ao confirmar a inserção, o PostgreSQL rejeita a eliminação por `ON DELETE RESTRICT`. O log do ensaio registou `23001`, enquanto o [middleware de erro](../src/middleware/error.middleware.ts) reconhece `23503` e cai em 500 para este caso. O esperado é mapear a violação de restrição no contexto da eliminação do cliente e proteger o caso com um teste de regressão concorrente. [Serviço de clientes](../src/services/cliente.service.ts) · [Esquema](../database/schema.sql)

## 4. Resultados HTTP do Render

Os **93/93 casos funcionais (100%)** correspondem a 67 pedidos na primeira série e 26 numa sessão posterior. Usaram-se JWT válidos dos perfis necessários para leituras e escritas, com casos separados de recusa de autorização. O pedido de bootstrap obteve o 409 esperado de ambiente inicializado. A criação inicial com 201 tem evidência na ronda anterior. A emissão fiscal devolveu o 501 esperado. As latências HTTP observadas variaram entre **196 e 1931 ms** nas séries funcionais. [Primeira execução do bootstrap](RELATORIO_TESTES_RENDER_NEON.md#bootstrap-autenticação-e-ligação-à-base)

Cada coluna com vários valores segue a ordem dos casos. **A** corresponde ao prefixo `audit-404ccc3d-` e **B** a `audit-0e878c58-` no cabeçalho `X-Request-Id`. Cada caso aprovado abaixo cumpriu o código esperado e as verificações de resposta pertinentes. Os 93 pedidos estão incluídos uma vez na matriz.

| Método | Operação | HTTP esperado | HTTP obtido | Tempo (ms) | Casos | Passou |
|---|---|---|---|---|---|---|
| GET | `/health` | 200, 200 | 200, 200 | 314, 396 | A1, A5 | 2/2 |
| GET | `/api/v1/health` | 200 | 200 | 266 | A6 | 1/1 |
| GET | `/api/v1/health/db` | 200 | 200 | 375 | A7 | 1/1 |
| GET | `/health/db` | 200 | 200 | 367 | A8 | 1/1 |
| POST | `/api/v1/auth/login` | 200, 200, 200, 200, 200 | 200, 200, 200, 200, 200 | 1625, 1622, 1931, 1650, 1828 | A3, A13, B1, B10, B17 | 5/5 |
| POST | `/api/v1/auth/logout` | 204 | 204 | 210 | A17 | 1/1 |
| GET | `/api/v1/auth/me` | 200, 401, 401 | 200, 401, 401 | 196, 221, 425 | A4, A18, B26 | 3/3 |
| GET | `/api/v1/clientes` | 200, 200, 400 | 200, 200, 400 | 241, 249, 211 | A31, A32, A33 | 3/3 |
| POST | `/api/v1/clientes` | 403, 400, 201, 201, 409, 201 | 403, 400, 201, 201, 409, 201 | 302, 241, 236, 253, 230, 468 | A15, A22, A23, A24, A27, B20 | 6/6 |
| GET | `/api/v1/clientes/{id}` | 404, 200, 200, 200, 404 | 404, 200, 200, 200, 404 | 213, 345, 233, 224, 380 | A26, A28, B3, B11, B23 | 5/5 |
| PATCH | `/api/v1/clientes/{id}` | 200, 400, 403 | 200, 400, 403 | 230, 227, 367 | A29, A30, B19 | 3/3 |
| DELETE | `/api/v1/clientes/{id}` | 204, 409, 204 | 204, 409, 204 | 244, 239, 471 | A25, A56, B22 | 3/3 |
| GET | `/api/v1/clientes/{id}/leads` | 200 | 200 | 242 | A48 | 1/1 |
| GET | `/api/v1/clientes/{id}/faturas` | 200, 200 | 200, 200 | 259, 308 | A55, B6 | 2/2 |
| GET | `/api/v1/leads` | 200 | 200 | 225 | A47 | 1/1 |
| POST | `/api/v1/leads` | 400, 201, 201, 409 | 400, 201, 201, 409 | 217, 245, 254, 254 | A34, A35, A36, A39 | 4/4 |
| GET | `/api/v1/leads/{id}` | 200, 200, 200 | 200, 200, 200 | 205, 234, 232 | A38, B4, B12 | 3/3 |
| PATCH | `/api/v1/leads/{id}` | 200 | 200 | 259 | A41 | 1/1 |
| DELETE | `/api/v1/leads/{id}` | 204 | 204 | 212 | A37 | 1/1 |
| POST | `/api/v1/leads/{id}/tentativas-contacto` | 200, 200, 200, 409 | 200, 200, 200, 409 | 239, 231, 236, 259 | A42, A43, A44, A45 | 4/4 |
| PATCH | `/api/v1/leads/{id}/estado` | 409, 200 | 409, 200 | 264, 268 | A40, A46 | 2/2 |
| GET | `/api/v1/faturas` | 403, 200 | 403, 200 | 216, 210 | A16, A54 | 2/2 |
| POST | `/api/v1/faturas` | 400, 201, 409 | 400, 201, 409 | 218, 253, 261 | A49, A50, A51 | 3/3 |
| GET | `/api/v1/faturas/{id}` | 200, 200, 200, 200 | 200, 200, 200, 200 | 298, 209, 251, 486 | A52, A67, B5, B18 | 4/4 |
| PATCH | `/api/v1/faturas/{id}` | 200, 409 | 200, 409 | 242, 292 | A53, B7 | 2/2 |
| GET | `/api/v1/integracoes/vendus/estado` | 200, 403 | 200, 403 | 217, 210 | A57, B13 | 2/2 |
| POST | `/api/v1/integracoes/vendus/clientes/{id}/sincronizar` | 200, 200, 422 | 200, 200, 422 | 237, 220, 372 | A58, A59, B21 | 3/3 |
| POST | `/api/v1/integracoes/vendus/faturas` | 501, 201, 200, 409 | 501, 201, 200, 409 | 248, 286, 264, 266 | A62, A63, A64, A65 | 4/4 |
| GET | `/api/v1/integracoes/vendus/faturas/{id}/estado` | 200, 400, 200 | 200, 400, 200 | 235, 223, 229 | A60, A61, A66 | 3/3 |
| POST | `/api/v1/auth/bootstrap-admin` | 409 | 409 | 1781 | A2 | 1/1 |
| GET | `/api/v1/utilizadores` | 200, 403 | 200, 403 | 249, 366 | A11, A14 | 2/2 |
| POST | `/api/v1/utilizadores` | 201, 201, 201, 201 | 201, 201, 201, 201 | 1860, 1666, 1630, 1830 | A9, A10, B9, B16 | 4/4 |
| GET | `/api/v1/utilizadores/{id}` | 200, 404, 200, 200, 404, 404 | 200, 404, 200, 200, 404, 404 | 254, 210, 230, 225, 223, 367 | A12, A21, B2, B8, B15, B25 | 6/6 |
| PATCH | `/api/v1/utilizadores/{id}` | 200 | 200 | 283 | A19 | 1/1 |
| DELETE | `/api/v1/utilizadores/{id}` | 204, 204, 204 | 204, 204, 204 | 264, 271, 481 | A20, B14, B24 | 3/3 |

| Módulo | Operações | Casos funcionais |
|---|---|---|
| Health | 4/4 | 5/5 (100%) |
| Autenticação | 4/4 | 10/10 (100%) |
| Utilizadores | 5/5 | 16/16 (100%) |
| Clientes e rotas aninhadas | 7/7 | 23/23 (100%) |
| Leads | 7/7 | 16/16 (100%) |
| Faturas locais | 4/4 | 11/11 (100%) |
| Vendus | 4/4 | 12/12 (100%) |
| **Global** | **35/35** | **93/93 (100%)** |

### Evidências de resposta e persistência

| Caso | Entrada ou cenário | Resultado observado | ID Render |
|---|---|---|---|
| A2 | Bootstrap com segredo omitido da evidência | 409 `BOOTSTRAP_CONCLUIDO` | `d962db1d-4d42-44cd` |
| A3 | Login de teste com palavra-passe omitida | 200 com JWT e perfil ADMIN | `5578553d-4a93-481d` |
| A7/A8 | Sondas de BD com JWT | 200, `{"database":"connected"}` entre os campos devolvidos | `12148cf9-b6fe-446c`, `65a0748f-7da7-4e95` |
| A29/B3 | Alterar cliente para `{"estado":"PAGO"}` e reler noutro login | 200, estado persistido; B3 também confirmou ID Vendus mock | `b2d746bf-32f9-4acf`, `3387abee-6efd-41cb` |
| A45/B4 | Quarta tentativa de contacto e releitura | 409 `LIMITE_TENTATIVAS`; 200 com contador 3 e estado `INSCRITO` após a transição válida | `0ca07522-fd49-4f1f`, `053858aa-24bb-4a1b` |
| A56 | Eliminar cliente com dependências já persistidas | 409 `CLIENTE_COM_DEPENDENCIAS` | `d9e87255-f631-4e7c` |
| A58/A59 | Sincronizar duas vezes o mesmo cliente em mock | Duas respostas 200 com o mesmo identificador | `538c2786-b6d7-4e13`, `e9c512cf-af7d-4ed5` |
| A62 | Pedido sem opção de simulação | 501 `EMISSAO_FISCAL_DESATIVADA` | `e8711903-8ddd-406f` |
| A63–A65 | Simular com `{"simular":true,"clienteId":5,"referenciaOperacao":"audit-404ccc3d","descontoPercentagem":5.25}`, repetir e alterar os parâmetros | 201, 200 e 409 `REFERENCIA_OPERACAO_DUPLICADA` | `362aac19-716f-420b`, `a9a06bef-2d1b-4612`, `f184da18-360b-431d` |
| B5–B7 | Reler fatura comum e consultar lista aninhada; tentar editar a simulada | 200 com 100%; simulada presente na lista; 409 `FATURA_SIMULADA_IMUTAVEL` | `209f5a91-fb8c-4ef0`, `105e0594-0adb-4421`, `f659758a-952e-4668` |
| B8 | Reler VISUALIZADOR criado na série A | 200 com perfil e identificador esperados | `3da3f66b-b177-4d60` |
| B19/B21 | GESTOR tenta cancelar pagamento; ADMIN sincroniza cliente sem NIF | 403 `PERMISSAO_INSUFICIENTE`; 422 `NIF_OBRIGATORIO` | `2b4af7af-23a0-4324`, `5e39ff53-fcee-4140` |

O segundo login e as leituras autenticadas confirmam a persistência através da API publicada e da ligação que esta utiliza. A identificação do Neon como destino segue a configuração indicada pelo utilizador. A branch, o inventário de migrações remoto e os dados em SQL exigiriam acesso ao painel ou ao PostgreSQL. Nesta ronda não houve ligação SQL ao Neon nem execução de migrações.

| Entidade | Amostra preservada | Confirmação |
|---|---|---|
| `utilizador` | ID 6, `audit-404ccc3d-reader`, VISUALIZADOR | B8. O ADMIN inicial já existia e foi consultado em B2. |
| `cliente` | ID 5, `audit-404ccc3d-cliente`, `PAGO` | B3 |
| `lead` | ID 3, `audit-404ccc3d-lead@example.test`, `INSCRITO`, 3 tentativas | B4 |
| `fatura` | IDs 6 e 8, uma local comum e uma simulada `MOCK-audit-404ccc3d` | B5/B6 |

As eliminações incidiram em registos descartáveis criados nesta ronda. A56 tentou eliminar apenas o cliente fictício com dependências criado pela série A e a API recusou. Não houve envios reais nem emissão de documentos fiscais.

### Sondas complementares

- **25/25 casos**, incluindo 400 para JSON inválido (ID Render `7ecc7e6b-aa80-41e9`), 413 para corpo acima de 100 KiB (`bb4df5c8-718b-4cc6`), 401 para JWT ausente ou adulterado, 404 para caminho inexistente e substituição de um `X-Request-Id` inválido. Os dois casos anónimos de utilizadores esperavam originalmente 404 no roteiro da revisão antiga. Foram avaliados pelo contrato atual, com 401 `UNAUTHENTICATED` e IDs HTTP e corpo coincidentes. Os casos com JWT na matriz comprovam que as operações existem.
- **7/7 casos** de limitação e CORS. Cinco logins fictícios devolveram 401 e o sexto devolveu 429 `TOO_MANY_ATTEMPTS` com `Retry-After: 892` e ID Render `4adbd168-ca6d-4365`. O preflight de origem fictícia devolveu 204 sem `Access-Control-Allow-Origin` (`57de53a1-a52a-40e2`). As respostas ensaiadas incluíram HSTS e `X-Content-Type-Options`. Uma origem Mendix efetivamente autorizada e o comportamento em múltiplas instâncias não foram testados.

## 5. Riscos residuais e prioridades

| Prioridade | Trabalho por fechar |
|---|---|
| Alta · integridade do contrato | Cobrir a corrida de eliminação, mapear o erro PostgreSQL do caso observado para `409 CLIENTE_COM_DEPENDENCIAS` e acrescentar a regressão ao CI. |
| Alta · antes de operar com dados reais | Aprovar matriz de acesso, conta e ciclo de vida Mendix, pagamento, descontos e rastreabilidade de conversão. Aprovar ERP e configurações antes de qualquer emissão. |
| Alta · operação | Confirmar que o segredo temporário foi removido do Render e verificar backup/restauro, alertas, retenção de logs e controlo de acessos. |
| Média · consistência e continuidade | Validar a unicidade global do identificador Vendus antes de impor a constraint, preparar recuperação de falhas ERP e avaliar limites de login partilhados entre instâncias. |
| Média · emails e documentação | Aprovar conteúdo e cadência de lembretes, avaliar prevenção de duplicações após aceitação SMTP e corrigir o guia Mendix para o fluxo atual. |

## 6. Preparação para Mendix

**A API está apta para homologação Mendix** nos fluxos de autenticação, utilizadores, clientes, leads, faturas locais e simulação Vendus. O OpenAPI validado serve de ponto de partida para a importação. A importação e a execução num projeto Studio Pro, o consumo por uma origem autorizada e a conclusão do ciclo real de operação ficaram por demonstrar.

- Configurar o domínio publicado como URL base e garantir que `/api/v1` só é acrescentado uma vez. Guardar credenciais e JWT do lado servidor do Mendix. Usar o perfil mínimo aprovado para cada processo. O fluxo dispõe de login e logout, sem operação de refresh no contrato. Em caso de 401, reautenticar antes de retomar. Repetir escritas apenas quando a idempotência estiver definida e testada.
- Mapear os envelopes `data` e `pagination`, campos que podem ser `null`, `error.details` como objeto ou lista, e `X-Request-Id`. Tratar 201 e 204 explicitamente. O recurso de REST consumido do Studio Pro descreve mapeamento automático para 200 e acesso a `$latestHttpResponse` para outros sucessos. Confirmar também a configuração dos parâmetros de query, como `page`, `pageSize` e `q`. [Serviços REST consumidos no Mendix](https://docs.mendix.com/refguide/consumed-rest-service/) · [Call REST Service](https://docs.mendix.com/refguide/call-rest-action/) · [OpenAPI desta API](openapi.yaml)
- Na homologação, aceitar o 501 fiscal como estado funcional previsto e distinguir faturas com `simulada: true` nos ecrãs e relatórios. Incluir casos de 403, 409, 422 e 429, sessão revogada e conflitos da simulação. Antes da entrada em produção, corrigir o caso de eliminação concorrente e fechar os requisitos e controlos operacionais de prioridade alta.

## 7. Seguimento em 4 de dezembro de 2026

A matriz acima preserva as observações da ronda de 3 de dezembro. Na sequência dessa ronda, **AUD-023 passou a VALIDADO** nos dois testes determinísticos de concorrência em PostgreSQL local. O DELETE devolveu `409 CLIENTE_COM_DEPENDENCIAS` para uma dependência de lead e para uma de fatura, e o cliente e a dependência permaneceram acessíveis. O reteste HTTP publicado tem registo próprio. [Correções](../RELATORIO_CORRECOES_API.md#correções-após-a-auditoria-final) · [Testes Render–Neon](RELATORIO_TESTES_RENDER_NEON.md)

**AUD-015** tem pipeline versionado em GitHub Actions para push e pull request, com PostgreSQL descartável. A exigência do check para merge depende da proteção de branch. **AUD-026** tem guia Mendix atualizado e coleção Postman executada com 35 operações, 40 pedidos e 109 asserções aprovadas em ambiente local. A homologação no Studio Pro continua pendente. Os critérios de negócio em aberto estão no relatório de correções. [CI](../.github/workflows/ci.yml) · [Guia Mendix](INTEGRACAO_MENDIX.md) · [Coleção Postman](postman/README.md)
