# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Confirmar contrato de build, estado, logs e concorrência no MCP fixado; registrar limites e decidir política de reconciliação em ARCHITECTURE.md.
- [ ] 1.2 Implementar registro assíncrono de operações no Rust e cobertura de sucesso, erro, desconexão, duplicidade, sessão e operações incompatíveis com Gateway simulado.

## 2. Interface e integração

- [ ] 2.1 Implementar ações de build e painel de saída com KB, ambiente, alvo e estados reais; limitar memória do painel.
- [ ] 2.2 Verificar decisão sobre rascunhos, navegação durante execução, diagnósticos, bloqueio de troca e reconciliação.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Executar build de objeto, Build All e Rebuild All, incluindo sucesso e erro conhecido; interromper a conexão durante build e verificar reconciliação na KB de teste.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
