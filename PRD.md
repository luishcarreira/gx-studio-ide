# GX Studio — requisitos da v0.1.0

## Objetivo

Reduzir a dependência da interface tradicional do GeneXus no trabalho diário com o backend. Um desenvolvedor deve conseguir abrir uma KB, localizar um objeto, ler ou alterar seu conteúdo, executar um build e importar um XPZ na mesma sessão de trabalho. Codex, Claude Code e Gemini CLI fazem parte desse fluxo como ferramentas que o desenvolvedor já usa.

## Escopo e critérios de aceite

| Área | O que a v0.1.0 deve permitir | Critério de aceite |
| --- | --- | --- |
| Configuração | Selecionar a instalação do GeneXus 18, o executável do MCP e a pasta da KB com seletores nativos, escolher o ambiente, salvar caminhos das instalações e reabrir projetos recentes | Abrir uma KB de teste no ambiente escolhido, identificar falhas de conexão ou incompatibilidades na interface e reabrir a KB pelo histórico após reiniciar a IDE |
| Explorador | Expandir módulos e submódulos em uma árvore redimensionável e localizar objetos com busca rápida | Abrir um objeto pela árvore ou com `Ctrl+P` e distinguir homônimos pelo módulo e tipo |
| Editor | Trabalhar com vários objetos em abas e criar, visualizar, editar e salvar as partes suportadas pelo tipo, como Source, Rules, Events e Variables | Alternar entre abas preservando a posição de leitura, criar uma Procedure, salvar uma alteração e confirmar a persistência em uma releitura da KB |
| Inspetor | Consultar propriedades, atributos, tabelas, estruturas e dependências disponíveis para o objeto | Inspecionar os metadados retornados pelo GeneXus e abrir uma dependência identificada |
| Build | Executar build de objeto, Build All e Rebuild All e acompanhar a saída | Ver o alvo e o ambiente, acompanhar os logs e distinguir sucesso, falha e perda de conexão enquanto a interface continua utilizável |
| XPZ | Importar e exportar objetos em arquivos locais | Importar um XPZ de teste na KB selecionada, atualizar o explorador e exportar um objeto que possa ser reimportado em uma KB de teste |
| Agent coding | Executar Codex, Claude Code e Gemini CLI em um terminal integrado, com contexto da KB por MCP quando configurado | Iniciar cada CLI com sua autenticação existente e consultar um objeto da KB por meio da configuração MCP correspondente |

No editor, os arquivos apresentados ao usuário representam partes dos objetos da KB. A edição pelo terminal depende da capacidade do agente de usar o MCP. Um diretório espelho para agentes que dependem do sistema de arquivos é uma evolução possível.

## Recortes planejados e evoluções propostas

As [propostas OpenSpec do roadmap](ROADMAP.md#propostas-das-próximas-etapas) detalham entregas futuras; seus critérios ainda não representam funcionalidades aceitas.

- **Partes adicionais:** a primeira entrega de Rules, Events e Variables será somente leitura, nas combinações tipo/parte confirmadas no MCP. A edição atual de Source de Procedure permanece independente. A escrita nas demais partes continua no objetivo da v0.1.0 e requer um recorte posterior com contrato e aceite próprios.
- **Navegação:** o inspetor proposto inclui voltar e avançar na sessão, preservando posição e rascunhos ao seguir uma dependência.
- **Recuperação:** propõe-se recuperar o último checkpoint confirmado após reinício, reler a KB e comparar divergências antes de salvar. A recuperação não grava automaticamente na KB.
- **Busca por conteúdo:** propõe-se localizar texto literal nas partes suportadas, indicar cobertura e abrir ocorrências verificadas. A viabilidade depende da busca oferecida pelo MCP; um índice persistente próprio exige decisão separada. Sua latência deve ser medida separadamente da meta de pesquisa no índice local.

Histórico de navegação, recuperação após reinício e busca por conteúdo são expansões planejadas, sem inclusão automática no aceite obrigatório da v0.1.0. Os critérios detalhados estão nos respectivos deltas OpenSpec.

## Metas iniciais de desempenho

| Indicador | Meta |
| --- | --- |
| Inicialização a frio até a janela aceitar interação | Até 2 s |
| Memória da IDE em repouso, incluindo processos do WebView associados | Até 200 MB |
| Abertura de objeto em cache até o conteúdo aparecer | Até 100 ms |
| Pesquisa no índice local até a exibição dos resultados | Até 200 ms |
| Carregamento da KB | Sob demanda |
| Navegação durante um build | Interface responsiva |

As metas vieram da proposta anterior. A medição deve registrar a máquina Windows, as versões da IDE e do GeneXus, o tamanho da KB e a quantidade de execuções. Reportar o consumo do worker GeneXus e dos agentes separadamente.

## Fora do escopo da v0.1.0

Designers visuais web e mobile, marketplace de extensões, agente de IA próprio, compilador GeneXus próprio, debugger avançado e integração nativa com GXServer. Operações explícitas de reorganização de banco ficam fora do fluxo da primeira versão.

A licença MIT do GX Studio é uma proposta pendente de confirmação.
