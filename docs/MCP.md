# Integração local com Genexus18MCP

O GX Studio inicia `GxMcp.Gateway.exe` por stdio e configura um worker isolado com o SDK do GeneXus. O aplicativo seleciona uma KB por sessão e usa o alias `gx-studio` explicitamente nas chamadas. Consulte a [referência de código upstream](https://github.com/lennix1337/Genexus18MCP/tree/69f5d33eb04ce8fe92d9ad3fd761ccb9d9427e77), cujo manifesto identifica a versão 4.8.0. A versão instalada no Windows que o usuário já testou ainda precisa ser registrada no aceite da IDE.

## Configuração

O aplicativo gera `gateway.json` em seu próprio diretório de configuração e passa seu caminho ao processo filho por `GX_CONFIG_PATH`. As opções de partida fixam `GatewayMode = stdio-isolated`, `Server.McpStdio = true`, `Server.HttpPort = 0`, `Server.WorkerSharingMode = isolated` e `Engine.Backend = sdk`. O Gateway e o Worker vêm da instalação escolhida pelo usuário.

Após uma conexão bem-sucedida, `preferences.json` registra os três caminhos, o ambiente, a versão anunciada pelo Gateway e a versão do GeneXus quando o Gateway a informa. O aplicativo descarta stderr e traduz os erros do protocolo para mensagens próprias. Os arquivos de configuração de outros clientes permanecem sob controle do usuário.

## Chamadas de leitura

Os exemplos mostram o payload do Gateway dentro da resposta MCP. O Gateway pode enviá-lo como JSON num bloco de texto ou via `structuredContent`. Os testes usam um processo Node.js por stdio para simular esse contrato.

| Operação | Ferramenta e argumentos relevantes | Exemplo de payload |
| --- | --- | --- |
| Abrir KB | `genexus_kb` com `action: "open"`, `path`, `alias: "gx-studio"`, `major: "18"`, `persist: false` | `{"opened":"gx-studio"}` |
| Selecionar KB | `genexus_kb` com `action: "select"` e `alias: "gx-studio"` | `{"selectedKb":"gx-studio","scope":"session","persisted":false}` |
| Ler ambiente | `genexus_kb` com `action: "get_environment"` e `kb` | `{"environment":"Development"}` |
| Listar | `genexus_list_objects` com `kb`, `verbose: true`, `offset` e `limit`. Para módulos, `typeFilter: "Module"`. Para objetos de um módulo, `pathPrefix` com seu caminho | `{"results":[{"guid":"…","name":"Calculate","type":"Procedure","module":"Sales","path":"Sales/Calculate"}],"hasMore":true,"nextOffset":60}` |
| Pesquisar | `genexus_query` com `kb`, `query`, `limit`, `sort: "lastUpdate"` e `cursor` a partir da segunda página | `{"results":[…],"hasMore":true,"nextCursor":"…"}` |
| Ler Source | `genexus_read` com `kb`, `guid` ou `path`, `type: "Procedure"`, `part: "Source"` e `limit: 0`. Se a resposta indicar paginação, continuar por `offset` e `limit` | `{"source":"Print Sales","isBase64":false,"truncated":false}` |
| Registrar versão do SDK | `genexus_whoami` com `kb`, quando anunciada | `{"geneXus":{"version":"18 U16"}}` |

## Aceite no Windows

1. Registrar a versão instalada de Genexus18MCP, o upgrade do GeneXus 18 e o resultado do teste. Fixar como versão inicial suportada a primeira combinação aprovada.
2. Com a IDE GeneXus fechada, abrir uma KB de teste, escolher um módulo, buscar um objeto e abrir o Source de uma Procedure. Confirmar que objetos homônimos em módulos diferentes abrem o Source correto.
3. Fechar o GX Studio e conferir que seu Gateway foi encerrado e que o Worker isolado liberou a KB. Repetir com uma leitura em andamento. Reabrir o aplicativo e confirmar que os caminhos salvos permitem reconectar à mesma KB.
4. Durante uma sessão, interromper somente o Gateway iniciado pelo GX Studio. Fazer uma consulta, conferir a mensagem de desconexão e testar **Reconectar**.
