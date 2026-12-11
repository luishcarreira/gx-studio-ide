# Design

## Context

O comando desktop usa a sessão Rust e chama `genexus_create` na raiz. O adaptador traduz o ID retornado pelo SDK para o GUID por releitura. O núcleo relê o Source antes de retornar à interface. O Gateway descarta stderr na configuração atual do cliente, e o erro registrado no desktop contém apenas `CreateObjectFailed`.

## Goals / Non-Goals

**Objetivo.** Identificar onde a operação falha e corrigir o ponto demonstrado na combinação já exercitada.

**Escopo técnico.** A etapa cobre criação na raiz e edição de Source em uma sessão isolada.

## Decisions

- Comparar a chamada desktop com uma chamada direta usando a mesma instalação, ambiente e KB de teste, com nomes inéditos equivalentes e clientes executados em sequência. Registrar separadamente a resposta de criação, a resolução de identidade e a releitura do Source para localizar a falha.
- Consultar o diagnóstico local do Gateway e do Worker na versão fixada. Se a reprodução exigir capturar stderr no cliente, consumir o stream de forma limitada e manter os detalhes localmente. Compartilhar códigos e mensagens sanitizadas.
- Manter confirmação e serialização na sessão Rust e tradução do envelope no adaptador MCP. Após uma falha com resultado indeterminado, consultar a KB antes de permitir uma nova tentativa operacional. O GUID confirmado vincula a aba ao objeto relido.

## Risks / Trade-offs

- O Worker isolado pode recusar uma segunda sessão com `BusyReject`. Encerrar o primeiro cliente antes da comparação e testar conflito por edição externa entre sessões.
- O SDK pode retornar uma mensagem genérica. Registrar o estágio afetado e os dados disponíveis. Se a evidência apontar para o SDK ou Gateway, registrar a combinação afetada e a reprodução mínima antes de decidir o ajuste.

## Migration Plan

O aceite pode ser repetido com a versão de depuração e uma KB de teste dedicada. O desenho usa o formato atual de preferências e o protocolo já fixado.
