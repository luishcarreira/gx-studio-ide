# Design

## Context

Não existem comandos XPZ na API atual. O fluxo deve compartilhar a política de operações Rust definida para build; se implementado isoladamente, introduzir essa política antes de habilitar importação.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Importação e exportação de XPZ, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Prévia de conteúdo sem suporte confirmado, merge automático, repetição automática de importação e reorganização explícita de banco ficam fora do escopo.

## Decisions

1. Confirmar importação, exportação, formatos de retorno, acesso local, resultado parcial e consulta de estado na revisão MCP instalada. Não inferir capacidade de prévia ou rollback.

2. Usar seletores nativos e validar arquivo/destino no Rust. Cancelar o seletor encerra o pedido sem operação. Exportar sobre arquivo existente exige decisão explícita; confirmar que o arquivo final foi produzido no destino.

3. Identificar KB, ambiente e arquivo antes de importar; executar sob controle de operações incompatíveis. Impedir troca de sessão durante operação ativa e manter identidade de origem se houver desconexão.

4. Depois de resultado confirmado, invalidar o cache dos objetos afetados. Sem lista confiável de afetados, atualizar o explorador e reler abas pertinentes sem substituir rascunhos; divergências entram no fluxo de conflito.

5. Representar resultados completos, parciais e indeterminados separadamente. Não prometer reversão de importação nem repetir automaticamente após timeout.

6. Exportação inclui a versão confirmada na KB; informar rascunhos não incluídos. Usar arquivo temporário e promoção ao destino quando o contrato permitir; nunca apresentar um arquivo parcial como exportação concluída.

## Risks / Trade-offs

Uma importação pode mudar muitos objetos e falhar parcialmente. Caminhos locais podem ser inacessíveis ao Worker. Uma exportação com timeout pode deixar arquivo parcial; o resultado deve permanecer não confirmado.

## Migration Plan

Sem alteração de preferências exigida. Atualizar ARCHITECTURE.md com a política de conflito e arquivo final e registrar contrato/aceite em docs/MCP.md e etapa 4 do ROADMAP.md.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- O Gateway retorna objetos afetados, falhas parciais e identidade consultável da operação?
- Como confirmar exportação completa e qual acesso ao filesystem é exigido pelo Worker?
