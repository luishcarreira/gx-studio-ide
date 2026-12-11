# Barra de título da janela principal

## Purpose

Oferecer uma barra de título com a identidade visual do GX Studio e controles acessíveis para a janela principal no Windows.

## ADDED Requirements

### Requirement: Barra de título própria

A janela principal SHALL exibir uma única barra de título com o nome GX Studio e controles de janela desde a tela de conexão até a área de trabalho.

#### Scenario: Abertura e conexão
- **WHEN** o usuário abre o GX Studio e depois entra na área de trabalho
- **THEN** a barra de título permanece visível e os controles cabem nas dimensões mínimas da janela em ambas as telas.

### Requirement: Operações da janela

A barra SHALL permitir minimizar, maximizar, restaurar e solicitar o fechamento pelo fluxo normal da janela. Os controles SHALL ter foco visível, nome acessível e acionamento por teclado.

#### Scenario: Maximização por comando do sistema
- **WHEN** o usuário maximiza a janela por duplo clique ou por um comando do Windows
- **THEN** o botão da barra passa a oferecer a ação Restaurar.

#### Scenario: Fechamento pelo teclado
- **WHEN** o usuário aciona o botão Fechar pelo teclado
- **THEN** o aplicativo segue o mesmo fluxo de fechamento usado por Alt+F4.

#### Scenario: Minimização
- **WHEN** o usuário aciona Minimizar
- **THEN** o Windows minimiza a janela e permite reativá-la pela barra de tarefas.

### Requirement: Arraste e redimensionamento

A janela SHALL poder ser movida pela área livre da barra de título e redimensionada pelas bordas.

#### Scenario: Uso do mouse na barra
- **WHEN** o usuário arrasta a área livre ou redimensiona a janela pelas bordas
- **THEN** o Windows move ou redimensiona a janela, respeitando o tamanho mínimo.

#### Scenario: Interação com botão
- **WHEN** o usuário clica em um controle da barra
- **THEN** a ação do botão é executada sem iniciar o arraste da janela.
