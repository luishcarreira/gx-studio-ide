# Proposal

## Why

Rascunhos atuais permanecem em memória durante a execução, mas se perdem ao encerrar o aplicativo. A revisão de conflito apresenta texto remoto sem uma comparação visual lado a lado.

## What Changes

- Persistir rascunhos no núcleo Rust e oferecer recuperação após reabrir a KB.
- Comparar base, rascunho e versão atual sem gravar automaticamente na KB.
- Restaurar abas e posições quando suas identidades forem resolvidas na nova sessão.

Fora do escopo: Autosave na KB, merge automático, histórico ilimitado de versões e sincronização entre máquinas ficam fora da proposta.

## Capabilities

### New Capabilities

- `draft-recovery` — Recuperação de rascunhos e comparação visual.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
