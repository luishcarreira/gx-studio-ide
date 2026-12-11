# Barra de título do GX Studio no Windows

## Why

A janela usa a barra de título padrão do Windows acima da interface do GX Studio. Uma barra própria permite aplicar a identidade visual da IDE desde a tela de conexão.

## What Changes

- Adicionar uma barra de título com o nome GX Studio e controles de minimizar, maximizar, restaurar e fechar.
- Manter o arraste, o duplo clique, o redimensionamento e o fechamento pelo fluxo normal da janela.
- Registrar o comportamento do Snap Layouts durante a validação no Windows 11.

## Capabilities

### New Capabilities

- `desktop-window-titlebar` cobre a apresentação e a operação da janela principal do GX Studio.

### Modified Capabilities

## Impact

A mudança afeta o contêiner React, o CSS, a configuração da janela e as permissões do Tauri. A proposta usa a dependência `@tauri-apps/api` já instalada. A revisão de documentação deve atualizar a decisão sobre a barra nativa no plano da interface e registrar o aceite na etapa de validação do roadmap.
