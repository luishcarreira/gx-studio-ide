# Estrutura de Transaction

## Purpose

Permitir a consulta da estrutura declarada de uma Transaction na KB ativa, com visualização hierárquica e textual.

## ADDED Requirements

### Requirement: Consultar atributos da Transaction

O GX Studio SHALL abrir a visualização Atributos ao abrir uma Transaction pelo explorador ou pela busca rápida.

#### Scenario: Transaction com níveis

- **WHEN** a leitura de uma Transaction com níveis retorna do backend
- **THEN** a visualização exibe os níveis e atributos na ordem declarada e identifica as chaves conforme a resposta da KB

#### Scenario: Transactions homônimas

- **WHEN** o usuário abre duas Transactions com o mesmo nome em módulos diferentes
- **THEN** cada aba mostra a estrutura do objeto selecionado

### Requirement: Consultar o Source da estrutura

O GX Studio SHALL oferecer uma visualização Source selecionável e copiável da mesma estrutura exibida em Atributos. As duas visualizações SHALL operar somente em leitura.

#### Scenario: Alternar entre Atributos e Source

- **WHEN** o usuário seleciona Source em uma Transaction carregada
- **THEN** a aba mostra o texto correspondente aos mesmos níveis, atributos e chaves, sem comandos de edição ou gravação

### Requirement: Informar o estado da leitura

O GX Studio SHALL distinguir carregamento, estrutura vazia confirmada, leitura indisponível e falha de leitura. A estrutura SHALL pertencer à sessão e ao objeto da aba.

#### Scenario: Falha recuperável

- **WHEN** a leitura falha por um erro recuperável
- **THEN** a aba apresenta a causa disponível e oferece nova tentativa

#### Scenario: Resposta de sessão anterior

- **WHEN** uma leitura retorna após a troca de sessão
- **THEN** a estrutura da sessão anterior permanece fora da sessão ativa
