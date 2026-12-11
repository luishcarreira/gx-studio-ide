# Proposal

## Why

O botão **Nova Procedure** recebeu `CreateObjectFailed` no teste desktop. A criação direta pelo MCP já funcionou, mas o fluxo diário depende de confirmar criação e edição na mesma sessão do GX Studio.

## What Changes

- Diagnosticar a falha na combinação GeneXus 18 U14 e Genexus18MCP 4.8.0 e corrigir a causa demonstrada.
- Confirmar a identidade da Procedure e ler seu Source antes de abrir a aba. Mostrar ao usuário quando o resultado da criação ficar indeterminado.
- Validar no Windows o ciclo de criação, edição, salvamento e releitura em uma KB de teste.

## Capabilities

### New Capabilities

- `procedure-authoring` cobre a confirmação de criação e gravação de Source pela IDE.

### Modified Capabilities

## Impact

Área de trabalho React, sessão Rust, adaptador MCP e testes de contrato. O aceite usa uma KB de teste dedicada e atualiza o registro em `docs/MCP.md`.
