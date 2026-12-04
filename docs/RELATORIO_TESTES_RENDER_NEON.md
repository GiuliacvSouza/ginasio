# Relatório de testes da API no Render e Neon

**Resultado mais recente (23:33, hora de Lisboa)** — [35/35 operações passaram funcionalmente no Render](#12-validação-end-to-end-autenticada-no-render), com 95/95 casos aprovados. As sondas autenticadas confirmaram a ligação PostgreSQL e a amostra fictícia das quatro tabelas foi relida pela API.

- **Ambiente observado** — serviço público Render em [ginasio-udl8.onrender.com](https://ginasio-udl8.onrender.com). A API anunciou a versão `0.1.0`. O commit da instância não é exposto. A revisão local comparada foi `a728e7b`, com a documentação do diretório de trabalho.
- **Janela** — 3 de dezembro de 2026, 21:59:11–22:01:13, hora de Lisboa (UTC+0). As duas séries de medição começaram às 22:00:22 e 22:01:11.
- **Resultado** — **20 testes passaram e 12 falharam em 32 pedidos HTTP medidos (62,5%)**. A primeira série teve 17/25 aprovações (68,0%). A série de confirmação teve 3/7. A sonda preliminar de aquecimento, sem medição de latência, e os casos bloqueados ou não executados ficam fora do cálculo.
- **Âmbito** — foram feitos pedidos HTTPS reais com verificação TLS, sem enviar credenciais reais. A auditoria usou leituras e pedidos de login inválidos antes da autenticação, além do logout público sem sessão. Os caminhos com IDs são exemplos de URL sem autenticação. Não foram efetuadas escritas de negócio, ligações diretas à base remota, migrações, emissões fiscais ou envios SMTP. O código da API não foi alterado.

## 1. Disponibilidade e ligação Render–Neon

**O Render respondeu 200 nas sondas de processo. A ligação à base falhou nas duas sondas de BD.** Tanto `GET /api/v1/health/db` como `GET /health/db` devolveram **503** com `status: "error"` e `database: "unavailable"` na confirmação. As respostas foram JSON da aplicação com identificadores do Render. O resultado indica que a sonda de BD da API falhou. Não identifica qual é o host configurado, nem demonstra uma falha geral do Neon.

A sonda preliminar devolveu 200 e reportou 6 segundos de uptime. Na primeira série o processo reportou 77–80 segundos e as sondas de BD devolveram 503 em 1 075 e 1 051 ms. Cerca de 49 segundos depois, com 126 segundos de uptime, a aplicação continuou a responder 200 e as sondas de BD voltaram a responder 503 em 289 e 322 ms. Nestas últimas respostas a aplicação reportou `latencyMs` de 95 e 100. **A falha persistiu após o aquecimento durante a janela observada.** O primeiro uptime é compatível com um arranque recente. A causa do 503 exige correlação com os logs do Render e a configuração do endpoint Neon. Credenciais, TLS, endpoint, rede e estado do compute são hipóteses ainda sem confirmação.

Há também uma divergência independente de autenticação. O contrato e [a rota local](../src/routes/health.routes.ts) exigem JWT antes de consultar a BD. O serviço publicado executou a sonda e devolveu o seu estado sem autenticação. O 503 é um resultado operacional previsto **após** autenticação, mas falhou neste teste, em que o esperado era 401.

## 2. Matriz de todos os endpoints documentados

As 29 operações OpenAPI estão presentes no código local. A tabela inclui ainda os cinco métodos de administração de utilizadores que o catálogo marca como planeados. `JWT` na coluna de autenticação é a exigência **local**. Nos GET protegidos, **PASSOU** refere-se apenas à recusa do pedido anónimo. No Render, os caminhos de controlo sob `/clientes` e `/integracoes/vendus` também devolveram 401, pelo que o 401 pode ocorrer antes de o router determinar se a rota concreta existe.

**BLOQUEADO** identifica um caso aplicável que depende de autorização, credenciais ou ambiente isolado. **NÃO IMPLEMENTADO** identifica operações planeadas e ausentes no código local. **NÃO EXECUTADO** identifica uma variante fora da execução, sem evidência HTTP para esse caso. Um 501 `EMISSAO_FISCAL_DESATIVADA` seria esperado no pedido autenticado; as sondas desta auditoria não o comprovaram.

| Método | Endpoint | Autenticação | Resultado esperado no caso | Resultado obtido | Tempo (ms) | Estado |
|---|---|---|---|---|---:|---|
| GET | `/health` | Pública | 200, sonda de processo | 200, `status: ok` (H01) | 305 | PASSOU |
| GET | `/api/v1/health` | Pública | 200, sonda de processo | 200, `status: ok` (H03) | 308 | PASSOU |
| GET | `/api/v1/health/db` | JWT | 401 anónimo, 200 conectado ou 503 indisponível com JWT | 503 anónimo (H04, R02). Ligação indisponível segundo a API | 1 075 / 289 | FALHOU |
| GET | `/health/db` | JWT | 401 anónimo, 200 ou 503 com JWT | 503 anónimo (H05, R03) | 1 051 / 322 | FALHOU |
| POST | `/api/v1/auth/login` | Pública | 400 `VALIDATION_ERROR` para `{}` | 400 (A01) | 274 | PASSOU |
| POST | `/api/v1/auth/login` | Pública | 400 `INVALID_JSON` e ID de pedido | 500 `INTERNAL_ERROR`, sem ID (A02) | 200 | FALHOU |
| POST | `/api/v1/auth/login` | Pública | 413 `PAYLOAD_TOO_LARGE` e ID de pedido | 500 `INTERNAL_ERROR`, sem ID (A03) | 422 | FALHOU |
| POST | `/api/v1/auth/login` | Pública | 200 e JWT com conta de teste | Sem credenciais autorizadas | — | BLOQUEADO |
| POST | `/api/v1/auth/logout` | Pública, Bearer opcional | 204 sem corpo | 204, 0 bytes (A04). Descarte de sessão com JWT não exercitado | 186 | PASSOU |
| GET | `/api/v1/auth/me` | JWT | 401 anónimo ou com Bearer inválido | 401 em ambos os casos (A05, A06). Consulta autenticada bloqueada | 218 / 207 | PASSOU |
| POST | `/api/v1/utilizadores` | RBAC previsto | Rota planeada | Ausente localmente. Pedido de escrita não enviado | — | NÃO IMPLEMENTADO |
| GET | `/api/v1/utilizadores` | RBAC previsto | 404 enquanto não registada | 404 `ROUTE_NOT_FOUND` (U01) | 216 | NÃO IMPLEMENTADO |
| GET | `/api/v1/utilizadores/:id` | RBAC previsto | 404 enquanto não registada | 404 `ROUTE_NOT_FOUND` (U02) | 191 | NÃO IMPLEMENTADO |
| PATCH | `/api/v1/utilizadores/:id` | RBAC previsto | Rota planeada | Ausente localmente. Pedido de escrita não enviado | — | NÃO IMPLEMENTADO |
| DELETE | `/api/v1/utilizadores/:id` | RBAC previsto | Rota planeada | Ausente localmente. Pedido de escrita não enviado | — | NÃO IMPLEMENTADO |
| GET | `/api/v1/clientes` | JWT | 401 anónimo | 401 (C01) com paginação e filtros no URL. Execução dos filtros bloqueada | 181 | PASSOU |
| POST | `/api/v1/clientes` | JWT | 201 na criação, 409 para NIF duplicado | Sem ambiente de escrita isolado | — | BLOQUEADO |
| GET | `/api/v1/clientes/:id` | JWT | 401 anónimo | 401 (C02). Consulta bloqueada | 191 | PASSOU |
| PATCH | `/api/v1/clientes/:id` | JWT | 200 na atualização | Sem ambiente de escrita isolado | — | BLOQUEADO |
| DELETE | `/api/v1/clientes/:id` | JWT | 204 sem dependências, 409 com dependências | Sem ambiente de escrita isolado | — | BLOQUEADO |
| GET | `/api/v1/clientes/:id/leads` | JWT | 401 anónimo | 401 (C03). R06 mostra que não comprova existência do handler | 202 | PASSOU |
| GET | `/api/v1/clientes/:id/faturas` | JWT | 401 anónimo | 401 (C04). R06 mostra que não comprova existência do handler | 171 | PASSOU |
| GET | `/api/v1/leads` | JWT | 401 anónimo | 404 `ROUTE_NOT_FOUND` com e sem filtros (L01, R04) | 225 / 208 | FALHOU |
| POST | `/api/v1/leads` | JWT | 201, 409 para email duplicado | Sem ambiente de escrita isolado | — | BLOQUEADO |
| GET | `/api/v1/leads/:id` | JWT | 401 anónimo | 404 `ROUTE_NOT_FOUND` (L02) | 227 | FALHOU |
| PATCH | `/api/v1/leads/:id` | JWT | 200, 409 em transição inválida | Sem ambiente de escrita isolado | — | BLOQUEADO |
| DELETE | `/api/v1/leads/:id` | JWT | 204 na eliminação | Sem ambiente de escrita isolado | — | BLOQUEADO |
| POST | `/api/v1/leads/:id/tentativas-contacto` | JWT | 200 até três tentativas, depois 409 | Sem ambiente de escrita isolado | — | BLOQUEADO |
| PATCH | `/api/v1/leads/:id/estado` | JWT | 200, 409 em transição inválida | Sem ambiente de escrita isolado | — | BLOQUEADO |
| GET | `/api/v1/faturas` | JWT | 401 anónimo | 404 `ROUTE_NOT_FOUND` com e sem filtro (F01, R05) | 199 / 190 | FALHOU |
| POST | `/api/v1/faturas` | JWT | 201 no registo local | Sem ambiente de escrita isolado | — | BLOQUEADO |
| GET | `/api/v1/faturas/:id` | JWT | 401 anónimo | 404 `ROUTE_NOT_FOUND` (F02) | 186 | FALHOU |
| PATCH | `/api/v1/faturas/:id` | JWT | 200 na alteração de desconto local | Sem ambiente de escrita isolado | — | BLOQUEADO |
| GET | `/api/v1/integracoes/vendus/estado` | JWT | 401 anónimo | 401 (V01). Modo e conteúdo autenticado bloqueados | 186 | PASSOU |
| POST | `/api/v1/integracoes/vendus/clientes/:id/sincronizar` | JWT | 200 em mock, 422 sem NIF, 501 para vínculo novo em live | Sem ambiente de escrita isolado | — | BLOQUEADO |
| POST | `/api/v1/integracoes/vendus/faturas` | JWT | 501 `EMISSAO_FISCAL_DESATIVADA` com JWT | Sem credenciais e sem ambiente de teste autorizado para tentar emissão | — | BLOQUEADO |
| GET | `/api/v1/integracoes/vendus/faturas/:id/estado` | JWT | 401 anónimo | 401 (V02). R07 mostra que não comprova existência do handler | 219 | PASSOU |

As sondas U01/U02 contam como testes **PASSOU** da ausência esperada. A disponibilidade funcional dos endpoints continua classificada como **NÃO IMPLEMENTADO** na matriz.

## 3. Evidências HTTP

Os tempos são o total medido no cliente por pedido, incluindo rede e TLS. Usaram-se até 12 s para a conexão, até 95 s para a primeira sonda de cada série e 30 s para os restantes pedidos, com 35 s na confirmação das sondas de BD. Não houve timeout nas duas séries. A tentativa do executor em rede restrita falhou antes de receber HTTP e foi repetida com acesso autorizado. Não representa indisponibilidade da API.

Para correlacionar os pedidos nos logs, o `X-Request-Id` enviado é `audit-render-d07394cb-<caso>` na primeira série e `audit-render-3ecd8e0f-<caso>` na confirmação. A02/A03 não devolveram esse cabeçalho. E02 enviou um identificador inválido e recebeu outro. Os IDs abaixo são de correlação técnica.

| Caso | Pedido ou condição | Resposta observada | Tempo (ms) | `rndr-id` ou ID de resposta | Estado |
|---|---|---|---:|---|---|
| H01 | `GET /health` | 200, `status: ok`, uptime 77 s | 305 | `3bbdcbf3-9fa2-47d9` | PASSOU |
| H04 | `GET /api/v1/health/db`, sem Bearer | 503 JSON, ID no cabeçalho | 1 075 | `1aa1d625-238d-4387` | FALHOU |
| H05 | `GET /health/db`, sem Bearer | 503 JSON, ID no cabeçalho | 1 051 | `fb637c42-d706-473c` | FALHOU |
| A01 | `POST /api/v1/auth/login` com `{}` | 400 `VALIDATION_ERROR`, ID igual no cabeçalho e no erro | 274 | `7391fb6d-9293-469b` | PASSOU |
| A02 | Login com JSON incompleto `{"username":` | 500 `INTERNAL_ERROR`, sem ID no cabeçalho e no erro | 200 | `45f529a5-4f30-491c` | FALHOU |
| A03 | Login com JSON sintético contendo 101 KiB de texto num campo | 500 `INTERNAL_ERROR`, sem ID no cabeçalho e no erro | 422 | `acda520f-d6b2-4b85` | FALHOU |
| A06 | `GET /api/v1/auth/me` com Bearer fictício | 401 `UNAUTHENTICATED` | 207 | `ee9858b3-e94b-4c50` | PASSOU |
| U01 / U02 | GET de coleção e detalhe de utilizadores | 404 `ROUTE_NOT_FOUND` em ambos | 216 / 191 | `816111eb-1b0b-4475` / `2fd698ec-c46b-4939` | PASSOU |
| L01 / F01 | GET direto de leads e faturas com filtros | 404 `ROUTE_NOT_FOUND` em ambos | 225 / 199 | `4a54829a-de63-4732` / `d0e235ac-2013-49f8` | FALHOU |
| E01 | `GET /auditoria-rota-inexistente` | 404 `ROUTE_NOT_FOUND` com ID coincidente | 186 | `1d806578-a437-43fe` | PASSOU |
| E02 | `GET /api/v1/health` com ID inválido | 200 com novo ID, diferente do enviado | 195 | `dd5fd4c9-0195-47c8-b50e-5b39839e2cfe` | PASSOU |
| E03 | `GET /api/v1/health` com `Origin: https://auditoria.example.test` | 200 sem `Access-Control-Allow-Origin` para essa origem | 193 | `db2a957f-287f-40ef` | PASSOU |
| R01 | Nova sonda `GET /api/v1/health` | 200, uptime 126 s | 210 | `eb9a85ed-084b-416d` | PASSOU |
| R02 | Nova sonda `GET /api/v1/health/db`, sem JWT | 503, `{"status":"error","database":"unavailable","latencyMs":95}` | 289 | `8e14ce56-eaef-4678` | FALHOU |
| R03 | Nova sonda `GET /health/db`, sem JWT | 503, `{"status":"error","database":"unavailable","latencyMs":100}` | 322 | `8d72e4d7-5f20-4399` | FALHOU |
| R04 | Novo `GET /api/v1/leads`, sem query | 404 `ROUTE_NOT_FOUND` | 208 | `69c0cbdc-2cb1-477b` | FALHOU |
| R05 | Novo `GET /api/v1/faturas`, sem query | 404 `ROUTE_NOT_FOUND` | 190 | `b329957b-9c2c-4525` | FALHOU |
| R06 | `GET /api/v1/clientes/rota-inexistente/diagnostico` | 401 no prefixo, apesar do sufixo de controlo | 251 | `f9966f6b-ddfe-4867` | PASSOU |
| R07 | `GET /api/v1/integracoes/vendus/rota-inexistente/diagnostico` | 401 no prefixo, apesar do sufixo de controlo | 189 | `14836cd8-368f-4bd5` | PASSOU |

A inspeção dos 32 pedidos medidos não encontrou indicação de JWT, hashes, URL PostgreSQL ou chaves nas respostas recolhidas. A triagem abrange a amostra anónima. As respostas autenticadas e os logs remotos ficam por verificar.

Reprodução segura de três casos, com novos IDs para distinguir esta execução das originais.

```powershell
$base = 'https://ginasio-udl8.onrender.com'
curl.exe -sS -i --connect-timeout 12 --max-time 95 -H 'X-Request-Id: auditoria-reteste-health' "$base/health"
curl.exe -sS -i --connect-timeout 12 --max-time 35 -H 'X-Request-Id: auditoria-reteste-db' "$base/api/v1/health/db"
curl.exe -sS -i --connect-timeout 12 --max-time 30 -H 'X-Request-Id: auditoria-reteste-leads' "$base/api/v1/leads"
```

## 4. Divergências e diagnóstico

| Evidência | Comparação e hipótese | Ficheiros relevantes |
|---|---|---|
| O Render devolve 404 nas rotas diretas de leads e faturas | O OpenAPI documenta ambas as famílias e o código atual monta os dois routers. Os 404 persistem após aquecimento. A configuração do primeiro commit local, `df77005`, ainda não monta esses routers, o que é compatível com os resultados. Verificar SHA, branch e logs de build no Render para atribuir a causa. | [Rotas](../src/routes/index.ts), [leads](../src/routes/lead.routes.ts), [faturas](../src/routes/fatura.routes.ts), [OpenAPI](openapi.yaml) |
| O Render expõe a sonda de BD sem JWT | No código atual o middleware autentica primeiro. O primeiro commit não tinha esse middleware na rota de BD. A observação é compatível com uma revisão anterior ou artefacto desatualizado. | [Rotas de saúde](../src/routes/health.routes.ts), [controller](../src/controllers/health.controller.ts), [pool PostgreSQL](../src/config/database.ts) |
| JSON malformado e corpo acima do limite causam 500 sem ID | O código atual executa o middleware de request ID antes do parser e traduz essas falhas para 400/413. O primeiro commit ainda executava o parser antes do request ID. A sonda preliminar do Render também expôs apenas `X-Request-Id` em `Access-Control-Expose-Headers`, enquanto o código atual acrescenta `Retry-After`. | [Aplicação](../src/app.ts), [middleware de erros](../src/middleware/error.middleware.ts), [request ID](../src/middleware/request-id.middleware.ts) |
| O catálogo contradiz o OpenAPI e o código | As secções 15–18 finais ainda tratam leads e faturas como futuros e PostgreSQL local como indisponível, apesar do catálogo de rotas e do relatório local. A edição das secções deslocou os detalhes de **GET clientes/:id/faturas** e **GET leads**. O diagrama põe o request ID depois do parser e o catálogo omite o limite bcrypt de 72 bytes. Zod 3, bcrypt 5 e Vitest 3 da tabela não correspondem às versões principais de `package.json` (4, 6 e 5). | [Catálogo](API_ENDPOINTS.md), [OpenAPI](openapi.yaml), [Dependências](../package.json), [Validação de autenticação](../src/validators/auth.validators.ts) |
| Pequenas diferenças entre OpenAPI e validação | `Page` não declara o máximo local de 1 000 000. O POST de tentativas não declara o corpo vazio opcional e estrito, nem o erro global 413. O 409 da sincronização mock está no OpenAPI e no controller, mas não consta do catálogo detalhado. | [OpenAPI](openapi.yaml), [Validação de leads](../src/validators/lead.validators.ts), [Controller Vendus](../src/controllers/vendus.controller.ts), [Catálogo](API_ENDPOINTS.md) |
| O snapshot SQL perde um índice da migração 002 | O snapshot contém a coluna `lead.data_ultimo_contacto` e o índice único da 003, mas omite `idx_lead_contacto_pendente`. Uma base criada só com o snapshot perde esse índice de apoio aos lembretes. O [README](../README.md) descreve a 003 no texto, mas a árvore de ficheiros lista apenas 001/002. | [Snapshot](../database/schema.sql), [002](../database/migrations/002_lead_data_ultimo_contacto.sql), [003](../database/migrations/003_lead_email_case_insensitive.sql), [README](../README.md) |

O [plano](../PLANO_CORRECOES_API.md) e o [relatório de correções](../RELATORIO_CORRECOES_API.md) descrevem o estado local e testes em PostgreSQL descartável. Nesta auditoria, `npm run test:unit` passou localmente em 52 testes de 10 ficheiros, incluindo proteção das sondas e respostas 400/413. Esta execução ajuda a localizar a divergência com o Render. O indicador de sucesso acima usa exclusivamente pedidos medidos à URL publicada.

## 5. Compatibilidade do esquema remoto e testes pendentes

| Verificação | Evidência necessária | Estado |
|---|---|---|
| Compatibilidade Render–Neon e TLS efetivo | Sonda autenticada 200 e, se esta falhar, diagnóstico dos logs e configuração autorizada do serviço. As sondas públicas observadas responderam 503 | FALHOU |
| Versões em `public.schema_migrations`, tabelas e constraints da 001, coluna/índice da 002 e unicidade da 003 | Acesso de metadados só de leitura a `public.schema_migrations`, `information_schema` e `pg_catalog` da instância a que o deploy liga, ou evidência do operador. Mesmo uma sonda 200 executaria só `SELECT 1` | BLOQUEADO |
| Login válido, emissão e validação de JWT, sessão e logout com Bearer | Credenciais autorizadas por ambiente para uma conta de teste. JWT válido, claims, expiração e DTO sem hash permanecem por verificar | BLOQUEADO |
| Leitura autenticada, paginação, filtros, rotas aninhadas e validações | JWT de teste e fixtures fictícias. O 401 precede a análise dos filtros e dos IDs | BLOQUEADO |
| CRUD, FK, NIF duplicado, email de lead sem distinção de maiúsculas, transições, três contactos e limites de desconto | Deploy de staging isolado com branch Neon descartável e dados fictícios | BLOQUEADO |
| Vendus mock, idempotência e 501 fiscal intencional | JWT e staging em modo mock com dados fictícios. A rota de emissão deve devolver 501 sem criar documento | BLOQUEADO |
| Rate limit por tentativas repetidas e SMTP | Variantes excluídas do serviço publicado. Executar só em staging com conta descartável e SMTP capturador | NÃO EXECUTADO |

## 6. Recomendações por prioridade

1. **P0 — confirmar e recuperar a ligação à base.** Correlacionar R02/R03 com os logs do serviço, verificar o endpoint/branch, a base, as permissões e o TLS via configuração autorizada, sem divulgar valores. Repetir a sonda com JWT depois de restaurar a conectividade.
2. **P0 — alinhar o artefacto do Render com o código aprovado.** Confirmar SHA/branch e comandos de build/start. Antes de publicar, provar em staging a proteção das duas sondas de BD, a presença dos routers de leads/faturas e a correlação dos erros 400/413. Registar o SHA do deploy para tornar comparações futuras verificáveis.
3. **P1 — comparar o esquema efetivo.** Ler o catálogo e o histórico de migrações da instância correta com permissão só de leitura. Verificar a 001, a 002, a 003 e potenciais grupos de emails duplicados antes de planear qualquer correção. Manter a aplicação de migrações sujeita a autorização.
4. **P1 — completar o end-to-end em staging dedicado.** Usar credenciais por variáveis de ambiente, branch Neon isolada, SMTP capturador e Vendus mock. Cobrir os casos bloqueados, incluindo paginação, integridade referencial, transições, idempotência e o 501 fiscal.
5. **P2 — sincronizar documentação e snapshot.** Corrigir o catálogo, completar o OpenAPI e alinhar o índice de lembretes e a árvore de migrações do README.

## 7. Reteste no Render

Em 3 de dezembro de 2026, entre **22:10:37 e 22:10:51** (Lisboa, UTC+0), repetiram-se as duas séries contra o mesmo endereço, com verificação TLS e sem credenciais de teste. **32 de 32 pedidos passaram (100%)**, face a 20 de 32 (62,5%) na auditoria anterior. A primeira série passou 25/25 e a confirmação 7/7. A versão anunciada continuou a ser `0.1.0`.

| Casos | Verificação | HTTP observado | Tempo (ms, na ordem dos casos) | Estado |
|---|---|---|---|---|
| H01, H03, R01 | Sondas públicas de processo | 200 | 552, 227, 233 | PASSOU |
| H04, H05, R02, R03 | As duas sondas de BD, sem JWT | 401 `UNAUTHENTICATED` | 326, 260, 240, 221 | PASSOU |
| A01 | Login com `{}` | 400 `VALIDATION_ERROR` | 258 | PASSOU |
| A02 | Login com JSON incompleto | 400 `INVALID_JSON` | 231 | PASSOU |
| A03 | Login com corpo JSON superior a 100 KiB | 413 `PAYLOAD_TOO_LARGE` | 519 | PASSOU |
| A04 | Logout sem sessão | 204, corpo vazio | 208 | PASSOU |
| A05, A06 | Sessão sem token e com Bearer fictício | 401 `UNAUTHENTICATED` | 223, 218 | PASSOU |
| U01, U02 | GET das rotas planeadas de utilizadores | 404 `ROUTE_NOT_FOUND` | 234, 203 | PASSOU |
| C01–C04 | GET de clientes, detalhe e listas aninhadas | 401 `UNAUTHENTICATED` | 230, 234, 205, 222 | PASSOU |
| L01, L02, R04 | GET de leads, com filtros, detalhe e sem filtros | 401 `UNAUTHENTICATED` | 234, 213, 242 | PASSOU |
| F01, F02, R05 | GET de faturas, com filtro, detalhe e sem filtro | 401 `UNAUTHENTICATED` | 190, 214, 227 | PASSOU |
| V01, V02 | GET de estado Vendus e documento, sem JWT | 401 `UNAUTHENTICATED` | 204, 210 | PASSOU |
| E01 | Rota inexistente | 404 `ROUTE_NOT_FOUND` | 249 | PASSOU |
| E02 | Sonda pública com ID inválido | 200 com novo ID `20961fa9-7af9-4739-837b-4d422604dc69` | 227 | PASSOU |
| E03 | Sonda pública com origem fictícia | 200 sem `Access-Control-Allow-Origin` | 233 | PASSOU |
| R06, R07 | Caminhos de controlo sob clientes e Vendus | 401 `UNAUTHENTICATED` | 227, 246 | PASSOU |

O ID enviado foi `audit-render-5f3f23d6-<caso>` na primeira série e `audit-render-1624e72c-<caso>` na confirmação, exceto em E02. Os erros devolveram o ID de correlação no cabeçalho e no corpo. Os IDs do Render para A02 e A03 foram `9b0178e8-52c5-4610` e `adfb71db-fb14-4657`. Os IDs de R02 e R03 foram `c5d91eda-70d0-4e67` e `6a5a063f-b5a1-424c`.

As divergências anónimas observadas anteriormente deixaram de se reproduzir. As sondas de BD bloquearam o pedido antes da consulta, pelo que o 503 anterior não pode ser dado como resolvido. Os 401 de leads e faturas confirmam a proteção dos pedidos testados. Login válido, leituras autenticadas e ligação ao Neon continuam bloqueados por falta de credenciais de teste. CRUD, transições e emissão fiscal simulada continuam dependentes de um ambiente isolado e autorizado.

## 8. Auditoria funcional de seguimento

Em **3 de dezembro de 2026, 22:16:25–22:20:45** (Lisboa, UTC+0), foram feitos 55 pedidos HTTPS reais ao Render. **49 passaram e 6 falharam (89,1%)**. Este indicador abrange os pedidos efetivamente executados. No caso de 401, valida a rejeição do pedido sem credenciais, e nos 404 esperados de administração valida a ausência observada. Os fluxos de negócio autenticados estão separados abaixo.

**Falha nova confirmada.** O login da conta fictícia inexistente, com JSON bem formado e dentro dos limites, devolveu `500 INTERNAL_ERROR` em seis pedidos de duas séries. O resultado esperado era `401 CREDENCIAIS_INVALIDAS`. O sexto pedido da segunda série devolveu `429 TOO_MANY_ATTEMPTS` com `Retry-After: 897`. O limite funciona nesta amostra apesar dos cinco 500 anteriores. O 500 persistiu com a aplicação aquecida. O fluxo local consulta `public.utilizador` antes de emitir ou rejeitar credenciais. O ponto exato da exceção, incluindo uma eventual falha de ligação ou esquema no Neon, depende dos logs do Render. Correlacionar Q01 (`b62b026d-1208-493f`) e S01 (`0a2938bc-6b83-476a`).

### Resultado remoto por módulo

| Módulo | Aprovações HTTP | Sucesso |
|---|---:|---:|
| Sondas | 7 / 7 | 100,0% |
| Autenticação | 7 / 13 | 53,8% |
| Administração de utilizadores | 5 / 5 | 100,0% |
| Clientes | 8 / 8 | 100,0% |
| Leads | 8 / 8 | 100,0% |
| Faturas | 5 / 5 | 100,0% |
| Vendus | 5 / 5 | 100,0% |
| HTTP, CORS e erros | 4 / 4 | 100,0% |
| **Total** | **49 / 55** | **89,1%** |

### Matriz dos pedidos desta ronda

Os tempos são em milissegundos. Os IDs enviados começam por `audit-render-37534ecc-` para H/A/U01–U02/C01–C04/L01–L02/F01–F02/V01–V02/E, `audit-render-1f72a56d-` para U03–U05/C05–C07/L03–L07/F03–F04/V03–V04/Q, `audit-render-98fe80a4-` para R, e `audit-render-27f2ebbc-` para S. Todos incluem o código de caso no fim. E02 recebeu `bd9e1f48-6c45-40d1-9f4a-3d7c16244fff` após enviar um ID inválido. Os pedidos de escrita anónimos usaram corpos vazios e, quando aplicável, um ID fora do intervalo de `integer` da BD.

| Caso | Método e URL relativa | Entrada anonimizada | Esperado | Obtido | ms | ID do Render | Estado |
|---|---|---|---|---|---:|---|---|
| H01 | GET `/health` | — | 200 | 200 | 565 | `ae6845de-2011-44a1` | PASSOU |
| H03 | GET `/api/v1/health` | — | 200 | 200 | 265 | `70dc60ce-254a-4bbd` | PASSOU |
| H04 | GET `/api/v1/health/db` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 282 | `942e0b7d-ba86-4c5b` | PASSOU |
| H05 | GET `/health/db` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 280 | `5e5b27d2-ba65-4aec` | PASSOU |
| A01 | POST `/api/v1/auth/login` | `{}` | 400 `VALIDATION_ERROR` | 400 `VALIDATION_ERROR` | 292 | `ec4e8cb4-ddbb-4a6a` | PASSOU |
| A02 | POST `/api/v1/auth/login` | JSON incompleto | 400 `INVALID_JSON` | 400 `INVALID_JSON` | 368 | `2e38e2c2-d734-4d4d` | PASSOU |
| A03 | POST `/api/v1/auth/login` | JSON sintético >100 KiB | 413 `PAYLOAD_TOO_LARGE` | 413 `PAYLOAD_TOO_LARGE` | 613 | `ff509286-8057-498a` | PASSOU |
| A04 | POST `/api/v1/auth/logout` | — | 204 | 204 | 248 | `a2c410b8-63d8-4dee` | PASSOU |
| A05 | GET `/api/v1/auth/me` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 315 | `2dee61ff-837a-41c3` | PASSOU |
| A06 | GET `/api/v1/auth/me` | Bearer fictício | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 275 | `fe22ac05-8be9-4898` | PASSOU |
| U01 | GET `/api/v1/utilizadores` | — | 404 `ROUTE_NOT_FOUND` | 404 `ROUTE_NOT_FOUND` | 205 | `22507f87-00bd-4bb1` | PASSOU |
| U02 | GET `/api/v1/utilizadores/1` | — | 404 `ROUTE_NOT_FOUND` | 404 `ROUTE_NOT_FOUND` | 285 | `39e6522c-e17e-4035` | PASSOU |
| C01 | GET `/api/v1/clientes?page=1&pageSize=1&estado=NAO_PAGO&q=auditoria-ficticia` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 269 | `94ab2598-fcf0-447f` | PASSOU |
| C02 | GET `/api/v1/clientes/1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 278 | `76874904-6215-4e4e` | PASSOU |
| C03 | GET `/api/v1/clientes/1/leads?page=1&pageSize=1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 290 | `27331f61-c5c5-4b13` | PASSOU |
| C04 | GET `/api/v1/clientes/1/faturas?page=1&pageSize=1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 378 | `09c45de6-3333-49ff` | PASSOU |
| L01 | GET `/api/v1/leads?page=1&pageSize=1&estado=NOVO&indicadoPorId=1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 395 | `eb150cf1-66ec-46be` | PASSOU |
| L02 | GET `/api/v1/leads/1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 186 | `c892f92b-3135-405b` | PASSOU |
| F01 | GET `/api/v1/faturas?page=1&pageSize=1&clienteId=1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 198 | `e6293557-22ac-4c81` | PASSOU |
| F02 | GET `/api/v1/faturas/1` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 183 | `21ee0292-d2c9-4a21` | PASSOU |
| V01 | GET `/api/v1/integracoes/vendus/estado` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 181 | `5081bb24-0de6-4211` | PASSOU |
| V02 | GET `/api/v1/integracoes/vendus/faturas/123/estado` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 193 | `cb298db3-2912-4a4c` | PASSOU |
| E01 | GET `/auditoria-rota-inexistente` | — | 404 `ROUTE_NOT_FOUND` | 404 `ROUTE_NOT_FOUND` | 181 | `1ca19231-d4e4-4085` | PASSOU |
| E02 | GET `/api/v1/health` | ID inválido | 200 | 200 | 181 | `bb71416c-a55b-4611` | PASSOU |
| E03 | GET `/api/v1/health` | Origem fictícia | 200 | 200 | 188 | `c2ccf4d0-251d-4a94` | PASSOU |
| U03 | POST `/api/v1/utilizadores` | `{}` | 404 `ROUTE_NOT_FOUND` | 404 `ROUTE_NOT_FOUND` | 394 | `17645ee4-8a91-4237` | PASSOU |
| U04 | PATCH `/api/v1/utilizadores/2147483648` | `{}` | 404 `ROUTE_NOT_FOUND` | 404 `ROUTE_NOT_FOUND` | 425 | `a1fe32ec-8939-4843` | PASSOU |
| U05 | DELETE `/api/v1/utilizadores/2147483648` | — | 404 `ROUTE_NOT_FOUND` | 404 `ROUTE_NOT_FOUND` | 212 | `257bdd81-99a6-49d4` | PASSOU |
| C05 | POST `/api/v1/clientes` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 203 | `4557f68d-12c7-43d2` | PASSOU |
| C06 | PATCH `/api/v1/clientes/2147483648` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 227 | `c3b395ce-8541-4c71` | PASSOU |
| C07 | DELETE `/api/v1/clientes/2147483648` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 203 | `ca66fa08-d200-430f` | PASSOU |
| L03 | POST `/api/v1/leads` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 236 | `fe99e4ce-af18-49f7` | PASSOU |
| L04 | PATCH `/api/v1/leads/2147483648` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 262 | `8a703a54-7782-472e` | PASSOU |
| L05 | DELETE `/api/v1/leads/2147483648` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 167 | `50fbb1bb-fb16-4774` | PASSOU |
| L06 | PATCH `/api/v1/leads/2147483648/estado` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 203 | `d7e44876-c8b5-4ba4` | PASSOU |
| L07 | POST `/api/v1/leads/2147483648/tentativas-contacto` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 199 | `7fe715af-28e3-4762` | PASSOU |
| F03 | POST `/api/v1/faturas` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 201 | `30abe454-ae18-4ae4` | PASSOU |
| F04 | PATCH `/api/v1/faturas/2147483648` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 201 | `811f36c1-df6a-4873` | PASSOU |
| V03 | POST `/api/v1/integracoes/vendus/clientes/2147483648/sincronizar` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 212 | `412eb8c3-ab37-4234` | PASSOU |
| V04 | POST `/api/v1/integracoes/vendus/faturas` | `{}` | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 197 | `33d12981-3437-4c92` | PASSOU |
| Q01 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 401 `CREDENCIAIS_INVALIDAS` | 500 `INTERNAL_ERROR` | 470 | `b62b026d-1208-493f` | FALHOU |
| R01 | GET `/api/v1/health` | — | 200 | 200 | 206 | `7ae52c52-3b7f-461f` | PASSOU |
| R02 | GET `/api/v1/health/db` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 197 | `3f76d9ca-2af9-48e6` | PASSOU |
| R03 | GET `/health/db` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 196 | `0675b4a6-38e7-48d6` | PASSOU |
| R04 | GET `/api/v1/leads` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 192 | `5c519ec3-5b6b-4a71` | PASSOU |
| R05 | GET `/api/v1/faturas` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 193 | `c4a55e66-0878-4713` | PASSOU |
| R06 | GET `/api/v1/clientes/rota-inexistente/diagnostico` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 181 | `6cb31d2e-6a1b-43f6` | PASSOU |
| R07 | GET `/api/v1/integracoes/vendus/rota-inexistente/diagnostico` | — | 401 `UNAUTHENTICATED` | 401 `UNAUTHENTICATED` | 192 | `2fc943d7-d7a4-4714` | PASSOU |
| S01 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 401 `CREDENCIAIS_INVALIDAS` | 500 `INTERNAL_ERROR` | 718 | `0a2938bc-6b83-476a` | FALHOU |
| S02 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 401 `CREDENCIAIS_INVALIDAS` | 500 `INTERNAL_ERROR` | 1111 | `79a41ffe-7f90-4892` | FALHOU |
| S03 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 401 `CREDENCIAIS_INVALIDAS` | 500 `INTERNAL_ERROR` | 665 | `8a6fcdc3-1ba0-41e4` | FALHOU |
| S04 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 401 `CREDENCIAIS_INVALIDAS` | 500 `INTERNAL_ERROR` | 480 | `60f366b2-6352-463d` | FALHOU |
| S05 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 401 `CREDENCIAIS_INVALIDAS` | 500 `INTERNAL_ERROR` | 678 | `a65a210c-8211-4b79` | FALHOU |
| S06 | POST `/api/v1/auth/login` | Utilizador fictício e palavra-passe sintética | 429 `TOO_MANY_ATTEMPTS` | 429 `TOO_MANY_ATTEMPTS` · Retry-After 897s | 244 | `aecc1c19-ce12-4a21` | PASSOU |
| S07 | OPTIONS `/api/v1/clientes` | Preflight para origem fictícia | 204/401 sem ACAO | 204 | 219 | `0469defe-0014-45ef` | PASSOU |

As rotas planeadas de gestão de utilizadores devolveram `404 ROUTE_NOT_FOUND` nos cinco pedidos. O módulo fica **NÃO IMPLEMENTADO**. Os 5/5 medem exclusivamente as sondas de ausência. Os pedidos anónimos com métodos de escrita foram rejeitados. Não houve emissão fiscal, envio real de email ou escrita de dados de negócio observada.

### Casos funcionais e persistência que aguardam o bootstrap

| Âmbito | Casos que ainda precisam de execução autenticada | Estado |
|---|---|---|
| Autenticação e base via HTTP | Login válido com utilizador de teste criado no Neon, emissão de JWT, `/auth/me`, logout com JWT, sondas autenticadas e expiração com JWT genuíno | BLOQUEADO |
| Clientes | Listagem, consulta, criação, edição, eliminação de fixture, pesquisa literal, paginação, ordenação, filtros, NIF duplicado, estado local e bloqueio de eliminação com dependências | BLOQUEADO |
| Leads | Listagem, detalhe, criação, edição, eliminação de fixture, rotas aninhadas, email normalizado e duplicado, transições e limite de três tentativas | BLOQUEADO |
| Faturas locais | Listagem, detalhe, criação, edição de desconto, extremos 0/100, rejeição de valores inválidos, documento externo duplicado e integridade referencial | BLOQUEADO |
| Vendus e SMTP | Mock, sincronização idempotente, consulta e 501 fiscal com JWT. Automação SMTP publicada requer capturador de teste configurado no Render | BLOQUEADO |
| Confirmação SQL | Ligação direta ao Neon, inventário `schema_migrations`, constraints e índices, contagens antes/depois por SQL, consulta direta das fixtures | NÃO EXECUTADO |

Por indicação do utilizador, os testes do ambiente publicado usam exclusivamente HTTP. A ligação `DATABASE_URL` configurada no Render fica no serviço. O `.env` local só tem uma ligação de loopback. A presença de quatro tabelas vazias foi indicada pelo utilizador, sem verificação direta nesta auditoria. O primeiro utilizador fictício aguarda inserção pelo utilizador através do SQL Editor do Neon. O bootstrap usa bcrypt `$2b$` com custo 12. A palavra-passe aleatória fica cifrada temporariamente pelo Windows fora do repositório. O SQL contém apenas nome e hash. Nenhuma fixture foi ainda preservada no Neon pela auditoria.

O login do utilizador de bootstrap e a confirmação do seu ID em `/auth/me` permitirão ligar a API à base em que esse utilizador foi criado. A leitura HTTP de registos criados e atualizados testa a persistência através da API. A presença das migrações 001–003 e das constraints específicas continua a exigir confirmação por catálogo SQL ou evidência do operador. A sonda autenticada executa apenas `SELECT 1`.

### Validação local separada

| Verificação | Resultado local |
|---|---|
| `npm run typecheck` e `npm run build` | PASSOU |
| `npm test` inicial | 52 passaram, 8 ignorados sem opt-in PostgreSQL |
| `npm test` com PostgreSQL 18 local e descartável | 60 passaram em 11 ficheiros |
| `npm audit --audit-level=high` | Zero vulnerabilidades |
| Transporte SMTP com capturador em loopback e base descartável | Arranque do agendador, primeira entrega, espera de 72 h, falha 550 sem alterar o contador, limite de 3 e transição para `PENDENTE` passaram. Três mensagens foram capturadas localmente para `example.test` |
| JWT e CORS suplementares | Localmente, JWT válido deu 200. JWT expirado, audiência errada e HS384 deram 401. O preflight só anunciou a origem permitida |

A comparação com o código mantém as divergências documentais da secção 4. A novidade da ronda publicada é a falha no login depois de ultrapassar a validação do corpo, com validação negativa e correlação HTTP operacionais. A causa concreta continua em aberto.

## 9. Revisão com CRUD de utilizadores, RBAC e bootstrap

A revisão local regista 35 operações. Acrescenta criação, listagem, consulta, atualização e eliminação de utilizadores, além de `POST /api/v1/auth/bootstrap-admin`. A simulação Vendus com opt-in grava uma fatura fictícia. A emissão fiscal permanece desativada.

**Validação local, separada do Render.** Passaram 62 testes em PostgreSQL 18 descartável, em 11 ficheiros. Foram validados o bootstrap concorrente, a proteção do último ADMIN, o RBAC, a revogação de sessões, os fluxos HTTP autenticados, as migrações 004/005 e a simulação Vendus. O OpenAPI validou 35 operações. Também passaram typecheck, build e auditoria npm, com zero vulnerabilidades reportadas.

| Verificação no Render da nova revisão | Estado neste ponto |
|---|---|
| Publicação e confirmação do SHA em `/health` | Aguarda configuração do serviço existente |
| Migrations e leitura da base através das duas sondas com JWT | Aguarda deploy e bootstrap |
| CRUD de utilizadores, RBAC, restantes operações e persistência de fixtures via HTTP | Aguarda deploy e bootstrap |
| Emissão fiscal live e envio SMTP real | Fora do âmbito |

As rondas anteriores mediram a versão publicada antes desta revisão. O resultado local não é contabilizado nos pedidos remotos.

### Evidência após publicação de d5a5c22

A revisão `d5a5c22816257af24ad84b837c9c4c2290198690` foi publicada em `origin/main` e confirmada pelo campo `revision` em `GET /health` no Render. Às 22:45 (Lisboa) foram executados **41 pedidos públicos comparáveis**, com **40 aprovações (97,6%)**. A avaliação incide sobre as sondas, os erros e a rejeição sem sessão. Os cinco métodos de utilizadores passaram de 404 para 401 sem JWT, como esperado pela nova proteção.

A rota de bootstrap devolveu `409 BOOTSTRAP_DESATIVADO` ao ser consultada sem segredo, com ID de pedido `fe763c93-45af-4921-810b-f74d73fcadfb`. A configuração remota ainda não disponibilizava o segredo temporário. Um pedido de login bem formado com um utilizador sintético inexistente devolveu **503 `DATABASE_UNAVAILABLE`** em 1000 ms, no lugar de 401. O novo código identifica indisponibilidade da ligação PostgreSQL. A causa de infraestrutura requer confirmação no painel do serviço pelo ID do Render `fb73928c-a211-4a60`. O pedido não prova que o endpoint ou a branch Neon configurada estejam corretos.

| Caso | Pedido | Esperado | Recebido | ms | ID do Render | Estado |
|---|---|---|---|---:|---|---|
| H01 | GET `/health` | 200 | 200 | 224 | `83ac37fb-47ad-4503` | PASSOU |
| H03 | GET `/api/v1/health` | 200 | 200 | 198 | `aa80b0bf-b498-4f68` | PASSOU |
| H04 | GET `/api/v1/health/db` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 279 | `6e1ffcab-cd81-4112` | PASSOU |
| H05 | GET `/health/db` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 271 | `a9c14ab8-7ef8-4bce` | PASSOU |
| A01 | POST `/api/v1/auth/login` | 400 VALIDATION_ERROR | 400 VALIDATION_ERROR | 208 | `4cb42d43-6655-424a` | PASSOU |
| A02 | POST `/api/v1/auth/login` | 400 INVALID_JSON | 400 INVALID_JSON | 208 | `04f3d56a-942e-4e7d` | PASSOU |
| A03 | POST `/api/v1/auth/login` | 413 PAYLOAD_TOO_LARGE | 413 PAYLOAD_TOO_LARGE | 397 | `f39febca-b703-4d43` | PASSOU |
| A04 | POST `/api/v1/auth/logout` | 204 | 204 | 211 | `d9b91554-c97f-482f` | PASSOU |
| A05 | GET `/api/v1/auth/me` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 207 | `d41c867f-18a7-4463` | PASSOU |
| A06 | GET `/api/v1/auth/me` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 212 | `685b1467-89e6-43b7` | PASSOU |
| U01 | GET `/api/v1/utilizadores` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 514 | `653e604f-ad51-481e` | PASSOU |
| U02 | GET `/api/v1/utilizadores/1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 215 | `83340ceb-64c3-4f43` | PASSOU |
| C01 | GET `/api/v1/clientes?page=1&pageSize=1&estado=NAO_PAGO&q=auditoria-ficticia` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 235 | `0045bcd0-6ce0-4920` | PASSOU |
| C02 | GET `/api/v1/clientes/1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 192 | `ae557a01-6fff-4cee` | PASSOU |
| C03 | GET `/api/v1/clientes/1/leads?page=1&pageSize=1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 223 | `056cf0e9-6239-4d38` | PASSOU |
| C04 | GET `/api/v1/clientes/1/faturas?page=1&pageSize=1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 220 | `6c99c6e5-7ead-4723` | PASSOU |
| L01 | GET `/api/v1/leads?page=1&pageSize=1&estado=NOVO&indicadoPorId=1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 172 | `91defe9a-406b-4518` | PASSOU |
| L02 | GET `/api/v1/leads/1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 175 | `e7dffd86-7f1a-4acf` | PASSOU |
| F01 | GET `/api/v1/faturas?page=1&pageSize=1&clienteId=1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 205 | `7ccc51c7-a983-4a82` | PASSOU |
| F02 | GET `/api/v1/faturas/1` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 181 | `13563502-2cbf-4d21` | PASSOU |
| V01 | GET `/api/v1/integracoes/vendus/estado` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 247 | `e64bfb44-e6b5-4a60` | PASSOU |
| V02 | GET `/api/v1/integracoes/vendus/faturas/123/estado` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 280 | `9c743123-61f8-4656` | PASSOU |
| E01 | GET `/auditoria-rota-inexistente` | 404 ROUTE_NOT_FOUND | 404 ROUTE_NOT_FOUND | 262 | `026801c2-733f-414b` | PASSOU |
| E02 | GET `/api/v1/health` | 200 | 200 | 188 | `322e88df-f1a2-4359` | PASSOU |
| E03 | GET `/api/v1/health` | 200 | 200 | 182 | `35ab6999-103f-4338` | PASSOU |
| U03 | POST `/api/v1/utilizadores` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 187 | `963c7140-5ffc-4b65` | PASSOU |
| U04 | PATCH `/api/v1/utilizadores/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 211 | `a5f5b833-d11c-44ff` | PASSOU |
| U05 | DELETE `/api/v1/utilizadores/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 173 | `8738d3b9-4fa7-446f` | PASSOU |
| C05 | POST `/api/v1/clientes` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 197 | `0eac2dce-a3f0-43b9` | PASSOU |
| C06 | PATCH `/api/v1/clientes/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 222 | `50c2cace-393a-43f3` | PASSOU |
| C07 | DELETE `/api/v1/clientes/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 189 | `d683f444-8f99-4e15` | PASSOU |
| L03 | POST `/api/v1/leads` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 225 | `06b4eb79-461d-4cba` | PASSOU |
| L04 | PATCH `/api/v1/leads/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 224 | `b8285990-3dd3-419f` | PASSOU |
| L05 | DELETE `/api/v1/leads/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 371 | `9a5e4168-1126-4169` | PASSOU |
| L06 | PATCH `/api/v1/leads/2147483648/estado` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 211 | `42f216d0-346c-4e25` | PASSOU |
| L07 | POST `/api/v1/leads/2147483648/tentativas-contacto` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 209 | `53f791d7-7852-48ce` | PASSOU |
| F03 | POST `/api/v1/faturas` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 214 | `a64285bd-1246-4780` | PASSOU |
| F04 | PATCH `/api/v1/faturas/2147483648` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 205 | `7475d46d-867b-4c0f` | PASSOU |
| V03 | POST `/api/v1/integracoes/vendus/clientes/2147483648/sincronizar` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 209 | `8cc43e00-6415-44b3` | PASSOU |
| V04 | POST `/api/v1/integracoes/vendus/faturas` | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | 199 | `639c974e-6f0b-483a` | PASSOU |
| Q01 | POST `/api/v1/auth/login` | 401 CREDENCIAIS_INVALIDAS | 503 DATABASE_UNAVAILABLE | 1000 | `fb73928c-a211-4a60` | FALHOU |

**BLOQUEADO.** A configuração do segredo no Render e a recuperação da ligação PostgreSQL são condições para inicializar o administrador, emitir JWT, retestar todas as operações de negócio e comprovar a persistência através da API. Nenhuma fixture remota foi criada nesta fase. Os resultados da integração local não substituem esta validação.

## 10. Nova tentativa de validação end-to-end no Render

Em **3 de dezembro de 2026, 23:08–23:09 (Lisboa)**, as 35 operações do OpenAPI receberam pelo menos um pedido HTTPS real. `GET /health` confirmou a revisão `ec9d72b02290ef99e2a2e50b387a5d11de5f2b43` no Render. Foram executados **47 pedidos**, dos quais **42 satisfizeram a expectativa da sonda (89,4%)**. Este indicador inclui verificações de proteção e um teste de rota desconhecida. No critério funcional, **2/35 operações foram aprovadas (5,7%), 2 falharam e 31 ficaram bloqueadas**. Um 401 anónimo só confirma a proteção do pedido.

### Bloqueios observados

- **Bootstrap.** `POST /api/v1/auth/bootstrap-admin` com o segredo temporário e a credencial de teste, ambos omitidos, devolveu **409 `BOOTSTRAP_DESATIVADO`** em 204 ms. O `X-Request-Id` foi `audit-eb817adb-2` e o ID do Render `5bb73997-4aba-46a4`. No código desta revisão esse resultado corresponde à ausência de um valor ativo de `ADMIN_BOOTSTRAP_SECRET`, antes de validar o segredo ou aceder à base.
- **Ligação PostgreSQL.** O login de diagnóstico com JSON válido e as duas tentativas com as credenciais de teste devolveram **503 `DATABASE_UNAVAILABLE`**. O caso de diagnóstico tem ID Render `4f02c3c6-ec34-4ecf`; as tentativas das contas de teste têm IDs `e9f5d51c-dfc4-4238` e `598c0d40-8376-467c`. O middleware classificou a falha como indisponibilidade da base. A causa concreta depende do código técnico nos logs do Render. A ligação à branch Neon esperada continua por confirmar.
- **Persistência e integrações.** Não foi emitido JWT e nenhuma operação de negócio foi executada com autenticação. Não foram criadas fixtures nas quatro tabelas nem enviados emails ou documentos fiscais. Não se executaram testes locais ou SQL direto para compor estes resultados.

### Matriz desta ronda

A coluna de percentagem usa apenas os pedidos realizados por operação. As sondas anónimas em rotas protegidas podem ter 100% enquanto a operação continua **BLOQUEADA**. Os tempos estão em ms. Os pedidos de escrita sem JWT usaram `{}` e um identificador fora do intervalo de `integer` quando aplicável. O login foi testado com `{}`, JSON incompleto, corpo sintético superior a 100 KiB e dados de teste corretamente formatados. As palavras-passe e o segredo foram omitidos. A sonda pública sem medição de latência e a tentativa de bootstrap anónimo usam «—» na coluna de latência; ambas foram pedidos reais.

| Método | Endpoint | HTTP observado | ms | Sondas corretas | Estado funcional | IDs do Render |
|---|---|---|---|---|---|---|
| GET | `/health` | 200 | 217, 171, — | 3/3 (100%) | PASSOU · Sonda pública e SHA da revisão confirmados | `a17fe863-ead5-44ba`, `040471fa-56fb-4bba` |
| GET | `/api/v1/health` | 200 | 183, 191, 187 | 3/3 (100%) | PASSOU · Sonda pública e regeneração de um ID inválido | `930c6cb5-9411-4eff`, `5416279a-59fa-4042`, `848e860e-1b98-4efc` |
| GET | `/api/v1/health/db` | 401 `UNAUTHENTICATED` | 181 | 1/1 (100%) | BLOQUEADO · A consulta ao PostgreSQL exige JWT | `1917e986-f067-4fcc` |
| GET | `/health/db` | 401 `UNAUTHENTICATED` | 265 | 1/1 (100%) | BLOQUEADO · A consulta ao PostgreSQL exige JWT | `13103cc8-ce57-4502` |
| POST | `/api/v1/auth/login` | 400 `VALIDATION_ERROR` / 400 `INVALID_JSON` / 413 `PAYLOAD_TOO_LARGE` / 503 `DATABASE_UNAVAILABLE` | 184, 194, 429, 437, 413, 297 | 3/6 (50%) | FALHOU · Os corpos inválidos passaram. As três tentativas que chegaram à autenticação falharam | `c6fe7d62-e43b-45bd`, `a160773d-99c9-40a4`, `da944545-466f-4090`, `4f02c3c6-ec34-4ecf`, `e9f5d51c-dfc4-4238`, `598c0d40-8376-467c` |
| POST | `/api/v1/auth/logout` | 204 | 220 | 1/1 (100%) | BLOQUEADO · O 204 anónimo passou. Revogação com sessão por verificar | `15581e1b-d958-460d` |
| GET | `/api/v1/auth/me` | 401 `UNAUTHENTICATED` | 298, 209 | 2/2 (100%) | BLOQUEADO · Ausência e token inválido rejeitados. Sessão válida por verificar | `e290fb71-d543-4db3`, `21b1627a-d6f0-45a5` |
| GET | `/api/v1/clientes` | 401 `UNAUTHENTICATED` | 238 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `735496e5-d01d-4c87` |
| POST | `/api/v1/clientes` | 401 `UNAUTHENTICATED` | 187 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `d6e0a252-0f39-4e73` |
| GET | `/api/v1/clientes/{id}` | 401 `UNAUTHENTICATED` | 213 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `61ad3dd5-1d90-45af` |
| PATCH | `/api/v1/clientes/{id}` | 401 `UNAUTHENTICATED` | 231 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `ee203052-f864-481c` |
| DELETE | `/api/v1/clientes/{id}` | 401 `UNAUTHENTICATED` | 189 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `0703a9d8-751a-4ec8` |
| GET | `/api/v1/clientes/{id}/leads` | 401 `UNAUTHENTICATED` | 208 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `68aa5e61-c9a0-4d36` |
| GET | `/api/v1/clientes/{id}/faturas` | 401 `UNAUTHENTICATED` | 191 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `fd094ebc-ca62-4bd1` |
| GET | `/api/v1/leads` | 401 `UNAUTHENTICATED` | 189 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `abb14554-fa11-45ab` |
| POST | `/api/v1/leads` | 401 `UNAUTHENTICATED` | 227 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `3f507644-4fd5-43dd` |
| GET | `/api/v1/leads/{id}` | 401 `UNAUTHENTICATED` | 187 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `c93e2782-e710-449f` |
| PATCH | `/api/v1/leads/{id}` | 401 `UNAUTHENTICATED` | 208 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `a69c2ecf-d00a-489b` |
| DELETE | `/api/v1/leads/{id}` | 401 `UNAUTHENTICATED` | 197 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `6705e772-9fa7-4b58` |
| POST | `/api/v1/leads/{id}/tentativas-contacto` | 401 `UNAUTHENTICATED` | 203 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `04a4121b-dbb6-4681` |
| PATCH | `/api/v1/leads/{id}/estado` | 401 `UNAUTHENTICATED` | 230 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `d77fb7d0-e077-4101` |
| GET | `/api/v1/faturas` | 401 `UNAUTHENTICATED` | 212 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `96f97dd7-deea-4454` |
| POST | `/api/v1/faturas` | 401 `UNAUTHENTICATED` | 212 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `d02dc90e-b131-46eb` |
| GET | `/api/v1/faturas/{id}` | 401 `UNAUTHENTICATED` | 168 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `4f77e516-0986-45e1` |
| PATCH | `/api/v1/faturas/{id}` | 401 `UNAUTHENTICATED` | 224 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `66e77277-d7e8-4fd2` |
| GET | `/api/v1/integracoes/vendus/estado` | 401 `UNAUTHENTICATED` | 184 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `3fa6b840-bd66-42b3` |
| POST | `/api/v1/integracoes/vendus/clientes/{id}/sincronizar` | 401 `UNAUTHENTICATED` | 187 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `2bc6243a-eed9-45cf` |
| POST | `/api/v1/integracoes/vendus/faturas` | 401 `UNAUTHENTICATED` | 196 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `378166a4-4285-4681` |
| GET | `/api/v1/integracoes/vendus/faturas/{id}/estado` | 401 `UNAUTHENTICATED` | 196 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `5c401091-8dbd-4da6` |
| POST | `/api/v1/auth/bootstrap-admin` | 409 `BOOTSTRAP_DESATIVADO` | 204, — | 0/2 (0%) | FALHOU · O segredo foi enviado no cabeçalho, omitido da evidência. A rota reportou estar desativada | `5bb73997-4aba-46a4` |
| GET | `/api/v1/utilizadores` | 401 `UNAUTHENTICATED` | 206 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `09e5888a-2283-435e` |
| POST | `/api/v1/utilizadores` | 401 `UNAUTHENTICATED` | 228 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `756de225-3b73-4d90` |
| GET | `/api/v1/utilizadores/{id}` | 401 `UNAUTHENTICATED` | 187 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `1909c675-07af-40fe` |
| PATCH | `/api/v1/utilizadores/{id}` | 401 `UNAUTHENTICATED` | 302 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `24d20cd8-534c-45cb` |
| DELETE | `/api/v1/utilizadores/{id}` | 401 `UNAUTHENTICATED` | 195 | 1/1 (100%) | BLOQUEADO · Só foi observada a rejeição sem JWT | `1a3437fc-0d71-405d` |

Para desbloquear, confirmar que a **revisão ativa** do serviço recebeu `ADMIN_BOOTSTRAP_SECRET` não vazio, além da ligação Neon correta; inspecionar o código técnico do 503 nos logs do Render e corrigir a configuração antes de repetir o bootstrap. Depois de criado o primeiro administrador, remover o segredo do serviço. As 31 operações bloqueadas têm de ser retestadas com sessões válidas e fixtures fictícias.

Na verificação de estado às **23:12:04**, fora da matriz de 47 pedidos, `/health` confirmou a mesma revisão com 770 segundos de uptime. O bootstrap continuou a devolver `409 BOOTSTRAP_DESATIVADO`, com `X-Request-Id` `7e671db2-25f4-47f7-a7cf-1d820d6ad687`.

## 11. Reteste após indicação de configuração do Render

Em **3 de dezembro de 2026, 23:14–23:15 (Lisboa)**, a API confirmou a revisão `ec9d72b02290ef99e2a2e50b387a5d11de5f2b43` e recebeu pedidos para as **35 operações**. Dos **47 pedidos**, **42 tiveram a resposta esperada da sonda (89,4%)**. O resultado funcional ficou em **2 operações aprovadas, 2 falhadas e 31 bloqueadas**. Nenhum 401 foi usado como aprovação funcional.

- Com o cabeçalho de bootstrap e credenciais de teste, a API respondeu **409 `BOOTSTRAP_DESATIVADO`** em 205 ms. `X-Request-Id` `audit-32a741ce-2`, ID Render `5dfca3f8-8f85-4900`. A sonda sem segredo devolveu o mesmo código, com `X-Request-Id` `666a51b1-f669-4d50-869e-fb895c074338`. Nesta revisão, o código significa que o processo ativo não tem um valor de bootstrap configurado. A primeira sonda reportou 943 segundos de uptime.
- Tanto o login de diagnóstico como a tentativa com cada uma das duas credenciais guardadas devolveram **503 `DATABASE_UNAVAILABLE`**. O caso de diagnóstico tem ID Render `d650c56a-f6b7-4ec7`. Os logins de teste tiveram `X-Request-Id` `audit-69ea2968-1` e `audit-35696a87-1`. Não foi possível confirmar a causa sem o campo `codigo` do log do serviço. As sondas de BD devolveram 401 sem JWT, antes da consulta ao PostgreSQL.
- Nenhum JWT ou registo de teste foi criado. A ligação Render–Neon, a persistência, o RBAC autenticado, o CRUD e o mock Vendus continuam por verificar. Não houve testes locais, SQL direto, emissão fiscal ou envio de email nesta ronda.

| Método | Endpoint | HTTP | ms | Sondas corretas | Estado funcional | IDs do Render |
|---|---|---|---|---|---|---|
| GET | `/health` | 200 | 193, 199, — | 3/3 (100%) | PASSOU | `d0d344bb-ea73-4534`, `26b488a4-da65-4f18` |
| GET | `/api/v1/health` | 200 | 182, 181, 194 | 3/3 (100%) | PASSOU | `c030dac8-a057-4c40`, `0c0db103-1117-42d8`, `7a2f1c18-655d-4f29` |
| GET | `/api/v1/health/db` | 401 | 214 | 1/1 (100%) | BLOQUEADO | `5b5964f5-4fda-49ad` |
| GET | `/health/db` | 401 | 194 | 1/1 (100%) | BLOQUEADO | `b196081b-e3be-459d` |
| POST | `/api/v1/auth/login` | 400 / 413 / 503 | 211, 222, 378, 308, 289, 281 | 3/6 (50%) | FALHOU | `ebf445ac-7760-4bf3`, `7857df0b-a3c6-4e6c`, `afcb8679-c587-4813`, `d650c56a-f6b7-4ec7`, `9486be9f-1307-4629`, `68422680-df55-4cec` |
| POST | `/api/v1/auth/logout` | 204 | 213 | 1/1 (100%) | BLOQUEADO | `84fbffea-bae4-4ab2` |
| GET | `/api/v1/auth/me` | 401 | 176, 177 | 2/2 (100%) | BLOQUEADO | `80421fe1-4622-4d66`, `551b582d-fd86-4a3e` |
| GET | `/api/v1/clientes` | 401 | 181 | 1/1 (100%) | BLOQUEADO | `f908c264-e7ed-43e8` |
| POST | `/api/v1/clientes` | 401 | 198 | 1/1 (100%) | BLOQUEADO | `cd79152e-8dcc-400b` |
| GET | `/api/v1/clientes/{id}` | 401 | 171 | 1/1 (100%) | BLOQUEADO | `853ea435-4706-4c11` |
| PATCH | `/api/v1/clientes/{id}` | 401 | 196 | 1/1 (100%) | BLOQUEADO | `e0010474-ec19-49b8` |
| DELETE | `/api/v1/clientes/{id}` | 401 | 217 | 1/1 (100%) | BLOQUEADO | `ee58fbe1-e4f1-4be7` |
| GET | `/api/v1/clientes/{id}/leads` | 401 | 197 | 1/1 (100%) | BLOQUEADO | `74d318f0-b9cc-4e48` |
| GET | `/api/v1/clientes/{id}/faturas` | 401 | 179 | 1/1 (100%) | BLOQUEADO | `732a2e04-4502-45d8` |
| GET | `/api/v1/leads` | 401 | 195 | 1/1 (100%) | BLOQUEADO | `c1356487-a058-4ecd` |
| POST | `/api/v1/leads` | 401 | 262 | 1/1 (100%) | BLOQUEADO | `32712a45-f46d-4d64` |
| GET | `/api/v1/leads/{id}` | 401 | 178 | 1/1 (100%) | BLOQUEADO | `4626bee0-c8cc-4353` |
| PATCH | `/api/v1/leads/{id}` | 401 | 215 | 1/1 (100%) | BLOQUEADO | `52f6d01c-bd24-47f8` |
| DELETE | `/api/v1/leads/{id}` | 401 | 204 | 1/1 (100%) | BLOQUEADO | `3ede5a8d-bcef-4002` |
| POST | `/api/v1/leads/{id}/tentativas-contacto` | 401 | 208 | 1/1 (100%) | BLOQUEADO | `0ec62ec1-2327-4417` |
| PATCH | `/api/v1/leads/{id}/estado` | 401 | 206 | 1/1 (100%) | BLOQUEADO | `4547dd45-05c7-470e` |
| GET | `/api/v1/faturas` | 401 | 200 | 1/1 (100%) | BLOQUEADO | `db79816f-3a94-49ef` |
| POST | `/api/v1/faturas` | 401 | 201 | 1/1 (100%) | BLOQUEADO | `bf83c01b-23c4-490b` |
| GET | `/api/v1/faturas/{id}` | 401 | 193 | 1/1 (100%) | BLOQUEADO | `55f1736d-6063-41cc` |
| PATCH | `/api/v1/faturas/{id}` | 401 | 208 | 1/1 (100%) | BLOQUEADO | `a1168ad3-e62d-4d88` |
| GET | `/api/v1/integracoes/vendus/estado` | 401 | 215 | 1/1 (100%) | BLOQUEADO | `f0233ad4-1616-4319` |
| POST | `/api/v1/integracoes/vendus/clientes/{id}/sincronizar` | 401 | 202 | 1/1 (100%) | BLOQUEADO | `c6d58c1d-d331-467a` |
| POST | `/api/v1/integracoes/vendus/faturas` | 401 | 201 | 1/1 (100%) | BLOQUEADO | `6d96b217-0054-4572` |
| GET | `/api/v1/integracoes/vendus/faturas/{id}/estado` | 401 | 392 | 1/1 (100%) | BLOQUEADO | `6433f5a0-f755-4e1a` |
| POST | `/api/v1/auth/bootstrap-admin` | 409 | 205, — | 0/2 (0%) | FALHOU | `5dfca3f8-8f85-4900` |
| GET | `/api/v1/utilizadores` | 401 | 216 | 1/1 (100%) | BLOQUEADO | `5c2af175-8181-460a` |
| POST | `/api/v1/utilizadores` | 401 | 249 | 1/1 (100%) | BLOQUEADO | `60e7e379-8c4b-4480` |
| GET | `/api/v1/utilizadores/{id}` | 401 | 197 | 1/1 (100%) | BLOQUEADO | `20d08fbf-aca8-4b5a` |
| PATCH | `/api/v1/utilizadores/{id}` | 401 | 326 | 1/1 (100%) | BLOQUEADO | `0ad47bc3-e46d-4c23` |
| DELETE | `/api/v1/utilizadores/{id}` | 401 | 208 | 1/1 (100%) | BLOQUEADO | `579a0f0f-c8bb-466e` |

A percentagem por endpoint mede apenas as sondas executadas, incluindo proteção anónima. «—» indica pedido real sem cronometragem. A sonda de rota desconhecida E01 entra apenas no total global. Os casos com corpo foram login inválido ou de diagnóstico, bootstrap com palavras-passe omitidas, e pedidos de escrita sem JWT com corpo vazio ou identificadores fora do intervalo. Os resultados da secção anterior são históricos.

## 12. Validação end-to-end autenticada no Render

Em **3 de dezembro de 2026, entre 23:14 e 23:33, hora de Lisboa**, a revisão `ec9d72b02290ef99e2a2e50b387a5d11de5f2b43` passou nas **35/35 operações (100%)** do catálogo e do OpenAPI. As duas séries funcionais somaram **95/95 casos aprovados**, 70 na série principal e 25 na confirmação de persistência e permissões. Cada operação teve pelo menos um caso positivo aprovado. Todos os pedidos foram feitos à API publicada no Render. Não se executaram migrações nem se recorreu a PostgreSQL local ou a uma ligação SQL direta.

### Bootstrap, autenticação e ligação à base

O primeiro bootstrap devolveu `201` e criou o administrador de teste. A repetição com o segredo correto devolveu `409 BOOTSTRAP_CONCLUIDO`. O login devolveu `200` com JWT, `/api/v1/auth/me` confirmou o administrador e **ambas as sondas autenticadas de BD devolveram `200` com `database: "connected"`**. A configuração manual do Neon foi indicada pelo utilizador. A validação desta ronda confirma a ligação de execução do Render e a persistência através da API, sem consultar o inventário de migrações por SQL.

Na fase preliminar, o segredo guardado da configuração anterior foi rejeitado com `401 BOOTSTRAP_NAO_AUTORIZADO` (ID Render `ea4aca87-d9fb-40fe`). Duas tentativas de login antes de criar a conta devolveram `401 CREDENCIAIS_INVALIDAS` (IDs `7028affa-0508-4efb` e `ce078849-7488-43a1`). Já não se observou o `503` das rondas anteriores. A série funcional começou depois de carregar o segredo correspondente à configuração ativa. A resposta `409` de repetição comprova que o bootstrap já não permite outro administrador inicial pela API.

### Matriz funcional dos 35 endpoints

As latências, em ms, seguem a ordem dos casos na última coluna de evidência. **A** identifica o prefixo de `X-Request-Id` `audit-93559389-` e **B** o prefixo `audit-2397f9da-`. **A26**, por exemplo, corresponde a `audit-93559389-26`. Os códigos 400, 401, 403, 404, 409, 422 e 501 só contam como aprovados quando eram esperados para o respetivo cenário. As leituras e escritas protegidas foram executadas com JWT de um perfil autorizado.

| Método | Endpoint | HTTP esperado | HTTP obtido | Latências (ms) | Casos | Sucesso |
|---|---|---|---|---|---|---|
| GET | `/health` | 200 ×2 | 200 ×2 | 232, 327 | A1, A6 | 2/2 (100%) |
| GET | `/api/v1/health` | 200 | 200 | 669 | A7 | 1/1 (100%) |
| GET | `/api/v1/health/db` | 200 | 200 | 310 | A8 | 1/1 (100%) |
| GET | `/health/db` | 200 | 200 | 322 | A9 | 1/1 (100%) |
| POST | `/api/v1/auth/login` | 200 ×6 | 200 ×6 | 1701, 2403, 1812, 1555, 1622, 1787 | A4, A16, B1, B8, B14, B16 | 6/6 (100%) |
| POST | `/api/v1/auth/logout` | 204 | 204 | 415 | A20 | 1/1 (100%) |
| GET | `/api/v1/auth/me` | 200, 401 ×3 | 200, 401 ×3 | 521, 340, 244, 218 | A5, A21, B13, B25 | 4/4 (100%) |
| GET | `/api/v1/clientes` | 200 ×2, 400 | 200 ×2, 400 | 308, 281, 236 | A34, A35, A36 | 3/3 (100%) |
| POST | `/api/v1/clientes` | 201 ×3, 400, 403, 409 | 201 ×3, 400, 403, 409 | 310, 248, 286, 259, 301, 475 | A18, A25, A26, A27, A30, B19 | 6/6 (100%) |
| GET | `/api/v1/clientes/{id}` | 200 ×3, 404 ×2 | 200 ×3, 404 ×2 | 266, 553, 372, 236, 434 | A29, A31, B3, B9, B22 | 5/5 (100%) |
| PATCH | `/api/v1/clientes/{id}` | 200, 400, 403 | 200, 400, 403 | 299, 363, 279 | A32, A33, B18 | 3/3 (100%) |
| DELETE | `/api/v1/clientes/{id}` | 204 ×2, 409 | 204 ×2, 409 | 328, 294, 289 | A28, A59, B21 | 3/3 (100%) |
| GET | `/api/v1/clientes/{id}/leads` | 200 | 200 | 320 | A51 | 1/1 (100%) |
| GET | `/api/v1/clientes/{id}/faturas` | 200 ×2 | 200 ×2 | 291, 562 | A58, B6 | 2/2 (100%) |
| GET | `/api/v1/leads` | 200 | 200 | 280 | A50 | 1/1 (100%) |
| POST | `/api/v1/leads` | 201 ×2, 400, 409 | 201 ×2, 400, 409 | 230, 316, 533, 295 | A37, A38, A39, A42 | 4/4 (100%) |
| GET | `/api/v1/leads/{id}` | 200 ×3 | 200 ×3 | 247, 402, 359 | A41, B4, B10 | 3/3 (100%) |
| PATCH | `/api/v1/leads/{id}` | 200 | 200 | 289 | A44 | 1/1 (100%) |
| DELETE | `/api/v1/leads/{id}` | 204 | 204 | 245 | A40 | 1/1 (100%) |
| POST | `/api/v1/leads/{id}/tentativas-contacto` | 200 ×3, 409 | 200 ×3, 409 | 317, 296, 291, 265 | A45, A46, A47, A48 | 4/4 (100%) |
| PATCH | `/api/v1/leads/{id}/estado` | 200, 409 | 200, 409 | 259, 277 | A43, A49 | 2/2 (100%) |
| GET | `/api/v1/faturas` | 200, 403 | 200, 403 | 394, 278 | A19, A57 | 2/2 (100%) |
| POST | `/api/v1/faturas` | 201, 400, 409 | 201, 400, 409 | 264, 291, 295 | A52, A53, A54 | 3/3 (100%) |
| GET | `/api/v1/faturas/{id}` | 200 ×4 | 200 ×4 | 364, 299, 342, 559 | A55, A70, B5, B17 | 4/4 (100%) |
| PATCH | `/api/v1/faturas/{id}` | 200, 409 | 200, 409 | 295, 243 | A56, B7 | 2/2 (100%) |
| GET | `/api/v1/integracoes/vendus/estado` | 200, 403 | 200, 403 | 241, 381 | A60, B11 | 2/2 (100%) |
| POST | `/api/v1/integracoes/vendus/clientes/{id}/sincronizar` | 200 ×2, 422 | 200 ×2, 422 | 281, 265, 366 | A61, A62, B20 | 3/3 (100%) |
| POST | `/api/v1/integracoes/vendus/faturas` | 200, 201, 409, 501 | 200, 201, 409, 501 | 241, 306, 296, 309 | A65, A66, A67, A68 | 4/4 (100%) |
| GET | `/api/v1/integracoes/vendus/faturas/{id}/estado` | 200 ×2, 400 | 200 ×2, 400 | 225, 300, 274 | A63, A64, A69 | 3/3 (100%) |
| POST | `/api/v1/auth/bootstrap-admin` | 201, 409 | 201, 409 | 1739, 1772 | A2, A3 | 2/2 (100%) |
| GET | `/api/v1/utilizadores` | 200, 403 | 200, 403 | 278, 283 | A12, A17 | 2/2 (100%) |
| POST | `/api/v1/utilizadores` | 201 ×3 | 201 ×3 | 1782, 1608, 1655 | A10, A11, B15 | 3/3 (100%) |
| GET | `/api/v1/utilizadores/{id}` | 200 ×2, 404 ×2 | 200 ×2, 404 ×2 | 327, 281, 242, 225 | A13, A24, B2, B24 | 4/4 (100%) |
| PATCH | `/api/v1/utilizadores/{id}` | 200 ×2, 409 | 200 ×2, 409 | 533, 572, 1834 | A14, A22, B12 | 3/3 (100%) |
| DELETE | `/api/v1/utilizadores/{id}` | 204 ×2, 409 | 204 ×2, 409 | 374, 339, 287 | A15, A23, B23 | 3/3 (100%) |

### Casos de negócio observados

- **RBAC e JWT.** O visualizador recebeu 403 em gestão de utilizadores, escrita de cliente, leitura de faturas e acesso Vendus. A leitura de cliente ocultou os campos pessoais previstos e a leitura de lead ocultou o email. O gestor consultou faturas e criou um cliente com `NAO_PAGO`, mas recebeu 403 ao tentar alterar um pagamento. O logout, a mudança de palavra-passe e a eliminação de um utilizador invalidaram as sessões ensaiadas. A eliminação e despromoção do último administrador receberam `409 ULTIMO_ADMIN`.
- **Clientes e leads.** Confirmaram-se a normalização de emails, o NIF duplicado, a pesquisa literal, os filtros e os limites de paginação. A transição direta para `INSCRITO` foi rejeitada e a progressão `NOVO → PENDENTE → INSCRITO` foi aceite. As três primeiras tentativas de contacto incrementaram o contador e a quarta devolveu 409. As listas aninhadas devolveram os registos do respetivo cliente. Uma tentativa de apagar o cliente com dependências devolveu 409. Apenas foram eliminadas as fixtures descartáveis criadas pela suíte.
- **Faturas e Vendus.** Foi aceite desconto de 0 e atualização para 100. O valor 101 foi rejeitado, assim como uma referência externa duplicada. A primeira sincronização de cliente criou um vínculo mock para o NIF e a repetição devolveu o mesmo identificador. Um cliente sem NIF recebeu 422. A simulação fiscal local devolveu 201, a repetição idempotente devolveu 200 e a mudança de parâmetros com a mesma referência devolveu 409. A fatura simulada ficou imutável. A tentativa de emissão fiscal devolveu `501 EMISSAO_FISCAL_DESATIVADA` antes de emitir qualquer documento.

### Dados fictícios preservados e relidos

A segunda série começou com **novo login**. Os GET subsequentes reencontraram o administrador, o cliente pago, o lead inscrito e a fatura com o desconto atualizado. A lista aninhada do cliente também devolveu a simulação Vendus com o mesmo identificador.

| Tabela | ID | Identificador de teste | Estado confirmado pela API |
|---|---:|---|---|
| `utilizador` | 1 | `admin_render_dc55142ff993` | ADMIN |
| `utilizador` | 3 | `audit-93559389-reader` | VISUALIZADOR, com credencial rodada no teste |
| `cliente` | 1 | `audit-93559389-cliente` | PAGO, vínculo Vendus mock `3000000001` |
| `lead` | 1 | `audit-93559389-lead@example.test` | INSCRITO, 3 tentativas, associado ao cliente 1 |
| `fatura` | 1 | `audit-93559389-fatura` | Registo local com desconto de 100%, associado ao cliente 1 |
| `fatura` | 3 | `MOCK-audit-93559389` | Simulada, desconto de 5,25%, associada ao mesmo cliente |

### Evidências de correlação no Render

| X-Request-Id | Pedido | HTTP observado | ms | ID do Render |
|---|---|---|---:|---|
| `audit-93559389-2` | POST `/api/v1/auth/bootstrap-admin` | 201 | 1739 | `d2ee31c8-7d4d-4cf3` |
| `audit-93559389-3` | POST `/api/v1/auth/bootstrap-admin` | 409 `BOOTSTRAP_CONCLUIDO` | 1772 | `11fa1480-e1b7-4d60` |
| `audit-93559389-4` | POST `/api/v1/auth/login` | 200 | 1701 | `15dd39d4-08a2-4c8f` |
| `audit-93559389-8` | GET `/api/v1/health/db` | 200 | 310 | `841ea785-38f1-47bf` |
| `audit-93559389-9` | GET `/health/db` | 200 | 322 | `df2e3bb0-7055-46bc` |
| `audit-93559389-20` | POST `/api/v1/auth/logout` | 204 | 415 | `f0984f84-a108-4bbe` |
| `audit-93559389-21` | GET `/api/v1/auth/me` | 401 `UNAUTHENTICATED` | 340 | `ca0f6c80-b40c-493b` |
| `audit-93559389-26` | POST `/api/v1/clientes` | 201 | 286 | `4fe310fe-dd02-4c29` |
| `audit-93559389-38` | POST `/api/v1/leads` | 201 | 316 | `050c48d9-76a9-4009` |
| `audit-93559389-48` | POST `/api/v1/leads/1/tentativas-contacto` | 409 `LIMITE_TENTATIVAS` | 265 | `c6ae0a3f-14d0-44a2` |
| `audit-93559389-53` | POST `/api/v1/faturas` | 201 | 291 | `f7f0c485-89cc-413d` |
| `audit-93559389-59` | DELETE `/api/v1/clientes/1` | 409 `CLIENTE_COM_DEPENDENCIAS` | 294 | `a49d8749-cba3-47ee` |
| `audit-93559389-65` | POST `/api/v1/integracoes/vendus/faturas` | 501 `EMISSAO_FISCAL_DESATIVADA` | 241 | `f3c2eba3-b7a7-43ce` |
| `audit-93559389-66` | POST `/api/v1/integracoes/vendus/faturas` | 201 | 306 | `a2faab40-b757-4c5c` |
| `audit-93559389-67` | POST `/api/v1/integracoes/vendus/faturas` | 200 | 296 | `1c39c131-1552-4c48` |
| `audit-93559389-68` | POST `/api/v1/integracoes/vendus/faturas` | 409 `REFERENCIA_OPERACAO_DUPLICADA` | 309 | `2bdb7834-2759-40c1` |
| `audit-2397f9da-2` | GET `/api/v1/utilizadores/1` | 200 | 242 | `1443ee44-7c08-4326` |
| `audit-2397f9da-3` | GET `/api/v1/clientes/1` | 200 | 372 | `2ccb0c7a-aa3e-4b61` |
| `audit-2397f9da-4` | GET `/api/v1/leads/1` | 200 | 402 | `d16d9456-cec6-4f49` |
| `audit-2397f9da-5` | GET `/api/v1/faturas/1` | 200 | 342 | `a198fe2d-6bbe-41ea` |
| `audit-2397f9da-6` | GET `/api/v1/clientes/1/faturas?pageSize=100` | 200 | 562 | `efd9b877-2934-4a65` |
| `audit-2397f9da-12` | PATCH `/api/v1/utilizadores/3` | 200 | 1834 | `558df0ee-ce22-4186` |
| `audit-2397f9da-13` | GET `/api/v1/auth/me` | 401 `UNAUTHENTICATED` | 244 | `f0464274-5f37-45b3` |
| `audit-2397f9da-18` | PATCH `/api/v1/clientes/1` | 403 `PERMISSAO_INSUFICIENTE` | 279 | `4403e998-94aa-401c` |

Não houve falhas inesperadas depois de iniciada a série funcional. Não foram emitidos documentos fiscais reais nem enviados emails reais. O segredo de bootstrap já cumpriu a função e deve ser removido da configuração do Render e do ficheiro de exemplo local antes de o versionar. Os resultados das secções anteriores são históricos.
