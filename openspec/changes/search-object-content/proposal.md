# Proposal

## Why

A busca por nome não ajuda quando o desenvolvedor conhece apenas um trecho da regra. A busca textual permite localizar ocorrências e abrir o ponto correspondente sem carregar toda a KB na inicialização.

## What Changes

- Buscar texto literal nas partes suportadas com filtros por módulo, tipo e parte.
- Exibir trecho, identidade e localização de cada ocorrência e abrir a parte correspondente.
- Indicar cobertura, conteúdo pesquisado e resultados incompletos; manter rascunhos separados da busca na KB.

Fora do escopo: Substituição em massa, busca semântica por LLM, regex e índice persistente próprio ficam fora deste primeiro recorte.

## Capabilities

### New Capabilities

- `object-content-search` — Busca por conteúdo dos objetos.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
