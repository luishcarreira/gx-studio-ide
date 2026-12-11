# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Confirmar ferramentas, esquemas, direções e paginação no MCP fixado e registrar exemplos sanitizados em docs/MCP.md.
- [ ] 1.2 Adicionar comandos de metadados e relações no Rust com identidade, sessão e normalização; exercitar homônimos, paginação, ausência de suporte e sessão obsoleta no Gateway simulado.

## 2. Interface e integração

- [ ] 2.1 Implementar o inspetor e abertura de dependências com estados distintos de vazio, indisponibilidade e erro.
- [ ] 2.2 Implementar voltar/avançar preservando partes, posições e rascunhos; verificar descarte de respostas e navegação por teclado.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Comparar propriedades e relações de Procedure e Transaction na KB de teste; abrir homônimos e voltar a uma Procedure com rascunho.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
