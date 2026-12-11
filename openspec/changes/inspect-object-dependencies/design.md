# Design

## Context

Workspace.tsx já mantém abas e rascunhos; a API atual não possui comandos de propriedades ou relações. A estrutura de Transaction continua sendo atendida pela capacidade transaction-structure-view, sem alteração de seu contrato.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Inspetor e navegação por dependências, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Grafo visual, edição de propriedades, análise semântica própria e Ctrl+clique no código ficam fora desta proposta.

## Decisions

1. O núcleo Rust valida sessão e identidade em cada consulta e normaliza propriedades e relações. A integração concentra o mapeamento MCP, sem expor payloads do Gateway à interface.

2. Consultar ferramentas e esquemas do pacote fixado antes de escolher chamadas. Identificar direção, paginação, cobertura e limites; uma direção ausente aparece como indisponível, nunca como uma lista vazia confirmada.

3. Usar GUID quando disponível e caminho qualificado como alternativa. Uma relação sem identidade suficiente exige resolução e escolha em caso de ambiguidade.

4. Guardar histórico por sessão com objeto, parte e posição. Navegar reutiliza abas e modelos sem substituir rascunhos; após voltar e abrir outro destino, remover o ramo de avanço.

5. Carregar o painel sob demanda e invalidar após alterações conhecidas. Não executar varredura da KB nem derivar relações por busca textual.

## Risks / Trade-offs

O MCP pode oferecer apenas uma direção ou dados incompletos. O painel precisa distinguir capacidade ausente, resultado vazio, carregamento, erro e limite excedido. O histórico não pode transportar objetos de outra KB.

## Migration Plan

Sem migração de KB ou persistência do histórico. Atualizar o PRD com o histórico da sessão e documentar o contrato confirmado em docs/MCP.md.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- Quais ferramentas e direções de dependência existem na revisão instalada?
- Quais propriedades podem ser retornadas para cada tipo sem leitura integral do objeto?
