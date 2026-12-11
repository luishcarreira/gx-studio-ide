# Proposal

## Why

A IDE já permite consultar e editar objetos, mas o desenvolvedor ainda depende de outra interface para gerar e acompanhar o backend. Build completa o fluxo da etapa 3 do roadmap.

## What Changes

- Executar build de objeto, Build All e Rebuild All na KB e ambiente ativos.
- Exibir painel inferior com alvo, andamento, saída disponível e resultado confirmado.
- Manter a navegação responsiva e tratar perda de conexão como resultado indeterminado.

Fora do escopo: Reorganização explícita de banco, debugger, agendamento de builds e cancelamento sem suporte confirmado ficam fora desta proposta.

## Capabilities

### New Capabilities

- `build-execution` — Execução de builds e acompanhamento da saída.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
