# Leitura de partes adicionais dos objetos

## Purpose

Source de Procedure e Structure de Transaction não cobrem toda a lógica necessária à análise do backend. Rules, Events e Variables precisam de leitura contextual sem ampliar prematuramente as operações de escrita.

## ADDED Requirements

### Requirement: Selecionar apenas partes suportadas

O GX Studio SHALL oferecer as partes legíveis conforme tipo de objeto e contrato confirmado do MCP.

#### Scenario: Parte disponível

- **WHEN** o usuário seleciona uma parte suportada
- **THEN** a IDE consulta a parte do objeto correto e apresenta a representação retornada pela KB

#### Scenario: Parte não suportada

- **WHEN** uma combinação de tipo e parte não tem leitura suportada
- **THEN** a interface informa indisponibilidade sem apresentar uma parte vazia confirmada

### Requirement: Ler sem gravar

As partes adicionais SHALL operar somente em leitura, preservando o salvamento existente de Source de Procedure.

#### Scenario: Atalho de salvamento

- **WHEN** o usuário pressiona Ctrl+S com Rules, Events ou Variables ativa
- **THEN** nenhuma chamada de escrita é enviada para a parte de leitura

#### Scenario: Rascunho em outra parte

- **WHEN** o usuário alterna de Source com alterações para uma parte adicional e retorna
- **THEN** o rascunho e a posição de Source permanecem disponíveis

### Requirement: Distinguir resultados de leitura

O GX Studio SHALL distinguir carregamento, vazio confirmado, falha e conteúdo truncado para cada parte.

#### Scenario: Limite da resposta

- **WHEN** o Gateway retorna truncamento sem continuação suportada
- **THEN** a IDE informa que o conteúdo não está completo

#### Scenario: Repetir leitura

- **WHEN** uma leitura falha e o usuário solicita nova tentativa
- **THEN** a IDE refaz a leitura da mesma identidade e parte na sessão ainda válida

### Requirement: Isolar modelos e respostas

O GX Studio SHALL associar conteúdo e posição à sessão, objeto e parte, descartando respostas obsoletas.

#### Scenario: Homônimos e partes

- **WHEN** o usuário abre partes de objetos homônimos em módulos diferentes
- **THEN** o conteúdo e a posição de cada parte permanecem independentes

#### Scenario: Aba fechada

- **WHEN** uma leitura retorna após fechar a aba ou trocar a sessão
- **THEN** o resultado não reabre a aba nem altera o objeto ativo
