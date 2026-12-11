# Design

## Context

O Gateway atual usa stdio-isolated e um segundo Worker simultâneo apresentou BusyReject. A arquitetura prevê avaliar shared-host; não existe garantia de acesso concorrente disponível só por instalar um terminal.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Terminal integrado com contexto da KB, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Agente próprio, gerenciamento de contas, captura de credenciais, instalação automática de CLIs e espelhamento da KB no filesystem ficam fora desta proposta.

## Decisions

1. Antes de implementar, validar o modo de acesso comum ao desktop e à CLI na revisão fixada: shared-host suportado ou transferência explícita de acesso exclusivo. Registrar a estratégia e suas limitações em ARCHITECTURE.md e docs/MCP.md.

2. O Rust inicia e controla processos e terminal Windows com argumentos separados, diretório explícito e permissões mínimas. Consultar Context7 para as APIs e versões escolhidas; não fixar biblioteca de terminal ou PTY sem essa verificação.

3. Cada terminal mantém KB, ambiente e estratégia de acesso de origem. Trocar KB na interface não altera silenciosamente uma CLI em execução; encerrar ou desvincular explicitamente o acesso antigo antes de preparar o novo.

4. Reutilizar autenticação da CLI sem ler segredos. Preferir configuração MCP temporária por processo; não substituir configurações globais do usuário. Remover apenas os recursos criados pelo GX Studio.

5. No modo exclusivo, parar operações e liberar a sessão desktop antes de transferir acesso; ao retornar, reabrir e reler a KB preservando rascunhos. A interface deve informar quando operações estão indisponíveis por posse do agente.

6. Disponibilizar atualização manual das abas e árvore após ações do agente. Eventos automáticos só entram quando o backend oferecer mecanismo confiável. Comparar novas leituras com as bases dos rascunhos antes de qualquer salvamento.

7. Encerrar o terminal deve terminar a árvore de processos iniciada pela IDE e liberar seus recursos, preservando processos externos e Gateways compartilhados de terceiros. Limitar o buffer visual e não copiar saída bruta para logs compartilhados.

## Risks / Trade-offs

As três CLIs têm configurações diferentes e podem criar processos filhos. A compatibilidade de shared-host, o vínculo real com a KB e o encerramento no Windows precisam de ensaio; BusyReject não pode ser contornado com promessa de concorrência inexistente.

## Migration Plan

Configuração de terminal é local e separada das credenciais e da KB. Documentar estratégia de posse da sessão e os fluxos de troca e encerramento na arquitetura; registrar aceite de cada CLI no roadmap.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- Qual estratégia de acesso ao MCP permite cada CLI consultar a KB sem competir com o Worker atual?
- Como passar a configuração MCP por processo em cada versão instalada das CLIs?
