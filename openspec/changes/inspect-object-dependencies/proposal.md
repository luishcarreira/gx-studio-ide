# Proposal

## Why

A árvore e a busca rápida localizam objetos, mas ainda é necessário sair do GX Studio para consultar propriedades e seguir relações entre regras. O inspetor reduz esse custo no fluxo de leitura da KB.

## What Changes

- Adicionar painel sob demanda para identidade, módulo, tipo e propriedades de Procedures e Transactions.
- Listar dependências de entrada e saída nas direções efetivamente oferecidas pelo MCP, com abertura por identidade.
- Permitir voltar e avançar entre objetos preservando posição de leitura e rascunhos da sessão.

Fora do escopo: Grafo visual, edição de propriedades, análise semântica própria e Ctrl+clique no código ficam fora desta proposta.

## Capabilities

### New Capabilities

- `object-inspection` — Inspetor e navegação por dependências.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
