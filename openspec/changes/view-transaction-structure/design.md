# Design

## Context

`Workspace.tsx` direciona a leitura de objetos para o fluxo de rascunhos de Procedure. A integração existente em `mcp.rs` fixa `Procedure/Source` e usa o token de versão para salvar. A Transaction precisa de uma leitura vinculada à sessão e à identidade do objeto.

## Goals / Non-Goals

O núcleo entrega ao desktop uma estrutura normalizada e preserva a ordem e a hierarquia da KB. O adaptador Rust concentra a interpretação do payload do Gateway. O fluxo de Transaction é exclusivamente de leitura.

## Decisions

- Usar `genexus_read` com a parte `Structure`, por sessão e por GUID, com caminho como alternativa quando o GUID estiver ausente. O Gateway 4.8.0 emite níveis, atributos ordenados e chaves no texto da estrutura. [Contrato confirmado](../../../docs/MCP.md#leitura-da-estrutura-de-transactions)
- Devolver o texto nativo e o modelo ordenado de níveis e atributos produzido pelo adaptador Rust a partir desse texto. Assim, as duas visualizações usam o mesmo resultado da leitura.
- Reutilizar as abas e os pontos de abertura em `Workspace.tsx`. Carregar a estrutura ao abrir a Transaction e trocar entre Atributos e Source na aba do objeto. Reutilizar Monaco em modo somente leitura para Source, com identidade de modelo vinculada à sessão, ao objeto e à parte. Usar o estado de leitura da aba para nova tentativa e ignorar respostas quando a sessão mudar ou a aba de origem for fechada.

## Risks / Trade-offs

- O Gateway pode limitar o tamanho total da resposta. Se sinalizar truncamento da estrutura, informar indisponibilidade e manter as duas visualizações sem dados parciais.

## Migration Plan

A entrega é uma atualização do desktop sem migração de dados da KB ou de preferências.
