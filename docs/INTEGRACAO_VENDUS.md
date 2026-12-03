# INTEGRACAO_VENDUS — Integração com a API Cegid Vendus

## 1. Estado atual

A API opera em mock por omissão. O estado da integração, a sincronização, a consulta de documentos simulados e a rota de emissão estão registados. A emissão fiscal e as chamadas reais a clientes e documentos devolvem 501 enquanto a integração live aguarda aprovação.

## 2. Factos confirmados na documentação oficial

Fontes consultadas em 2026-11-24:

- `https://www.vendus.pt/ws/`
- `https://www.vendus.pt/ws/v1.1/clients.doc`
- `https://www.vendus.pt/ws/v1.1/documents.doc`
- `https://www.vendus.pt/ws/v1.1/authentication.doc`
- `https://www.vendus.pt/ws/v1.1/requests.doc`
- `https://www.vendus.pt/ws/v1.1/responses.doc`

| Item | Confirmação |
|---|---|
| Base URL | `https://www.vendus.pt/ws/v1.1/` |
| Autenticação | API key em **Bearer**, **Basic** (`api_key:`) ou parâmetro `api_key`; esta API usa Bearer |
| Recursos | `clients`, `documents` (entre outros) |
| Identificadores | `clients.id` e `documents.id` são **inteiros** |
| Cliente | `GET /clients/`, `GET /clients/:id/`, `POST /clients/`, `PATCH /clients/:id/`; campos `fiscal_id`, `name`, `email`, `external_reference` |
| Documentos | `GET /documents/`, `GET /documents/:id/`, `POST /documents/`, `PATCH /documents/:id/` |
| Criação de documento | Parâmetro obrigatório: `items`; cada item exige `qty` e `id` ou `reference` |
| Modo de documento | `mode: normal` ou `tests` |
| Estados de documento | `N` normal, `A` anulado, `F` faturado |
| Paginação | `page`/`per_page`; padrão 20, máx. 1000; headers `X-Paginator-Items`, `X-Paginator-Pages` |
| Erros | 400, 401, 403, 404, 415, 422, 429, 5xx |
| Cancelamento | A documentação consultada não especifica operação de cancelamento; apenas o estado `A` |

## 3. Divergência de tipos — declarada, não alterada

O DER pede `cliente.vendus_cliente_id varchar(100)` e `fatura.vendus_documento_id varchar(100)`. A API Vendus devolve `id` como **inteiro**. Esta implementação converte `String(id)` antes de gravar e **não altera** o tipo solicitado. Confirmar com a equipa se se pretende manter `varchar` (recomendado para flexibilidade) ou migrar para `integer`.

## 4. Arquitetura do serviço

```text
src/integrations/vendus/
├── vendus.types.ts     DTOs da API externa e estado da integração
├── vendus.client.ts    HTTP (fetch + AbortSignal.timeout), auth Bearer, modos mock/live
└── vendus.service.ts   regras de mapeamento, sincronização e bloqueio fiscal
```

- `VendusClient`: constrói URLs, envia `Authorization: Bearer <apiKey>`, define timeout, traduz 401/403 e 429 para `502`, e nunca regista o corpo de respostas com dados pessoais.
- `VendusService`:
  - `estado()` — devolve modo, URL base, modo de documento e `fiscalOperationsEnabled: false`.
  - `sincronizarCliente()` — em mock procura/cria cliente e devolve identificador; em **live** devolve `501` até aprovação; reutiliza identificador já gravado para evitar duplicação.
  - `estadoDocumento()` — devolve um documento sintético em mock. A consulta em live devolve 501.
  - `simularDocumento()` — persiste um registo de fatura simulado com referência única. A mesma referência e os mesmos dados devolvem o registo anterior.
  - `emitirDocumento()` — devolve 501 para pedidos de emissão fiscal.
- Mapa de duplicação previsto: pesquisa por `fiscal_id` (NIF) e uso de `external_reference` (`CLIENTE_LOCAL_<id>`), ambos suportados pela API v1.1.

## 5. Modo mock

Ativar com `VENDUS_MODE=mock` (predefinido). Não abre sockets:

- `procurarClientePorNif()` devolve `[]`.
- `criarCliente()` gera um identificador a partir do ID local. A sincronização persiste e reutiliza esse valor. Associações históricas exigem revisão antes de ativar o modo live.
- `obterDocumento()` devolve documento sintético com `status: "N"`.
- Testes executados: estado sem segredos, sincronização criada, reutilização de identificador, exigência de NIF e bloqueio de emissão (`501`).

O endpoint `POST /api/v1/integracoes/vendus/faturas` exige ADMIN e um opt-in `simular: true`, `clienteId`, `referenciaOperacao` e, opcionalmente, desconto. A resposta inclui `simulado: true`; a referência `MOCK-<referenciaOperacao>` pode ser consultada pela rota de estado. O desconto fica fixo para preservar a idempotência e a consulta.

## 6. Variáveis de ambiente

```dotenv
VENDUS_MODE=mock
VENDUS_BASE_URL=https://www.vendus.pt/ws/v1.1
VENDUS_API_KEY=
VENDUS_TIMEOUT_MS=5000
VENDUS_DOCUMENT_MODE=tests
```

Em `live`, a configuração recusa arrancar sem `VENDUS_API_KEY`. A chave fica apenas no backend e nunca aparece em respostas, logs ou DTOs.

## 7. Antes de ativar operações reais

1. Obter API key e confirmar permissões do utilizador Vendus.
2. Validar mapeamento de campos obrigatórios e requisitos fiscais portugueses com a equipa financeira.
3. Confirmar se o NIF local é sempre válido para `fiscal_id` (a API exige NIF português válido ou prefixo de país).
4. Confirmar qual o identificador a gravar (`id` ou `external_reference`).
5. Confirmar regime de emissão: `mode: tests` primeiro; nunca `normal` sem aprovação.
6. Definir política de idempotência e tratamento de 429.
7. Implementar registo de auditoria das operações externas (melhoria futura, não no DER).
8. Só depois expor as rotas 28–30 e rever o bloqueio `501` de `emitirDocumento()`.

Nenhum destes passos foi executado nesta entrega.
