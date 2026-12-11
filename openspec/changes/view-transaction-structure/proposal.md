# Proposal

## Why

O explorador encontra objetos Transaction, mas o editor só carrega conteúdo para Procedure. A leitura da estrutura permite consultar os atributos de uma Transaction diretamente na KB aberta.

## What Changes

- Abrir uma Transaction pelo explorador ou por `Ctrl+P` e exibir **Atributos** por padrão, com a hierarquia de níveis, a ordem dos atributos e as chaves informadas pela KB.
- Disponibilizar **Source** como representação textual da mesma estrutura, em modo somente leitura. A proposta interpreta “atributos/source” como duas visualizações da estrutura.
- Limitar a entrega à consulta da estrutura. Edição, Rules, Events e formulários ficam para etapas posteriores.

## Capabilities

### New Capabilities

- `transaction-structure-view` cobre a consulta da estrutura de uma Transaction na KB ativa.

### Modified Capabilities

## Impact

Área de trabalho React, Monaco, sessão Rust e integração MCP. O aceite da etapa 2 do roadmap inclui uma Transaction simples e outra multinível em uma KB de teste no Windows.
