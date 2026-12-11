# Tasks

## 1. Contrato e núcleo

- [ ] 1.1 Verificar busca de conteúdo, filtros, partes, paginação, posições e custo no MCP fixado; registrar a decisão de viabilidade antes da implementação.
- [ ] 1.2 Implementar a consulta suportada e normalização no Rust com isolamento por sessão e solicitação; testar limites, índice indisponível, paginação e respostas obsoletas.

## 2. Interface e integração

- [ ] 2.1 Criar painel de busca com filtros, cobertura, trechos e navegação por ocorrência nas partes suportadas.
- [ ] 2.2 Verificar releitura e localização, rascunhos preservados, invalidação após alterações e cancelamento sem mistura de resultados.

## 3. Verificação e aceite

- [ ] 3.1 Executar `npm run build` e `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` para as alterações implementadas, além da compilação desktop quando aplicável.
- [ ] 3.2 Buscar trechos em módulos distintos na KB dedicada, abrir ocorrências, alterar conteúdo e repetir; registrar cobertura, tamanho da KB, latência e limites sem confundir com a meta do índice local.
- [ ] 3.3 Atualizar os documentos responsáveis indicados no design; registrar upgrade GeneXus, versão e revisão do MCP, fluxo e resultado em `docs/MCP.md`, distinguindo aceite nativo de simulação e deixando pendências Windows explícitas.
