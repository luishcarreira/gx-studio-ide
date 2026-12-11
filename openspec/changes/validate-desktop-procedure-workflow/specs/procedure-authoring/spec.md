# Spec Delta

## Purpose

Permitir que o desenvolvedor crie Procedures e edite seu Source no GX Studio com resultados confirmados pela KB ativa.

## ADDED Requirements

### Requirement: Criação confirmada de Procedure

O GX Studio SHALL confirmar a identidade da Procedure na raiz da KB ativa e conseguir ler seu Source antes de sinalizar que a criação foi concluída e abrir a aba.

#### Scenario: Criação pela interface

- **WHEN** o usuário cria uma Procedure com nome válido e disponível em uma sessão compatível
- **THEN** a IDE abre o Source do objeto confirmado na KB ativa

#### Scenario: Resultado indeterminado

- **WHEN** o backend pode ter criado o objeto e a IDE perde a confirmação
- **THEN** a IDE informa que o resultado é indeterminado e orienta consultar a KB antes de tentar novamente

### Requirement: Gravação confirmada de Source

A IDE SHALL confirmar o salvamento após receber a confirmação do backend e reler o Source gravado. Ao detectar divergência da base de edição, SHALL preservar o rascunho e mostrar a versão da KB para revisão.

#### Scenario: Releitura da alteração

- **WHEN** o usuário salva o Source de uma Procedure criada no desktop e reabre o objeto
- **THEN** o Source lido da KB contém a alteração confirmada

#### Scenario: Rascunho obsoleto

- **WHEN** o Source foi alterado na KB desde a leitura que originou o rascunho
- **THEN** a IDE preserva o rascunho, apresenta a versão vigente e evita sobrescrever a alteração
