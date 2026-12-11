# Plano de evolução da interface do GX Studio

O GX Studio já abre a KB e exibe o Source de uma Procedure, mas a interface ainda funciona como um navegador de objetos com uma única área de leitura. A próxima entrega deve permitir localizar, abrir, comparar e retomar vários objetos na mesma sessão, usando mouse ou teclado.

## Redesign da área de trabalho

No Windows, a barra de título do GX Studio aparece na tela de conexão e na área de trabalho. A área de trabalho contém uma barra de trabalho de 40 px e uma barra de status de 24 px. A paleta grafite com verde menta é compartilhada com o Monaco. A interface usa Segoe UI, o editor usa Consolas e os ícones locais distinguem os tipos GeneXus por forma e cor.

```text
┌ Explorador · KB / ambiente    Abrir objeto…   Conexão  ┐
├─────────────────┬─────────────────────────────────────┤
│ Nova Procedure  │ [Objeto A ×] [Objeto B ×]           │
│ ▾ Módulo        │ Módulo › Objeto B › Source   Salvar │
│   ▸ Submódulo   │                                     │
│   ◇ Objeto A    │ Editor                              │
│   ◇ Objeto B    │                                     │
├─────────────────┴─────────────────────────────────────┤
│ Conectado                     Somente leitura · Ln/Col │
└───────────────────────────────────────────────────────┘
```

A barra de título usa a API de janela do Tauri para mover, minimizar, maximizar, restaurar e solicitar o fechamento. A configuração específica do Windows desativa as decorações nativas e a sombra para que o Tauri possa oferecer redimensionamento em todo o perímetro. A barra de trabalho mantém as ações da IDE. O explorador é compacto, redimensionável e recolhível. A busca rápida abre por cima do editor e volta ao foco anterior ao fechar. Use divisórias visíveis e fontes legíveis nas dimensões mínimas configuradas.

## Sequência de implementação

| Entrega | Mudança | Aceite no Windows |
| --- | --- | --- |
| 1. Área de trabalho e explorador | Separar o layout e o explorador de `src/main.tsx`. Organizar a árvore por caminhos confirmados pelo MCP. Buscar os filhos ao expandir, com paginação por módulo quando o contrato suportar. Manter seleção, rolagem e expansão ao navegar. Mostrar indexação, vazio e erro no ramo afetado. | Navegar por módulos e submódulos sem depender da ordem da paginação global. Expandir e recolher pelas setas, abrir por Enter, redimensionar o painel e distinguir foco de seleção. |
| 2. Abas e editor | Trocar a seleção única por abas identificadas pela sessão, objeto e parte. Reutilizar um editor Monaco por área visível e um modelo por parte aberta, com URI virtual. Guardar cursor e rolagem por aba. Mostrar módulo e tipo quando houver nomes repetidos. | Abrir duas Procedures, incluindo um par homônimo de uma KB de teste, alternar entre elas, voltar à posição anterior e fechar uma sem perder a outra. Trocar de KB com uma leitura pendente e verificar que ela não aparece na nova sessão. |
| 3. Busca rápida e atalhos | Implementar `Ctrl+P` com a busca paginada do MCP. Mostrar nome, módulo e tipo. Usar setas, Enter e Esc. Reservar `Ctrl+F` à busca no Source e habilitar `Ctrl+W` para fechar a aba ativa dentro do aplicativo. | Abrir uma Procedure por nome sem usar o mouse, distinguir resultados homônimos, fechar a busca com Esc e retomar o foco. Verificar atalhos no Monaco e no explorador. |
| 4. Inspeção e operações | Acrescentar o inspetor quando existirem metadados reais. Adicionar a saída inferior conforme Build e XPZ entrarem, e o terminal na etapa de agentes. Manter cada painel recolhível e habilitar ações conforme a sessão e o contrato do MCP. | Abrir uma dependência pelo inspetor. Navegar durante um build de teste. Distinguir execução em andamento, sucesso confirmado, falha e desconexão. Exercitar XPZ e terminal nos cenários do roadmap. |

As entregas 1–3 são a próxima versão de navegação, ainda somente leitura. A entrega 4 acompanha as etapas já previstas no [roadmap](../ROADMAP.md). A gravação de objetos segue o fluxo de rascunho e conflito da [arquitetura](../ARCHITECTURE.md).

