# Recuperação de rascunhos e comparação visual

## Purpose

Rascunhos atuais permanecem em memória durante a execução, mas se perdem ao encerrar o aplicativo. A revisão de conflito apresenta texto remoto sem uma comparação visual lado a lado.

## ADDED Requirements

### Requirement: Persistir checkpoints no núcleo

O núcleo Rust SHALL persistir atomicamente rascunhos com base, token e identidade de KB, ambiente, objeto e parte e SHALL informar falhas de persistência.

#### Scenario: Reinício normal

- **WHEN** o último checkpoint de um rascunho foi confirmado e o aplicativo é reiniciado
- **THEN** a IDE oferece recuperar esse conteúdo na KB e ambiente correspondentes

#### Scenario: Interrupção inesperada

- **WHEN** o processo termina antes de um novo checkpoint ser confirmado
- **THEN** a recuperação usa o último checkpoint válido e não apresenta alterações não confirmadas como persistidas

#### Scenario: Arquivo inválido

- **WHEN** um checkpoint não pode ser lido
- **THEN** a IDE informa o problema, preserva o arquivo e permite abrir a KB

### Requirement: Revalidar a base na recuperação

O GX Studio SHALL reler o objeto e comparar a base persistida com a KB antes de permitir salvamento do rascunho recuperado.

#### Scenario: Mudança por outro cliente

- **WHEN** a KB contém uma versão diferente da base persistida
- **THEN** a IDE apresenta rascunho e versão remota para revisão sem sobrescrever nenhuma delas

#### Scenario: Objeto não resolvido

- **WHEN** a identidade original não pode ser confirmada na KB aberta
- **THEN** o rascunho permanece recuperável e não é aplicado por coincidência de nome

### Requirement: Comparar sem escrita implícita

O GX Studio SHALL oferecer comparação visual entre rascunho e KB e SHALL exigir ação explícita para descartar ou salvar.

#### Scenario: Manter rascunho

- **WHEN** o usuário mantém seu texto após comparar com a KB
- **THEN** o editor conserva o texto e atualiza a base de revisão sem enviar gravação automática

#### Scenario: Descartar rascunho

- **WHEN** o usuário descarta explicitamente o rascunho
- **THEN** a cópia persistida correspondente é removida e o conteúdo confirmado da KB permanece disponível

### Requirement: Conservar rascunhos durante falhas

O núcleo SHALL manter a cópia recuperável até escrita confirmada ou descarte explícito e SHALL preservar edições locais posteriores ao texto enviado.

#### Scenario: Salvamento não confirmado

- **WHEN** a escrita ou releitura final falha
- **THEN** o rascunho continua recuperável e o estado não é apresentado como salvo

#### Scenario: Confirmação de escrita

- **WHEN** o backend e a releitura confirmam o texto enviado e não há edição posterior
- **THEN** a base é atualizada e o checkpoint sujo correspondente é removido
