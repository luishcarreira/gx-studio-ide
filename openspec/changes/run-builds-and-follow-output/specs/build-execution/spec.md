# Execução de builds e acompanhamento da saída

## Purpose

A IDE já permite consultar e editar objetos, mas o desenvolvedor ainda depende de outra interface para gerar e acompanhar o backend. Build completa o fluxo da etapa 3 do roadmap.

## ADDED Requirements

### Requirement: Executar no alvo identificado

O núcleo Rust SHALL executar build de objeto, Build All e Rebuild All com KB, ambiente e alvo identificados e verificar operações incompatíveis.

#### Scenario: Build de objeto

- **WHEN** o usuário inicia build de um objeto confirmado na sessão
- **THEN** a IDE exibe a identidade do alvo e executa no ambiente correspondente

#### Scenario: Rascunho aberto

- **WHEN** o pedido de build encontra rascunhos não salvos
- **THEN** a interface oferece salvar com confirmação, usar a versão da KB ou cancelar antes de iniciar

#### Scenario: Operação incompatível

- **WHEN** há build ou importação incompatível em andamento
- **THEN** o núcleo impede iniciar uma nova operação conflitante

### Requirement: Acompanhar sem bloquear navegação

O GX Studio SHALL apresentar saída e andamento conforme o backend e SHALL manter navegação utilizável.

#### Scenario: Build em andamento

- **WHEN** o backend informa execução ativa e fornece saída
- **THEN** o painel atualiza a saída disponível e o usuário continua abrindo objetos

#### Scenario: Diagnóstico sem identidade

- **WHEN** uma mensagem de erro não identifica univocamente um objeto
- **THEN** a IDE preserva a mensagem sem abrir um objeto por suposição

### Requirement: Confirmar resultado terminal

O GX Studio SHALL distinguir sucesso, falha e estado indeterminado usando a confirmação do backend.

#### Scenario: Erro conhecido

- **WHEN** o backend encerra um build com falha
- **THEN** o painel apresenta falha e a saída recebida

#### Scenario: Perda de conexão

- **WHEN** a conexão cai sem resultado terminal
- **THEN** a execução fica indeterminada, preserva o contexto e não é repetida automaticamente

### Requirement: Reconciliar antes de repetir

O núcleo SHALL consultar a execução anterior quando suportado e SHALL impedir repetição cega após resultado indeterminado.

#### Scenario: Reconexão

- **WHEN** a conexão é restabelecida após perda do resultado
- **THEN** a IDE consulta o estado anterior ou informa a impossibilidade de consulta e exige reconciliação explícita antes de nova execução

#### Scenario: Troca de KB durante build

- **WHEN** o usuário tenta trocar de KB com build ativo
- **THEN** a IDE mantém o vínculo da operação e bloqueia a troca até uma condição suportada de término
