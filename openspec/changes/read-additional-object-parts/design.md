# Design

## Context

read_procedure_draft e save_procedure_source possuem contrato específico de Source. read_transaction_structure fornece duas visualizações de Structure. Esses fluxos existentes permanecem responsáveis por suas capacidades; novas leituras usam identidade de parte própria.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Leitura de partes adicionais dos objetos, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Escrita de Rules, Events e Variables, designers, novos tipos de objetos e inferência de partes pelo nome ficam fora desta entrega.

## Decisions

1. Confirmar na revisão MCP instalada as combinações tipo/parte, formatos, codificação e paginação. Representar a matriz no adaptador Rust e só habilitar as combinações demonstradas.

2. Adicionar leitura tipada por sessão, objeto e parte no núcleo; converter respostas textuais ou estruturadas em modelos adequados. Variables pode exigir tabela somente leitura em vez de texto; preservar o significado retornado pela KB.

3. Identificar modelos e posições por sessão, objeto e parte. Alternar a parte não desmonta nem substitui o rascunho editável de Source.

4. Aplicar somente leitura no comando Rust e nos controles da interface. Ctrl+S permanece restrito ao Source editável existente, nunca à parte de leitura ativa.

5. Se houver paginação confirmada, agregar sem perda de ordem; se a resposta estiver truncada sem continuação suportada, apresentar o limite sem alegar leitura completa.

## Risks / Trade-offs

As partes e seus formatos variam por tipo e revisão do MCP. Uma parte não suportada não pode ser apresentada como vazia, e uma nova leitura não deve invalidar um rascunho de Source.

## Migration Plan

Sem migração da KB. Atualizar o PRD para distinguir partes legíveis e editáveis; registrar a matriz e os limites em docs/MCP.md.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- Quais combinações de Procedure/Transaction com Rules, Events e Variables são legíveis?
- Variables retorna texto ou estrutura e como sinaliza conteúdo vazio e truncamento?
