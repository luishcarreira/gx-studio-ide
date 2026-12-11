# GX Studio

IDE desktop leve em desenvolvimento para equipes que usam GeneXus 18 no backend e trabalham com agentes de código. O GX Studio concentra a navegação, edição, importação de XPZ e acompanhamento de builds. O GeneXus continua responsável pela Knowledge Base (KB), pela geração de código e pelo modelo de dados.

A primeira versão tem Windows como plataforma-alvo, Rust no núcleo da aplicação e Genexus18MCP como integração com o GeneXus.

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [PRD.md](PRD.md) | Objetivos, escopo da v0.1.0 e critérios de aceite do produto |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Responsabilidades da IDE, do MCP e do GeneXus |
| [ROADMAP.md](ROADMAP.md) | Ordem de entrega e verificações por etapa |
| [AGENTS.md](AGENTS.md) | Instruções para Codex, Claude Code e Gemini |

A primeira entrega implementa conexão com uma KB, navegação por módulos, busca e leitura do Source de Procedures. Consulte o [contrato da integração](docs/MCP.md) para ver a referência usada e o roteiro de aceite com uma KB real.

Com Genexus18MCP 4.8.0, **Nova Procedure** cria um objeto na raiz da KB ativa. Abra uma Procedure, edite o Source e use **Salvar** ou `Ctrl+S`. Quando a KB mudou desde a leitura, o editor mantém o rascunho e mostra o Source atual para revisão. Consulte os resultados e as pendências do aceite em uma KB de teste no Windows no [contrato da integração](docs/MCP.md).

## Executar no Windows

1. Tenha GeneXus 18, a KB de teste e o Genexus18MCP instalados. O Gateway instalado precisa ter `worker/GxMcp.Worker.exe` ao lado.
2. Prepare Rust estável, Node.js 22.12+ ou 24 LTS e os [pré-requisitos Windows do Tauri](https://v2.tauri.app/start/prerequisites/).
3. Na raiz do projeto, execute `npm ci` e `npm run tauri dev`.
4. Em **Conexão com GeneXus**, informe os caminhos do Gateway, da instalação GeneXus e da pasta da KB. Selecione **Abrir KB**.

Para verificar o frontend, execute `npm run build`. Para executar os testes de contrato por stdio com o Gateway simulado e sem WebView, execute `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` com Node.js disponível no PATH.

## Referências

- [Proposta IDE GeneXus Rust](chatgpt-conversation://6b1975f7-2760-83e9-ab27-24dd06caad67)
- [Genexus18MCP](https://github.com/lennix1337/Genexus18MCP)
