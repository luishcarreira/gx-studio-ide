# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Validar a estratégia de compartilhamento ou transferência exclusiva no MCP fixado e a configuração por processo nas versões instaladas das CLIs; registrar resultados sanitizados.
- [ ] 1.2 Consultar Context7 para terminal/PTY e APIs escolhidas; implementar gerenciamento Rust de processos, contexto, permissões e limpeza, com testes de isolamento e encerramento.

## 2. Interface e integração

- [ ] 2.1 Adicionar terminal com seleção de CLI, contexto visível e indicação de acesso exclusivo ou compartilhado validado.
- [ ] 2.2 Implementar atualização manual e fluxo de troca de KB sem redirecionar CLI nem perder rascunhos; verificar limites do buffer e navegação por teclado.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Iniciar cada uma das três CLIs no Windows, consultar objeto da KB alvo, fazer alteração em KB dedicada, atualizar a IDE e revisar conflito; verificar CLI ausente, troca de KB e encerramento de processos.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
