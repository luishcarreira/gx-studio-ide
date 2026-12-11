# Próximas features do GX Studio

Proposta de priorização — 11 de dezembro de 2026.

## Base da revisão

Revisão da `main` remota no commit `a79ae243446811d41f3fd75e0fbb387c1dec1d77`, merge do PR #1. Foram lidos o PRD, a arquitetura, o roadmap, o contrato MCP, as tarefas OpenSpec existentes, a API do frontend, o workspace e o gerenciamento de sessão Rust nessa revisão.

O checkout local está em `8979e4f`, sem alterações locais antes desta proposta. O comando `git pull --ff-only` foi bloqueado pela permissão de somente leitura de `.git`; a comparação via GitHub mostrou dois commits à frente e nenhum atrás. Este documento não significa que o checkout foi atualizado. Antes da implementação, sincronizar e conferir se a revisão remota mudou.

Na criação dos arquivos OpenSpec, ainda em 11 de dezembro, uma nova verificação encontrou o checkout local em `a79ae24`. As propostas foram preparadas sobre essa versão local, sem executar novo pull nesta etapa. Seus links e sua ordem estão no [roadmap](../ROADMAP.md#propostas-das-próximas-etapas).

Este é um backlog proposto. As entregas previstas na v0.1.0 continuam regidas pelo PRD e pelo roadmap. Recuperação após reinício, histórico de navegação e busca por conteúdo são expansões propostas; incorporar seus critérios aos documentos responsáveis quando forem escolhidas para implementação.

## Atualizações encontradas

| Área | O que já existe na main remota | Limite ou aceite pendente |
| --- | --- | --- |
| Abertura de KB | Seletores nativos, instalações salvas e até dez projetos recentes | Seletores e reabertura após reiniciar ainda precisam do aceite completo |
| Navegação | Árvore de módulos e submódulos, painel redimensionável, Ctrl+P e abas | Homônimos reais e fechamento durante leitura seguem pendentes |
| Procedures | Criação na raiz, edição de Source, Ctrl+S, releitura e proteção por versão | Criação pelo desktop apresentou CreateObjectFailed; chamadas diretas posteriores passaram, sem causa demonstrada |
| Conflitos | Preservação do rascunho e apresentação do Source remoto | Rascunhos vivem em memória; dois Workers isolados simultâneos retornaram BusyReject |
| Transactions | Estrutura em Atributos e Source somente leitura, com níveis e chaves | Núcleo exercitado no Gateway real; aceite completo no aplicativo nativo pendente |
| Janela | Barra de título e controles personalizados no Windows | Escalas, dimensões e Snap Layouts ainda têm tarefas de aceite |

Os registros existentes citam GeneXus 18 U14, SDK 18.0.14.187794 e Genexus18MCP 4.8.0. O pacote exercitado referencia `dbf784cdacb7a17b1f6ed4b9873e640aa21e4d51`, enquanto a referência inicial usa `69f5d33eb04ce8fe92d9ad3fd761ccb9d9427e77`. Registrar a combinação efetivamente suportada; a versão nominal 4.8.0 sozinha não resolve essa diferença de revisão.

## Ordem recomendada

| Ordem | Entrega | Benefício principal | Dependência |
| --- | --- | --- | --- |
| 0 | Fechar os aceites existentes | Ter uma base confiável para as próximas entregas | Windows e KB de teste |
| 1 | Inspetor e navegação por dependências | Entender uma regra e seguir seus objetos relacionados | Confirmar metadados e relações disponíveis no MCP fixado |
| 2 | Leitura de Rules, Events e Variables | Acompanhar a lógica além do Source de Procedure | Confirmar partes suportadas por tipo |
| 3 | Recuperação de rascunhos e comparação visual | Retomar trabalho e revisar mudanças de agentes | Persistência e identidade de KB no núcleo Rust |
| 4 | Build com painel de saída | Executar e acompanhar o backend pela IDE | Confirmar execução, logs e estado no MCP |
| 5 | Importação e exportação XPZ | Receber e compartilhar objetos | Confirmar contrato e acesso a arquivos locais |
| 6 | Terminal com agentes e contexto da KB | Trabalhar com Codex, Claude Code e Gemini CLI | Resolver compatibilidade de sessão e compartilhamento do Worker |
| 7 | Busca por conteúdo na KB | Encontrar uma regra sem conhecer o nome do objeto | Validar busca remota ou decidir índice local |

As ordens 1 a 3 formam a próxima entrega recomendada, com foco em visualizar e entender a KB. Build, XPZ e terminal mantêm a sequência já prevista no roadmap. A busca por conteúdo fica após esses fluxos para não introduzir um indexador antes de demonstrar sua necessidade.

## 0. Concluir a base existente

- Reutilizar `validate-desktop-procedure-workflow`; reproduzir a criação pela interface e pela chamada direta com o mesmo ambiente e identificar a causa antes de corrigir.
- Concluir o aceite nativo de `view-transaction-structure` e o aceite Windows de `customize-windows-titlebar`.
- Completar seletores, histórico após reinício, homônimos e encerramento durante leitura; registrar resultados em `docs/MCP.md`.
- Conciliar as tarefas OpenSpec com as evidências. A tarefa 1.1 da barra continua aberta, embora existam código e configuração de janela no merge.
- Conferir a revisão instalada do Gateway/Worker e registrar a limitação de BusyReject; não assumir que agentes podem abrir a mesma KB simultaneamente no modo isolado.

Aceite: criação, edição, salvamento e releitura pelo desktop na KB dedicada, com preservação do rascunho no conflito, mais os cenários de leitura e janela registrados com suas versões.

## 1. Inspetor e navegação por dependências

Abrir um painel lateral do objeto com identidade, tipo, módulo e propriedades retornadas pela KB. Acrescentar relações de saída e de entrada quando o contrato permitir, com ação para abrir o objeto relacionado em uma aba. Incluir voltar e avançar no histórico de navegação da sessão.

Primeiro recorte: Procedure e Transaction, painel sob demanda e relações em lista. Caso o MCP só forneça uma direção, apresentar a direção disponível e documentar o limite. A resolução de nomes deve considerar módulo e identidade; um nome ambíguo exige seleção.

Aceite:

- Abrir uma dependência entre objetos homônimos sem trocar a identidade do destino.
- Voltar ao objeto de origem conservando posição e rascunho.
- Diferenciar relação vazia, ferramenta indisponível e falha de consulta.
- Descartar respostas da sessão anterior ao trocar de KB.

Proposta OpenSpec sugerida: `inspect-object-dependencies`. Abrir por Ctrl+clique no código depende de resolução confiável de símbolos; iniciar pela lista do inspetor.

## 2. Leitura de partes adicionais

Adicionar navegação entre Source, Rules, Events e Variables conforme o tipo e as capacidades confirmadas. Começar com leitura; habilitar escrita por parte apenas após validar precondição de versão e confirmação da persistência.

Aceite:

- Partes disponíveis refletem o contrato real do tipo, sem abas que simulam suporte.
- Cada parte mantém conteúdo e posição independentes.
- Alternar entre partes conserva o Source não salvo da Procedure.
- Partes vazias, não suportadas e truncadas têm estados distintos.
- Ctrl+S não grava uma parte em modo somente leitura.

Proposta OpenSpec sugerida: `read-additional-object-parts`. Atualizar o PRD para distinguir partes legíveis e editáveis na entrega.

## 3. Recuperação de rascunhos e comparação

Persistir rascunhos no diretório de dados do aplicativo por KB, ambiente, objeto e parte, com conteúdo-base e token. Oferecer recuperação ao reabrir a KB e comparar rascunho e conteúdo atual da KB em um editor de diferenças. Restaurar abas e posição apenas depois de resolver a identidade na sessão atual.

O núcleo Rust controla a persistência; o frontend apresenta as versões. A recuperação nunca grava automaticamente na KB. O armazenamento fica fora do repositório e deve tolerar arquivo incompleto ou inválido.

Aceite:

- Encerrar e reabrir o aplicativo recupera o rascunho na KB e ambiente corretos.
- Alterar o objeto por outro cliente antes da recuperação apresenta a diferença e preserva as duas versões.
- Uma falha ao salvar na KB conserva o rascunho; uma escrita confirmada atualiza a base local.
- Descartar um rascunho remove a cópia persistida correspondente.
- Objetos removidos ou renomeados não recebem silenciosamente o rascunho de outro objeto.

Proposta OpenSpec sugerida: `recover-drafts-and-compare`. Detalhar em ARCHITECTURE.md o formato, a gravação atômica e a recuperação; acrescentar o aceite ao PRD.

## 4. Build e saída

Implementar build de objeto, Build All e Rebuild All em painel inferior, mostrando KB, ambiente, alvo e andamento. Abrir um objeto a partir de um erro apenas quando o backend fornecer identidade suficiente. Definir o comportamento ao iniciar build com rascunhos: o usuário deve saber qual versão da KB será usada.

Aceite: build bem-sucedido e com erro conhecido, navegação responsiva, saída progressiva conforme o contrato e desconexão exibida como resultado indeterminado até confirmação. Não oferecer cancelamento sem suporte confirmado do backend. A política de concorrência com gravações fica no Rust.

Proposta OpenSpec sugerida: `run-builds-and-follow-output`. Conferir ferramentas, argumentos, consulta de estado e entrega de logs na revisão fixada antes de detalhar a integração.

## 5. XPZ

Selecionar arquivo e identificar KB/ambiente de destino para importação; selecionar objetos e arquivo de destino para exportação. Atualizar os objetos afetados e comparar com rascunhos preservados após importar.

Aceite: XPZ válido, inválido, eventual falha parcial e exportação reimportável em KB de teste. Desconexão não implica falha definitiva nem permite repetir automaticamente a importação. Oferecer prévia de conteúdo somente se houver suporte confirmado.

Proposta OpenSpec sugerida: `import-export-xpz`.

## 6. Terminal e agentes

Executar as CLIs instaladas em terminal integrado, com autenticação existente. Apresentar a KB e ambiente de contexto e permitir atualizar objetos após alterações do agente. Começar com atualização manual; automatizar apenas se houver eventos confiáveis.

Aceite: cada CLI consulta um objeto da KB correta; ferramenta ausente apresenta uma ação útil; troca de KB não redireciona silenciosamente uma CLI existente; rascunhos são preservados quando o agente muda o mesmo objeto. Encerrar o processo iniciado pela IDE libera seus recursos.

Proposta OpenSpec sugerida: `integrate-agent-terminal`. Validar shared-host ou outro fluxo de acesso compatível antes de prometer uso simultâneo. Se houver apenas acesso exclusivo, tornar essa restrição explícita no fluxo.

## 7. Busca por conteúdo

Adicionar busca textual nas partes suportadas, com filtros por módulo, tipo e parte e resultados com trecho e localização. Abrir a ocorrência na aba correspondente. Distinguir busca pelo conteúdo confirmado da KB de busca nos rascunhos.

Primeiro investigar se a versão fixada do MCP oferece busca de conteúdo com cobertura adequada. Se não oferecer, propor separadamente um índice local sob demanda; não varrer toda a KB ao iniciar o aplicativo.

Aceite: encontrar ocorrências em módulos distintos, abrir a posição correta, indicar cobertura e resultados incompletos, cancelar uma busca sem misturar respostas e atualizar o resultado após alteração conhecida. Medir o custo numa KB representativa.

Proposta OpenSpec sugerida: `search-object-content`. Um índice persistente exige decisão de arquitetura e política de invalidação próprias.

## Preparação de cada implementação

1. Atualizar o checkout e reler a proposta correspondente e os documentos responsáveis.
2. Para dúvidas de APIs e bibliotecas, consultar Context7 na versão usada, conforme AGENTS.md. Se o acesso fora do sandbox estiver indisponível, registrar o bloqueio.
3. Confirmar no MCP fixado as ferramentas e os contratos novos; não inferir suporte pelo nome de uma ferramenta.
4. Criar proposal, design, specs e tasks no OpenSpec, reutilizando as propostas existentes para pendências já abertas.
5. Implementar e rodar as verificações pertinentes, incluindo build do frontend e testes Rust de contrato para as operações modificadas.
6. Executar gravações somente em KB dedicada; registrar upgrade GeneXus, versão e revisão do MCP, cenário e resultado. Separar testes simulados, testes do núcleo com Gateway real e aceite do desktop nativo.

Esta revisão foi documental e de código remoto. Não foram executados novos testes nem feitas alterações na KB.
