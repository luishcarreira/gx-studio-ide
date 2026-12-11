# Proposal

## Why

Source de Procedure e Structure de Transaction não cobrem toda a lógica necessária à análise do backend. Rules, Events e Variables precisam de leitura contextual sem ampliar prematuramente as operações de escrita.

## What Changes

- Exibir as partes legíveis de Procedure e Transaction conforme a matriz de suporte confirmada.
- Carregar cada parte sob demanda em visualização somente leitura e manter posição por objeto e parte.
- Preservar o fluxo atual de edição do Source de Procedure ao alternar entre partes.

Fora do escopo: Escrita de Rules, Events e Variables, designers, novos tipos de objetos e inferência de partes pelo nome ficam fora desta entrega.

## Capabilities

### New Capabilities

- `object-part-reading` — Leitura de partes adicionais dos objetos.

### Modified Capabilities

Nenhuma capacidade publicada é modificada por este delta. Os fluxos existentes continuam com seus contratos; a integração entre eles é descrita no design.

## Impact

Frontend React/Monaco, comandos e sessão Rust e integração MCP conforme necessário. O design identifica os documentos responsáveis e as decisões pendentes. A proposta planeja a entrega; não representa implementação ou aceite concluído.
