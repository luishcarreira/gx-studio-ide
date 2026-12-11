# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Confirmar a matriz tipo/parte, payloads, codificação e limites no pacote MCP fixado; registrar em docs/MCP.md.
- [ ] 1.2 Implementar leitura por parte no Rust sem ampliar comandos de escrita e cobrir vazio, formato estruturado, paginação, truncamento e sessão obsoleta no Gateway simulado.

## 2. Interface e integração

- [ ] 2.1 Adicionar seletor de partes e visualizações somente leitura com posição independente.
- [ ] 2.2 Verificar Ctrl+S, preservação de Source, seleção/cópia, homônimos e descarte após fechamento ou troca de sessão.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Comparar cada combinação suportada com o GeneXus na KB de teste e alternar as partes mantendo um rascunho de Source.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
