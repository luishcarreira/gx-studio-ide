# Design

## Context

`src-tauri/tauri.conf.json` declara a janela `main` com tamanho inicial de 1200 × 780 e mínimo de 760 × 530. A capability dessa janela começa com uma lista vazia de permissões. A tela de configuração e a área de trabalho têm cabeçalhos próprios em `src/main.tsx` e `src/Workspace.tsx`. O plano de interface atual prevê decorações nativas. Os lockfiles fixam Tauri e `@tauri-apps/api` em 2.13.0.

## Goals / Non-Goals

- Aplicar a identidade da IDE à barra comum da janela, aproveitando a paleta atual e os recursos do Tauri.
- Limitar a mudança à janela principal. A integração Win32 específica para o menu Snap Layouts fica fora desta entrega inicial.

## Decisions

1. Configurar `decorations: false` para a janela principal no Windows e renderizar a barra em React no contêiner comum de `App`. Usar regiões livres com `data-tauri-drag-region` para arraste e duplo clique. Manter os botões fora dessas regiões. A barra nativa oferece os controles do sistema, enquanto a barra React permite personalizar todo o conteúdo e dispensa uma nova dependência. Os cabeçalhos internos continuam responsáveis pelas ações de configuração e de sessão. [Guia do Tauri](https://v2.tauri.app/learn/window-customization/) · [Tauri 2.13.0](https://docs.rs/tauri/2.13.0/tauri/webview/struct.WebviewWindowBuilder.html#method.decorations)
2. Usar `getCurrentWindow()` com `minimize()`, `toggleMaximize()` e `close()`. Consultar `isMaximized()` no início e em eventos de redimensionamento para manter o botão sincronizado com operações do Windows. Remover o ouvinte ao desmontar a barra. Conceder à janela `main` as permissões específicas dos comandos e dos eventos usados. `close()` permite que o fluxo de solicitação de fechamento seja aplicado. [API Window](https://v2.tauri.app/reference/javascript/api/namespacewindow/) · [Permissões do núcleo](https://v2.tauri.app/reference/acl/core-permissions/)

## Risks / Trade-offs

- O menu Snap Layouts ao passar o mouse sobre Maximizar depende do reconhecimento nativo do botão. Um botão HTML pode perder esse menu. Validar separadamente o menu por mouse, o atalho Win+Z e o encaixe por arraste. A Microsoft documenta `HTMAXBUTTON` como requisito para implementar o reconhecimento em Win32. Se o menu por mouse for decisivo, avaliar a integração nativa em uma proposta própria. [Microsoft Learn](https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-snap-layout-menu)
- A retirada das decorações pode afetar bordas e escalas. Conferir redimensionamento, maximização e controles a 100% e 150% de escala, na área de trabalho e na tela de conexão.
- O Context7 retornou documentação corrente para Tauri, pois a versão 2.13.0 não está indexada. A configuração `decorations` foi conferida na referência Rust versionada. O build e os testes no Windows devem confirmar os comandos e o comportamento com os lockfiles do projeto. [Referência Rust 2.13.0](https://docs.rs/tauri/2.13.0/tauri/webview/struct.WebviewWindowBuilder.html#method.decorations)
