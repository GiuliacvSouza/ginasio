# DECISOES_PENDENTES — Decisões para discussão com a equipa

Estado: **abertas**. Nada abaixo foi implementado automaticamente, com exceção da decisão 7 (parcial, confirmada pelo utilizador nesta sessão).

| # | Decisão | Impacto no DER | Estado |
|---|---|---|---|
| 1 | O estado de pagamento está em CLIENTE e poderá necessitar de revisão (derivar das faturas?) | Alteraria `cliente.estado` | Aberta |
| 2 | Não existe relação UTILIZADOR–CLIENTE | Nenhuma FK acrescentada | Mantido conforme DER |
| 3 | Não existe tabela para histórico de tentativas de contacto | Nova entidade seria necessária | Aberta |
| 4 | Não existe ligação explícita entre lead convertido e cliente resultante | Novo campo/tabela seria necessário | Aberta |
| 5 | Não existe estrutura para escalões de desconto por quantidade de indicações | Nova entidade/regra | Aberta |
| 6 | Não está definido em que momento o desconto é atribuído | Regra de negócio | Aberta |
| 7 | Política de eliminação de clientes e registos | Já implementado: bloquear com 409 se houver leads/faturas; `ON DELETE RESTRICT` | Parcialmente decidida |
| 8 | Permissões de cada perfil (admin/gestor/visualizador) | Autorização na API | Aberta |

## Decisões adicionais identificadas durante a implementação

| # | Questão | Recomendação | Impacto |
|---|---|---|---|
| 9 | Confirmação de email do cliente | Campo `email_confirmado_em` ou entidade própria, se aprovado | Mudaria o DER |
| 10 | Validação do NIF: apenas formato ou checksum português? | Manter 9 dígitos por agora; validar checksum se a equipa confirmar | Regra de validação |
| 11 | Identificador Vendus: `varchar(100)` local vs `int` externo | Manter `varchar` e converter `String(id)` | Já aplicado sem mudar o DER |
| 12 | Coluna `vendus_cliente_id` deve ser UNIQUE? | Garantir unicidade no processo de sincronização; não acrescentar constraint sem aprovação | Integridade |
| 13 | Logout com JWT: blacklist ou apenas descarte no cliente? | Manter stateless por agora; Redis se necessário | Segurança |
| 14 | Limitação de login em memória | Substituir por Redis em produção | Operacional |
| 15 | Transições de estado do lead | `NOVO→PENDENTE→{SEM_RESPOSTA,RECUSADO,INSCRITO}`, com `SEM_RESPOSTA→PENDENTE`; terminais `RECUSADO`/`INSCRITO` | Confirmada pelo utilizador como proposta a documentar; validadores preparados |
| 16 | Desconto por volume de indicações | Não implementar até decisão 5/6 | Funcional |
| 17 | Operações fiscais no Vendus | Manter desativadas (`501`) até aprovação | Integração |
| 18 | Página de administração de utilizadores | Não expor `POST /utilizadores` até definir perfis (decisão 8) | Segurança |

## Questões para a próxima reunião

1. Confirmar ou corrigir as transições de lead (decisão 15).
2. Definir perfis e permissões por endpoint (decisão 8).
3. Decidir se o estado de pagamento continua em CLIENTE (decisão 1).
4. Aprovar ou rejeitar histórico de contactos e ligação lead→cliente convertido (decisões 3 e 4).
5. Definir momento de atribuição de desconto e escalões (decisões 5 e 6).
6. Confirmar política de retenção/eliminação de dados pessoais (decisão 7).
7. Aprovar credenciais e `mode: tests` no Vendus (decisão 17).
