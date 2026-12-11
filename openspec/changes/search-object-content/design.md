# Design

## Context

searchObjects consulta nomes por genexus_query, mas isso não comprova suporte a pesquisa no conteúdo. A leitura de partes adicionais fornece navegação útil para resultados, sem substituir a necessidade de um mecanismo de busca confirmado.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Busca por conteúdo dos objetos, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Substituição em massa, busca semântica por LLM, regex e índice persistente próprio ficam fora deste primeiro recorte.

## Decisions

1. Primeiro verificar busca de conteúdo no MCP fixado: partes cobertas, filtros, paginação, posições, custo e limites. Se não houver capacidade adequada, bloquear a implementação desta proposta e abrir decisão própria para índice local sob demanda, sem acrescentar SQLite implicitamente.

2. O Rust executa consultas com sessão e identificador de solicitação e normaliza ocorrências por objeto e parte. Uma nova busca ou troca de sessão torna as respostas anteriores obsoletas.

3. Começar com texto literal não vazio, filtros explícitos e paginação conforme o backend. Indicar módulos, tipos e partes realmente cobertos, limites excedidos e indexação em andamento.

4. Resultados representam conteúdo confirmado da KB. Rascunhos não são misturados à contagem; informar sua existência. Abrir resultado relê a parte e preserva qualquer rascunho, apresentando divergência quando a ocorrência mudou.

5. Usar localização fornecida pelo backend ou verificar o trecho na releitura; não inventar linha. Se não houver posição confiável, abrir a parte e indicar que a ocorrência precisa ser localizada novamente.

6. Invalidar ou sinalizar resultados antigos após salvar, importar ou atualizar alterações do agente. Cancelar localmente descarta resultados; só afirmar cancelamento remoto se houver suporte confirmado.

## Risks / Trade-offs

Busca no backend pode ter cobertura parcial, índice atrasado ou custo elevado. A meta de pesquisa no índice local do PRD não deve ser atribuída automaticamente à busca remota de conteúdo.

## Migration Plan

Sem índice persistente nesta proposta. Acrescentar busca de conteúdo ao PRD como evolução, com métrica própria medida; documentar cobertura e limites em docs/MCP.md. Uma alternativa local exige proposta e revisão arquitetural separadas.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- A revisão fixada oferece pesquisa por conteúdo e com quais partes e filtros?
- O resultado contém posições confiáveis e como informa indexação, paginação e limites?
