# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Definir identidade canônica, esquema JSON versionado, gravação atômica e tratamento de arquivos inválidos no Rust; documentar em ARCHITECTURE.md.
- [ ] 1.2 Implementar checkpoint, restauração, descarte e atualização após confirmação, verificando falha de disco, encerramento, isolamento por KB/ambiente e edição posterior ao envio.

## 2. Interface e integração

- [ ] 2.1 Exibir checkpoints pendentes ou falhos e oferecer recuperação de rascunhos e posições por identidade confirmada.
- [ ] 2.2 Adicionar comparação visual e decisões de manter/descartar; verificar que nenhuma ação de recuperação envia escrita implícita.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Reiniciar a IDE com rascunho persistido, mudar o objeto por outro cliente e recuperar com comparação; exercitar descarte, falha de salvamento e objeto removido.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