## Decisões técnicas

- **React 19.3.1** mantém o estado visual em componentes por área. Chaves estáveis preservam a identidade das abas e dos ramos enquanto resultados são atualizados. A identidade da sessão define quando limpar esse estado. [Preservação de estado no React](https://react.dev/learn/preserving-and-resetting-state)
- **Monaco 0.55.1** mantém modelos com URI virtual e libera os recursos ao fechar a aba ou sessão. A troca usa `setModel`, `saveViewState` e `restoreViewState`. O contêiner redimensionável aproveita o `automaticLayout` já usado. [Monaco 0.55.1](https://github.com/microsoft/monaco-editor/blob/v0.55.1/README.md) · [API do editor](https://microsoft.github.io/monaco-editor/typedoc/interfaces/editor.IStandaloneCodeEditor.html)
- **Tauri 2** mantém comandos e estado confirmado da KB no núcleo Rust. Para operações longas, identifique eventos por sessão e operação e remova os ouvintes no encerramento. Os atalhos iniciais ficam na janela. O menu nativo pode receber aceleradores quando as ações precisarem dele. [Eventos no Tauri](https://v2.tauri.app/develop/calling-frontend/) · [Menus de janela](https://v2.tauri.app/learn/window-menu/)
- **Genexus18MCP 4.8.0** precisa ser conferido com módulos aninhados, objetos da raiz e homônimos reais. A árvore atual deriva de páginas globais. Antes de prometer listagem por ramo, confirme se o Gateway fornece filhos diretos ou resultados recursivos por prefixo, como identifica o módulo e quais estados devolve durante a indexação. Registre as diferenças em [MCP.md](MCP.md).

## Verificação da entrega

Para o redesign, comparar capturas a 760 × 530 e 1200 × 780, a 100% e 150% de escala. Exercitar foco por teclado, nomes longos e homônimos, estados da busca e da conexão, criação, gravação confirmada por releitura e revisão de conflitos em KB de teste. Comparar as medições com a versão anterior na mesma máquina. O inspetor e o painel inferior entram nas etapas correspondentes do roadmap.

1. Execute `npm run build`, a suíte Rust de contrato com `cargo test --locked --manifest-path src-tauri/Cargo.toml --no-default-features` e o build desktop no Windows.
2. No aplicativo, exercite o fluxo completo com índice frio e aquecido, redimensionamento, teclado, duas abas, reconexão e troca de sessão. Registre as versões e capture uma tela com uma KB de teste sem dados sensíveis.
3. Meça o primeiro carregamento, a abertura em cache, a busca e a memória segundo as metas do [PRD](../PRD.md). Use os resultados para decidir se a árvore precisa de virtualização. Use uma KB de teste para qualquer cenário de gravação.

## Verificação inicial no Windows

Para a barra de título, o build desktop com Tauri 2.13.0 e os seis testes de contrato com Gateway simulado passaram. Na tela de conexão do Windows Server 2025 Standard (build 26100, escala de 100%), a automação confirmou os controles nos tamanhos de 1200 × 780 e 760 × 530, o duplo clique, a sincronização após maximização externa e o fechamento por botão, Enter e Alt+F4. O arraste moveu a janela em um teste isolado, mas os testes com mouse sintético tiveram resultados inconsistentes. O aceite de arraste e redimensionamento com mouse físico, a área de trabalho, a escala de 150% e o Snap Layouts no Windows 11 seguem pendentes.

Para o redesign, o build do frontend, o build desktop de depuração e os cinco testes de contrato com Gateway simulado passaram. O executável criou uma janela no Windows. A comparação visual por escala, os fluxos interativos com GeneXus em uma KB de teste e as medições do PRD seguem pendentes para esta entrega.

Com GeneXus 18 U14 e Genexus18MCP 4.8.0, o executável de depuração abriu a KB, expandiu um ramo pelo teclado, redimensionou o explorador e abriu duas Procedures com `Ctrl+P`. O teste confirmou que `Ctrl+W` fecha a aba ativa e restaura a posição da primeira. O build desktop e os quatro testes de contrato passaram. A comparação visual em larguras diferentes, o par homônimo real e as medições do PRD seguem pendentes.
