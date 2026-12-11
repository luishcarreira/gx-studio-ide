# Inspetor e navegação por dependências

## Purpose

A árvore e a busca rápida localizam objetos, mas ainda é necessário sair do GX Studio para consultar propriedades e seguir relações entre regras. O inspetor reduz esse custo no fluxo de leitura da KB.

## ADDED Requirements

### Requirement: Consultar metadados do objeto

O GX Studio SHALL consultar sob demanda os metadados de Procedure e Transaction na KB ativa e distinguir propriedades ausentes de falhas de consulta.

#### Scenario: Metadados confirmados

- **WHEN** o usuário abre o inspetor de um objeto
- **THEN** o painel exibe sua identidade, tipo, módulo e as propriedades confirmadas pelo backend

#### Scenario: Falha e nova tentativa

- **WHEN** a consulta de propriedades falha
- **THEN** o painel mostra o estado de falha e oferece nova tentativa sem apagar o rascunho do objeto

### Requirement: Seguir relações por identidade

O GX Studio SHALL identificar a direção e a disponibilidade das relações e abrir cada destino pela identidade correspondente.

#### Scenario: Objetos homônimos

- **WHEN** uma relação aponta para um objeto com nome igual ao de outro módulo
- **THEN** a abertura resolve o destino correto ou solicita uma escolha se a resposta for ambígua

#### Scenario: Direção indisponível

- **WHEN** o backend não suporta a direção solicitada
- **THEN** o painel informa indisponibilidade e não representa a ausência de suporte como ausência de dependências

#### Scenario: Direção vazia

- **WHEN** uma consulta suportada confirma que não há relações
- **THEN** o painel apresenta a lista vazia confirmada

### Requirement: Retomar a navegação

O GX Studio SHALL manter histórico de navegação da sessão preservando posição e rascunhos.

#### Scenario: Voltar e avançar

- **WHEN** o usuário segue uma relação e retorna ao objeto anterior
- **THEN** a aba retoma a parte e posição anteriores e mantém o conteúdo não salvo

### Requirement: Isolar respostas por sessão

O núcleo Rust SHALL rejeitar respostas de inspeção obsoletas e a interface SHALL ignorar resultados de painéis fechados ou substituídos.

#### Scenario: Troca de KB

- **WHEN** uma consulta retorna após a troca de sessão
- **THEN** o resultado não aparece no inspetor da sessão atual
