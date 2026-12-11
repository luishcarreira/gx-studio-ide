# Integração local com Genexus18MCP

O GX Studio inicia `GxMcp.Gateway.exe` por stdio e configura um worker isolado com o SDK do GeneXus. O aplicativo seleciona uma KB por sessão e usa o alias `gx-studio` explicitamente nas chamadas. O cliente envia `initialize` com a revisão MCP `2025-11-25`, aceita pelo Gateway 4.8.0. Consulte a [referência de código upstream](https://github.com/lennix1337/Genexus18MCP/tree/69f5d33eb04ce8fe92d9ad3fd761ccb9d9427e77).

## Configuração

O aplicativo gera `gateway.json` em seu próprio diretório de configuração e passa seu caminho ao processo filho por `GX_CONFIG_PATH`. As opções de partida fixam `GatewayMode = stdio-isolated`, `Server.McpStdio = true`, `Server.HttpPort = 0`, `Server.WorkerSharingMode = isolated` e `Engine.Backend = sdk`. O Gateway e o Worker vêm da instalação escolhida pelo usuário.

Após uma conexão bem-sucedida, `preferences.json` atualiza os três caminhos usados na abertura e inclui a KB no início da lista de projetos recentes. Cada projeto guarda a combinação de instalações usada para abri-lo. A tela permite salvar os caminhos das instalações antes de abrir uma KB. O aplicativo descarta stderr e traduz os erros do protocolo para mensagens próprias.

## Chamadas de leitura

Os exemplos mostram o payload do Gateway dentro da resposta MCP. O Gateway pode enviá-lo como JSON num bloco de texto ou via `structuredContent`. Os testes usam um processo Node.js por stdio para simular esse contrato.

Enquanto o índice está em preparação, listagens e buscas podem retornar `status: "Indexing"` e `code: "IndexNotReady"` com `isError: false`. A interface informa que a KB ainda está indexando e oferece uma nova tentativa.

Na listagem real do Gateway 4.8.0 com `verbose: true`, os objetos podem vir com `path` e `parentPath` sem `module`. O explorador usa `parentPath` para exibir os filhos diretos e pagina o prefixo retornado pelo Gateway ao expandir um ramo. A busca usa o caminho como alternativa quando o módulo ou o GUID não é retornado.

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
3. Fechar o GX Studio e conferir que seu Gateway foi encerrado e que o Worker isolado liberou a KB. Repetir com uma leitura em andamento. Reabrir o aplicativo e clicar na KB em **Projetos recentes**.
4. Durante uma sessão, interromper somente o Gateway iniciado pelo GX Studio. Fazer uma consulta, conferir a mensagem de desconexão e testar **Reconectar**.

Em 9 de dezembro de 2026, o build de depuração no Windows abriu uma KB com GeneXus 18 U14 (SDK `18.0.14.187794`) e Genexus18MCP 4.8.0. Foram verificados a expansão de módulo, a busca e a exibição do Source de uma Procedure. O teste também reproduziu a perda do Gateway, confirmou a reconexão e observou o encerramento do Gateway e do Worker ao fechar a janela. A comparação de homônimos reais e o fechamento durante uma leitura seguem pendentes. Durante o teste, outra instância do GeneXus permaneceu em uso em uma sessão Windows separada.

Em 10 de dezembro de 2026, a interface desktop abriu a KB de teste, buscou e abriu uma Procedure, confirmou um salvamento e reabriu a KB por **Projetos recentes** após desconectar. A validação dos seletores nativos segue pendente.

## Leitura da estrutura de Transactions

No Windows, GeneXus 18 U14 (SDK `18.0.14.187794`) e Genexus18MCP 4.8.0 anunciaram `genexus_read` e `genexus_structure` em `tools/list`. O manifesto do pacote exercitado identifica o commit de origem `dbf784cdacb7a17b1f6ed4b9873e640aa21e4d51`. [Referência do pacote 4.8.0 exercitado](https://github.com/lennix1337/Genexus18MCP/tree/dbf784cdacb7a17b1f6ed4b9873e640aa21e4d51)

O GX Studio chama `genexus_read` com `kb`, `type: "Transaction"`, `part: "Structure"`, `limit: 0` e `guid` ou `path`. O teste em uma KB dedicada confirmou a leitura por GUID e caminho e comparou o texto com a projeção de `genexus_structure get_visual` para uma Transaction simples e outra multinível. O texto preserva a ordem declarada. O asterisco após o nome marca uma chave e as chaves de bloco delimitam um nível filho.

```json
{
  "part": "Structure",
  "isEmpty": false,
  "source": "OrderId* : NUMERIC(4)\r\n    Item\r\n    {\r\n        ItemId* : NUMERIC(4)\r\n        ItemName : CHARACTER(20)\r\n    }",
  "isBase64": false
}
```

O Gateway devolveu a estrutura inteira mesmo com `offset: 1` e `limit: 1` no exemplo multinível. Se a resposta sinalizar truncamento, a aba informa que o limite do Gateway foi excedido. O núcleo usa o mesmo texto para montar **Atributos** e exibir **Source**.

Em 11 de dezembro de 2026, o núcleo Rust leu as duas Transactions de teste pelo Gateway real e confirmou o número de membros e de chaves. A consulta de homônimos na KB dedicada retornou apenas uma Transaction utilizável para o cenário. O WebView do aplicativo abriu sem disponibilizar o endpoint de automação, deixando pendente o aceite desse fluxo no aplicativo nativo.

Com respostas simuladas no frontend em Edge headless, foram verificados a abertura pela árvore e por `Ctrl+P`, os níveis e chaves, os objetos homônimos, a alternância das visualizações com uma única leitura, a seleção e cópia de Source, o bloqueio de edição e gravação, a preservação de um rascunho de Procedure, a nova tentativa após falha e o descarte da resposta de uma aba fechada. Os testes Rust verificaram a rejeição de uma sessão obsoleta.

## Criação e edição de Procedures

A interface habilita a escrita quando o Gateway anuncia a versão 4.8.0 e as ferramentas `genexus_create` e `genexus_edit`. A criação usa `genexus_create` com `action: "object"`, `type: "Procedure"`, `name` e o alias da KB. Uma leitura do objeto pelo caminho na raiz confirma a identidade retornada pela criação e resolve o GUID. A IDE abre a aba após reler o Source por GUID.

O núcleo serializa as gravações e relê o Source com `refresh: true` antes do salvamento. Quando o texto e o token coincidem com a base do rascunho, ele chama `genexus_edit` com o GUID em `name`, `type: "Procedure"`, `part: "Source"`, `mode: "full"`, `content`, `expectedVersion`, `verifyMode: "exact"`, `requireObjectSave: true` e `confirm: true`. O texto enviado usa LF e termina com uma quebra de linha quando tem conteúdo. O Gateway 4.8.0 retorna `saved` e `verified` no envelope da chamada. O núcleo exige ambos e uma releitura que confirme o texto enviado. Em um conflito, o editor mantém o rascunho e oferece a revisão do Source da KB. Os rascunhos ficam em memória e podem ser retomados ao reabrir uma Procedure durante a mesma execução do GX Studio.

O contrato foi conferido no commit fixado e exercitado com um Gateway simulado, incluindo escrita confirmada, conflito entre a releitura e a gravação e divergência na releitura final.

Em 10 de dezembro de 2026, em uma KB de teste dedicada no SQL Server local, GeneXus 18 U14 (SDK `18.0.14.187794`) e o Gateway publicado como Genexus18MCP 4.8.0 confirmaram pelo protocolo MCP a criação na raiz, a identidade resolvida por releitura, o commit do Source com LF final e a recusa de um token obsoleto com `StaleObject`. A releitura confirmou que a versão mais recente foi preservada. Uma tentativa anterior sem LF final gravou o texto com a quebra de linha acrescentada pelo SDK e retornou `WriteVerificationUnavailable` em modo exato. Outras tentativas de criação devolveram `CreateObjectFailed` sem detalhar a exceção interna do SDK. Depois dos ajustes, o teste pelo núcleo Rust do GX Studio confirmou a gravação sem LF digitado, a recusa do rascunho obsoleto, o conteúdo preservado e o encerramento da sessão.

No desktop, um rascunho permaneceu disponível após desconectar, editar a Procedure por outro cliente e reabrir a KB pelo histórico. A interface mostrou o Source atualizado da KB junto ao rascunho. Com os dois clientes abertos simultaneamente no modo isolado, o Gateway recusou o segundo Worker com `BusyReject` (código de saída 17), então o cenário de dois clientes ativos não foi exercitado. O botão **Nova Procedure** recebeu `CreateObjectFailed` do Gateway no teste desktop, embora a primeira criação direta no mesmo ambiente tenha passado. A criação pela interface segue pendente de diagnóstico no SDK.

Em 11 de dezembro de 2026, uma nova chamada direta em sequência, na KB de aceite dedicada, com GeneXus 18 U14 (SDK `18.0.14.187794`) e Gateway e Worker 4.8.0, abriu e selecionou a KB e retornou `ObjectCreated` para três nomes inéditos. Na última chamada, a releitura por caminho confirmou o ID da entidade e o GUID, e a leitura do Source pelo GUID teve sucesso. As duas primeiras verificações de identidade pelo roteiro não são conclusivas: o roteiro interpretou incorretamente o envelope MCP e foi corrigido antes da última chamada. A repetição pelo desktop e a comparação dos diagnósticos continuam pendentes; esses resultados não identificam a causa de `CreateObjectFailed`.
