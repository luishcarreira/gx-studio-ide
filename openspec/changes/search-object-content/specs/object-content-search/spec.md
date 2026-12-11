# Busca por conteúdo dos objetos

## Purpose

A busca por nome não ajuda quando o desenvolvedor conhece apenas um trecho da regra. A busca textual permite localizar ocorrências e abrir o ponto correspondente sem carregar toda a KB na inicialização.

## ADDED Requirements

### Requirement: Pesquisar conteúdo com cobertura explícita

O GX Studio SHALL pesquisar texto literal apenas nas partes e filtros suportados pelo contrato confirmado e SHALL apresentar a cobertura efetiva.

#### Scenario: Ocorrências em módulos distintos

- **WHEN** uma busca suportada encontra o mesmo trecho em objetos de módulos diferentes
- **THEN** a lista apresenta identidades distintas, partes e trechos correspondentes

#### Scenario: Capacidade indisponível

- **WHEN** o MCP não oferece busca de conteúdo adequada
- **THEN** a IDE informa indisponibilidade e não substitui a consulta por busca de nomes ou varredura automática da KB

#### Scenario: Resultado incompleto

- **WHEN** o backend informa indexação ou limite de resultados
- **THEN** a interface sinaliza o estado e não apresenta a contagem como cobertura completa

### Requirement: Abrir ocorrência verificada

O GX Studio SHALL abrir o objeto e parte de uma ocorrência e verificar sua localização na versão lida.

#### Scenario: Localização válida

- **WHEN** a parte relida confirma a posição ou trecho informado
- **THEN** a IDE abre a ocorrência no objeto correto

#### Scenario: Ocorrência desatualizada

- **WHEN** o trecho mudou desde a busca
- **THEN** a IDE informa a mudança e permite atualizar o resultado sem posicionar em uma linha suposta

### Requirement: Separar KB e rascunhos

O GX Studio SHALL identificar resultados como conteúdo confirmado da KB e SHALL preservar rascunhos ao abrir ocorrências.

#### Scenario: Objeto com rascunho

- **WHEN** o usuário abre resultado em parte com alteração local
- **THEN** a IDE preserva o rascunho e informa que a ocorrência foi obtida da KB

#### Scenario: Mudança conhecida

- **WHEN** um salvamento, importação ou atualização do agente altera o conteúdo pesquisado
- **THEN** os resultados afetados são invalidados ou sinalizados como desatualizados

### Requirement: Cancelar e isolar consultas

O núcleo e a interface SHALL descartar respostas de buscas canceladas, substituídas ou de sessões anteriores.

#### Scenario: Nova consulta

- **WHEN** uma resposta antiga chega após iniciar outra busca
- **THEN** apenas os resultados da solicitação atual são exibidos

#### Scenario: Cancelamento

- **WHEN** o usuário cancela uma busca
- **THEN** a IDE para de aceitar seus resultados e só informa cancelamento do backend se ele tiver sido confirmado
