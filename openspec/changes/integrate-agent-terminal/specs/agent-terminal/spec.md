# Terminal integrado com contexto da KB

## Purpose

Codex, Claude Code e Gemini CLI fazem parte do fluxo pretendido, mas ainda não podem ser usados no terminal da IDE com identidade de KB explícita e controle do ciclo de vida.

## ADDED Requirements

### Requirement: Executar CLIs instaladas

O GX Studio SHALL iniciar Codex, Claude Code e Gemini CLI instaladas pelo usuário, reaproveitando sua autenticação existente.

#### Scenario: CLI disponível

- **WHEN** o usuário inicia uma CLI instalada
- **THEN** o terminal permite interação com o processo sem solicitar cópia das credenciais para o GX Studio

#### Scenario: CLI ausente

- **WHEN** a CLI solicitada não está disponível
- **THEN** a interface informa como configurar seu executável sem iniciar outro programa por suposição

### Requirement: Vincular terminal ao contexto de origem

O núcleo Rust SHALL identificar KB e ambiente do terminal e SHALL usar uma estratégia de acesso MCP validada.

#### Scenario: Consulta pelo agente

- **WHEN** uma CLI configurada consulta um objeto
- **THEN** a consulta alcança a KB e ambiente apresentados no contexto do terminal

#### Scenario: Acesso exclusivo

- **WHEN** o MCP não permite o desktop e a CLI ao mesmo tempo
- **THEN** a IDE oferece transferência explícita de acesso e não abre Workers concorrentes incompatíveis

#### Scenario: Troca de KB

- **WHEN** o usuário muda a KB da interface com terminal aberto
- **THEN** o terminal mantém seu contexto identificado e não é redirecionado silenciosamente

### Requirement: Reconciliar alterações do agente

O GX Studio SHALL permitir atualizar objetos após ações do agente e SHALL preservar rascunhos conflitantes.

#### Scenario: Agente modifica objeto aberto

- **WHEN** a atualização manual confirma mudança no objeto com rascunho
- **THEN** a IDE apresenta o conteúdo remoto para revisão sem apagar o texto local

### Requirement: Controlar recursos do terminal

O núcleo Rust SHALL encerrar os processos e configurações temporárias que criou sem modificar credenciais ou configurações globais de outros clientes.

#### Scenario: Encerrar terminal

- **WHEN** o usuário fecha o terminal iniciado pela IDE
- **THEN** os processos sob sua responsabilidade são encerrados e os recursos de acesso são liberados

#### Scenario: Configuração existente

- **WHEN** o usuário já possui configuração MCP global
- **THEN** a preparação e remoção do terminal preservam esse arquivo
