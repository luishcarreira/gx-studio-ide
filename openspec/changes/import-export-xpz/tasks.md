# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Confirmar contrato XPZ, acesso a arquivos, afetados, estados parciais e reconciliação na revisão MCP; documentar a política de operações compartilhada com build.
- [ ] 1.2 Implementar importação e exportação no Rust com sessão e arquivos validados; cobrir falhas parciais, arquivo inválido, destino existente, interrupção e concorrência.

## 2. Interface e integração

- [ ] 2.1 Implementar seletores e apresentação do destino, seleção de objetos e estados completos, parciais e indeterminados.
- [ ] 2.2 Atualizar explorador e abas após operação sem perder rascunhos; verificar cancelamento de seletor e substituição explícita de arquivo.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Importar XPZ válido e inválido, importar sobre objeto com rascunho, exportar e reimportar em KB dedicada; exercitar interrupção e resultado parcial quando disponíveis.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
