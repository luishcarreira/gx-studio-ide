# Design

## Context

A arquitetura exige operações assíncronas vinculadas à sessão. Ainda não há comandos de build na API; o mecanismo de execução e entrega de logs precisa de confirmação no MCP fixado.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Execução de builds e acompanhamento da saída, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Reorganização explícita de banco, debugger, agendamento de builds e cancelamento sem suporte confirmado ficam fora desta proposta.

## Decisions

1. Verificar ferramentas, argumentos, identidade da execução, consulta de estado e transporte de saída no pacote instalado. Não fixar nomes de chamadas antes dessa confirmação; documentar a disponibilidade de logs progressivos.

2. O Rust mantém o registro da execução com KB, ambiente e alvo, serializa operações incompatíveis e impede build duplicado enquanto o estado anterior estiver ativo ou indeterminado. A política inclui gravação de Source e importação XPZ.

3. O build usa o estado confirmado da KB. Se houver rascunhos, oferecer salvá-los e aguardar confirmação, executar conscientemente a versão da KB ou cancelar o pedido; nenhum rascunho é salvo implicitamente.

4. Entregar saída por eventos ou consulta assíncrona conforme o contrato, com memória limitada e política de descarte explícita. A navegação permanece disponível. Diagnósticos só abrem objetos quando houver identidade suficiente.

5. Somente resposta terminal confirmada determina sucesso ou falha. Desconexão preserva os dados da execução; consultar o estado anterior antes de habilitar repetição. Sem consulta suportada, exigir reconciliação explícita e não repetir automaticamente.

6. Impedir troca de KB com operação ativa; após resultado indeterminado, permitir desvincular a interface apenas preservando o registro da operação e a necessidade de reconciliação. Não encerrar arbitrariamente o Worker como forma de cancelamento.

## Risks / Trade-offs

O Gateway pode devolver apenas saída final ou não permitir consultar execução após reconectar. Nesses casos, registrar a limitação antes da entrega e ajustar o aceite com evidência, sem simular andamento ou sucesso.

## Migration Plan

Sem migração da KB. Documentar política de operações em ARCHITECTURE.md e contrato e evidências em docs/MCP.md; atualizar etapa 3 do ROADMAP.md com resultados observados.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- A execução retorna ID consultável e estado após reconexão?
- Qual a entrega real de logs e quais operações podem coexistir com build?
