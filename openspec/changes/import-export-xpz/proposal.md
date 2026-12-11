# Proposal

## Why

Receber e compartilhar objetos por XPZ ainda exige outra interface. O fluxo integra a etapa 4 do roadmap sem perder a identidade da KB nem os rascunhos abertos.

## What Changes

- Selecionar XPZ local e apresentar KB e ambiente de destino antes da importação.
- Exportar objetos selecionados para um arquivo local escolhido pelo usuário.
- Atualizar objetos após operações confirmadas e preservar rascunhos em caso de mudança remota.

Fora do escopo: Prévia de conteúdo sem suporte confirmado, merge automático, repetição automática de importação e reorganização explícita de banco ficam fora do escopo.

## Capabilities

### New Capabilities

- `xpz-transfer` — Importação e exportação de XPZ.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
