# Proposal

## Why

Codex, Claude Code e Gemini CLI fazem parte do fluxo pretendido, mas ainda não podem ser usados no terminal da IDE com identidade de KB explícita e controle do ciclo de vida.

## What Changes

- Iniciar as CLIs instaladas no terminal integrado usando a autenticação existente.
- Associar cada terminal à KB e ambiente de origem e configurar MCP por processo quando suportado.
- Atualizar objetos após ações do agente, preservando conflitos e rascunhos.

Fora do escopo: Agente próprio, gerenciamento de contas, captura de credenciais, instalação automática de CLIs e espelhamento da KB no filesystem ficam fora desta proposta.

## Capabilities

### New Capabilities

- `agent-terminal` — Terminal integrado com contexto da KB.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
