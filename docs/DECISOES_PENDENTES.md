# DECISOES_PENDENTES — Decisões para discussão com a equipa

A coluna de estado distingue as decisões implementadas das decisões de negócio em aberto.

| # | Decisão | Impacto no DER | Estado |
|---|---|---|---|
| 1 | O estado de pagamento está em CLIENTE e poderá necessitar de revisão (derivar das faturas?) | Alteraria `cliente.estado` | Aberta |
| 2 | Não existe relação UTILIZADOR–CLIENTE | Nenhuma FK acrescentada | Mantido conforme DER |
| 3 | Não existe tabela para histórico de tentativas de contacto | Nova entidade seria necessária | Aberta |
| 4 | Não existe ligação explícita entre lead convertido e cliente resultante | Novo campo/tabela seria necessário | Aberta |
| 5 | Não existe estrutura para escalões de desconto por quantidade de indicações | Nova entidade/regra | Aberta |
| 6 | Não está definido em que momento o desconto é atribuído | Regra de negócio | Aberta |
| 7 | Política de eliminação de clientes e registos | Já implementado: bloquear com 409 se houver leads/faturas; `ON DELETE RESTRICT` | Parcialmente decidida |
| 8 | Permissões de cada perfil (admin/gestor/visualizador) | Autorização na API | Matriz mínima proposta e aplicada no catálogo. Alterações à matriz exigem decisão da equipa |

## Decisões adicionais identificadas durante a implementação

| # | Questão | Recomendação | Impacto |
|---|---|---|---|
| 9 | Confirmação de email do cliente | Campo `email_confirmado_em` ou entidade própria, se aprovado | Mudaria o DER |
| 10 | Validação do NIF: apenas formato ou checksum português? | Manter 9 dígitos por agora; validar checksum se a equipa confirmar | Regra de validação |
| 11 | Identificador Vendus: `varchar(100)` local vs `int` externo | Manter `varchar` e converter `String(id)` | Já aplicado sem mudar o DER |
| 12 | Coluna `vendus_cliente_id` deve ser UNIQUE? | Garantir unicidade no processo de sincronização; não acrescentar constraint sem aprovação | Integridade |
| 13 | Logout com JWT: blacklist ou apenas descarte no cliente? | Logout autenticado revoga a versão de sessão no utilizador, sem blacklist | Segurança |
| 14 | Limitação de login em memória | Substituir por Redis em produção | Operacional |
| 15 | Transições de estado do lead | `NOVO→PENDENTE→{SEM_RESPOSTA,RECUSADO,INSCRITO}`, com `SEM_RESPOSTA→{PENDENTE,RECUSADO,INSCRITO}`; terminais `RECUSADO`/`INSCRITO` | Confirmada pelo utilizador como proposta a documentar; transições protegidas contra concorrência |
| 16 | Desconto por volume de indicações | Não implementar até decisão 5/6 | Funcional |
| 17 | Operações fiscais no Vendus | Emissão real desativada (`501`). A simulação explícita é persistida localmente em mock | Integração |
| 18 | Página de administração de utilizadores | CRUD de utilizadores e bootstrap implementados com perfil ADMIN | Segurança |
| 19 | Cadência dos lembretes automáticos a leads | Implementado o primeiro envio no próximo ciclo elegível e os seguintes com intervalo mínimo de 72h, usando `lead.data_ultimo_contacto`; confirmar intervalos e texto | Funcional |

## Questões para a próxima reunião

1. Confirmar ou corrigir as transições de lead (decisão 15).
2. Rever a matriz de permissões mínima já aplicada (decisão 8).
3. Decidir se o estado de pagamento continua em CLIENTE (decisão 1).
4. Aprovar ou rejeitar histórico de contactos e ligação lead→cliente convertido (decisões 3 e 4).
5. Definir momento de atribuição de desconto e escalões (decisões 5 e 6).
6. Confirmar política de retenção/eliminação de dados pessoais (decisão 7).
7. Aprovar credenciais e `mode: tests` no Vendus (decisão 17).
