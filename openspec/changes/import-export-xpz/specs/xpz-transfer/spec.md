# Importação e exportação de XPZ

## Purpose

Receber e compartilhar objetos por XPZ ainda exige outra interface. O fluxo integra a etapa 4 do roadmap sem perder a identidade da KB nem os rascunhos abertos.

## ADDED Requirements

### Requirement: Identificar destino de importação

O GX Studio SHALL identificar o XPZ local, a KB e o ambiente antes de executar importação e o núcleo SHALL impedir operações incompatíveis.

#### Scenario: Arquivo selecionado

- **WHEN** o usuário solicita importar um XPZ válido
- **THEN** a interface apresenta arquivo, KB e ambiente de destino antes da execução

#### Scenario: Arquivo inválido

- **WHEN** o arquivo selecionado é inválido ou ilegível
- **THEN** a IDE informa o erro e não apresenta a importação como concluída

#### Scenario: Seletor cancelado

- **WHEN** o usuário cancela a seleção do arquivo
- **THEN** nenhuma importação é enviada

### Requirement: Refletir resultado confirmado

O GX Studio SHALL atualizar os objetos após importação confirmada e preservar rascunhos existentes.

#### Scenario: Objeto com rascunho alterado

- **WHEN** a importação muda um objeto com rascunho aberto
- **THEN** a IDE mantém o rascunho e oferece revisão contra o conteúdo atual da KB

#### Scenario: Falha parcial

- **WHEN** o backend informa importação parcialmente aplicada
- **THEN** a IDE mostra o resultado parcial e atualiza os dados confirmados sem afirmar rollback

### Requirement: Tratar interrupção sem repetição

O núcleo SHALL manter o vínculo da importação à KB de origem e SHALL impedir repetição automática quando o resultado for indeterminado.

#### Scenario: Desconexão durante importação

- **WHEN** a conexão é perdida antes da confirmação final
- **THEN** a IDE preserva o contexto e exige consulta ou reconciliação antes de nova tentativa

#### Scenario: Troca de sessão

- **WHEN** o usuário tenta trocar a KB durante importação ativa
- **THEN** a IDE bloqueia a troca para preservar o vínculo da operação

### Requirement: Exportar para arquivo confirmado

O GX Studio SHALL exportar os objetos identificados da KB para o destino escolhido e confirmar o arquivo final antes de informar sucesso.

#### Scenario: Exportação válida

- **WHEN** o backend conclui a exportação e o arquivo final é confirmado
- **THEN** a IDE apresenta o caminho do XPZ que pode ser reimportado

#### Scenario: Destino existente

- **WHEN** o usuário escolhe um arquivo que já existe
- **THEN** a substituição só ocorre após decisão explícita

#### Scenario: Exportação interrompida

- **WHEN** a geração do arquivo é interrompida
- **THEN** um arquivo parcial não é apresentado como exportação concluída

#### Scenario: Rascunhos locais

- **WHEN** os objetos selecionados têm alterações locais não salvas
- **THEN** a IDE informa que a exportação usa as versões confirmadas da KB
