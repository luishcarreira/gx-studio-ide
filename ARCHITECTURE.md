# Arquitetura do GX Studio

A base proposta é um aplicativo independente para Windows. O desktop usa Tauri 2 com React e TypeScript, o editor usa Monaco e o núcleo em Rust integra a IDE ao GeneXus por meio do Genexus18MCP. Na primeira entrega, as preferências são gravadas em JSON no diretório de configuração do aplicativo. SQLite fica reservado para um futuro índice persistente ou histórico local.

```mermaid
flowchart LR
    UI["Desktop · Tauri, React e Monaco"] --> Core["Núcleo Rust"]
    Core --> Local["Preferências locais em JSON"]
    Core --> MCP["Genexus18MCP"]
    Core --> CLI["Terminal · Codex, Claude Code e Gemini CLI"]
    CLI -. "MCP configurado por agente" .-> MCP
    MCP --> SDK["Worker do SDK GeneXus"]
    SDK --> KB["Knowledge Base"]
```

## Responsabilidades

O núcleo grava os caminhos das instalações e até dez KBs recentes em `preferences.json`. Cada entrada guarda os caminhos usados na última abertura confirmada da KB. O histórico pode ser usado na tela de abertura após reiniciar a IDE.

- **Interface desktop** apresenta a KB e o ambiente ativos, o explorador, o editor, a inspeção de objetos, o terminal e a saída de build. Exibe o estado de operações em andamento e falhas acionáveis.
- **Núcleo Rust** gerencia a sessão, aplica as regras para operações na KB e coordena o editor, o build e os processos dos agentes. Comandos da interface chamam o MCP diretamente pelo núcleo, sem depender de um LLM.
- **Integração MCP** traduz operações da IDE para o contrato da versão fixada do Genexus18MCP. O MCP roda como dependência externa do GX Studio. O [contrato de leitura](docs/MCP.md) registra as ferramentas e o transporte usados. A primeira versão suportada será fixada após o aceite com uma instalação real.
- **GeneXus** mantém a KB como fonte de verdade e executa as operações de geração e build. O SDK tradicional é a base inicial. O motor experimental `gx-engine` é uma opção para avaliação futura. [Genexus18MCP](https://github.com/lennix1337/Genexus18MCP)

## Sessão, edição e concorrência

Toda operação deve carregar a identidade da KB e do ambiente a que pertence. Ao trocar a sessão, a IDE deve associar respostas pendentes à sessão de origem e preservar alterações locais ainda não salvas.

Cada aba do editor associa a identidade do objeto à parte exibida. A IDE carrega essas partes sob demanda e considera o salvamento concluído quando o MCP confirma a gravação. O cache é descartável e deve ser atualizado após alterações conhecidas.

O editor deve verificar se a base do rascunho mudou antes de gravar. Se houver divergência, preservar o rascunho e apresentar o conteúdo remoto para revisão. A garantia contra gravações concorrentes depende de o MCP ou o SDK oferecerem uma precondição aplicada no momento da escrita. Uma leitura imediatamente anterior ao salvamento detecta divergências já ocorridas e ainda deixa uma janela de corrida. A validação com agentes e outros clientes deve registrar essa limitação e definir um fluxo de escrita compatível com as garantias da versão usada.

## Build e XPZ

O build é assíncrono. O núcleo associa cada execução à KB, ao ambiente e ao alvo, entrega os logs conforme o mecanismo oferecido pelo MCP e só registra sucesso mediante confirmação do backend. Uma desconexão pode deixar o estado da operação indeterminado. Antes de oferecer nova execução, consultar o estado anterior quando o MCP disponibilizar essa informação.

A importação de XPZ identifica o arquivo, a KB e o ambiente de destino antes da execução. A IDE deve atualizar os objetos afetados após a operação e apresentar o resultado reportado pelo backend, incluindo falhas parciais quando informadas. A exportação grava no destino escolhido pelo usuário.

## Agentes

O terminal inicia as CLIs instaladas pelo usuário e aproveita a autenticação de cada uma. A configuração do MCP deve identificar a mesma KB selecionada no aplicativo. A viabilidade do modo `shared-host` e seus efeitos sobre sessão e concorrência serão verificados na versão fixada. O espelhamento de objetos no filesystem fica para uma decisão posterior, pois introduz sincronização e conflitos próprios. [Genexus18MCP e Nexus-IDE](https://github.com/lennix1337/Genexus18MCP/tree/main/src/nexus-ide)

## Decisões propostas para as próximas entregas

Estas decisões estão descritas nos [designs OpenSpec](ROADMAP.md#propostas-das-próximas-etapas) e ainda dependem de implementação e aceite:

- **Inspeção e partes:** consultas sob demanda no núcleo Rust, modelos vinculados à sessão, objeto e parte e normalização MCP no adaptador. Novas partes começam em leitura; o histórico de navegação vive na sessão.
- **Rascunhos:** checkpoints JSON versionados e atômicos no diretório de dados do aplicativo, identificados por KB, ambiente, objeto e parte, com base e token. Recuperar exige releitura; checkpoint inválido não é apagado silenciosamente. O último checkpoint confirmado define a garantia após interrupção inesperada. A confirmação de escrita na KB não pode apagar edições locais posteriores ao texto enviado.
- **Operações:** build e importação XPZ compartilham controle Rust de concorrência, identidade e estado. Uma operação ativa impede troca de KB e operações incompatíveis. Estado indeterminado exige consulta ou reconciliação explícita antes de repetição; a desconexão não prova falha nem autoriza repetição automática.
- **Terminal:** o modo isolado já apresentou `BusyReject` com dois Workers. Antes de habilitar o fluxo, validar compartilhamento ou transferência explícita de acesso exclusivo. Cada terminal conserva seu contexto de origem; a troca de KB da interface não redireciona a CLI. A IDE gerencia apenas seus próprios processos e configurações temporárias.
- **Busca por conteúdo:** priorizar capacidade remota confirmada, com cobertura explícita, respostas isoladas por consulta e invalidação após alterações conhecidas. A ausência de suporte bloqueia esse recorte até nova decisão; não introduz SQLite ou varredura integral automaticamente.
