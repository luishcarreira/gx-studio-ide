# Roadmap da v0.1.0

Cada etapa entrega um fluxo verificável. O escopo de produto está no [PRD](PRD.md) e as responsabilidades técnicas estão na [arquitetura](ARCHITECTURE.md).

## 1. Sessão real e navegação em uma KB

- Fixar a versão do Genexus18MCP, registrar a instalação e o upgrade do GeneXus usados e identificar o transporte e as ferramentas necessárias.
- Abrir uma KB de teste pelo aplicativo, navegar pelos módulos, pesquisar e abrir um objeto em modo de leitura.
- Usar os seletores nativos, salvar as instalações e reabrir uma KB de teste pela lista de projetos recentes após reiniciar o aplicativo.
- **Aceite** — executar o fluxo no Windows com a IDE original fechada. Uma falha de conexão aparece com contexto suficiente para diagnosticar a configuração.

## 2. Inspeção, criação e edição

- Exibir metadados e dependências. Criar uma Procedure e editar as partes aplicáveis, mantendo rascunhos enquanto o usuário troca de objeto.
- Verificar a semântica de escrita do MCP e exercitar mudanças feitas por outro cliente enquanto a IDE tem um rascunho aberto.
- **Aceite** — confirmar a persistência em uma releitura da KB. Uma divergência detectada preserva o rascunho e pode ser revisada. Registrar as garantias efetivas de escrita concorrente antes de habilitar o fluxo de edição compartilhada.

## 3. Acompanhamento de builds

- Executar build de objeto, Build All e Rebuild All. Integrar a saída e o estado final retornados pelo backend.
- **Aceite** — executar um build bem-sucedido e outro com erro conhecido em uma KB de teste. Continuar navegando na IDE durante a operação e verificar o estado apresentado quando a conexão é interrompida.

## 4. Importação e exportação XPZ

- Selecionar arquivo e destino, executar a operação e refletir as mudanças no explorador.
- **Aceite** — importar um XPZ válido, tratar um arquivo inválido e exportar um objeto para reimportação em uma KB de teste.

## 5. Terminal e agentes

- Iniciar Codex, Claude Code e Gemini CLI no terminal da IDE e verificar o acesso à KB ativa via MCP. Exercitar a troca de KB e verificar o suporte a `shared-host`.
- **Aceite** — cada CLI configurada consulta um objeto da KB alvo, e a IDE consegue refletir uma alteração feita por um agente. A ausência de uma CLI produz uma indicação acionável.

## 6. Validação da v0.1.0

- Repetir o fluxo completo em uma instalação Windows compatível, registrar versões e medir os indicadores do PRD.
- Validar a barra de título com mouse e teclado nas duas telas, nos tamanhos mínimo e inicial e em escalas de 100% e 150%. No Windows 11, registrar o comportamento de Snap Layouts por arraste, Win+Z e menu ao passar o mouse sobre Maximizar.
- **Aceite** — registrar os resultados por cenário e as limitações observadas, incluindo upgrades testados, comportamento concorrente, disponibilidade de logs e metas de desempenho atingidas.

Os testes prévios do MCP em algumas KBs são o ponto de partida. A primeira etapa já entrega navegação pela IDE e verifica o novo cliente no ambiente-alvo.

## Próximas entregas no OpenSpec

1. Aplicar a proposta [Fluxo de Procedures no desktop](openspec/changes/validate-desktop-procedure-workflow/proposal.md) para diagnosticar a criação e completar o aceite de criação, edição e releitura.
2. Concluir o aceite de navegação no Windows com seletores nativos, reabertura após reiniciar, homônimos e fechamento durante uma leitura. Aplicar a proposta [Visualização da estrutura de Transactions](openspec/changes/view-transaction-structure/proposal.md) para consultar atributos e Source em modo somente leitura. Planejar as demais funções do inspetor, as partes editáveis e o aceite de concorrência em propostas próprias.
3. Implementar as propostas de build, XPZ e terminal abaixo, na ordem das etapas 3 a 5, após confirmar o contrato MCP de cada fluxo. Os arquivos de planejamento não representam implementação ou aceite concluído.
4. Consolidar o aceite e as medições da v0.1.0 conforme a etapa 6.

### Propostas das próximas etapas

As três primeiras propostas priorizam consulta da lógica e continuidade do trabalho. As pendências das propostas existentes continuam sendo acompanhadas em suas próprias tarefas, sem duplicação. A busca por conteúdo depende de investigação do MCP antes da implementação.

| Ordem | Proposta | Relação com o roadmap |
| --- | --- | --- |
| 1 | [Inspetor e dependências](openspec/changes/inspect-object-dependencies/proposal.md) | Etapa 2; inclui histórico de navegação da sessão |
| 2 | [Leitura de partes adicionais](openspec/changes/read-additional-object-parts/proposal.md) | Etapa 2; Rules, Events e Variables conforme suporte, inicialmente em leitura |
| 3 | [Recuperação de rascunhos e comparação](openspec/changes/recover-drafts-and-compare/proposal.md) | Evolução proposta da edição; inclui recuperação após reinício |
| 4 | [Build e acompanhamento da saída](openspec/changes/run-builds-and-follow-output/proposal.md) | Etapa 3 |
| 5 | [Importação e exportação XPZ](openspec/changes/import-export-xpz/proposal.md) | Etapa 4 |
| 6 | [Terminal com agentes](openspec/changes/integrate-agent-terminal/proposal.md) | Etapa 5; depende de acesso compartilhado validado ou transferência exclusiva |
| 7 | [Busca por conteúdo](openspec/changes/search-object-content/proposal.md) | Evolução proposta; depende de capacidade de busca confirmada |

Cada diretório contém `proposal.md`, `design.md`, `tasks.md` e o delta de especificação em `specs/`. O [plano de features](docs/plano-proximas-features.md) registra a motivação e a ordem sugerida. Recuperação persistente e busca por conteúdo são evoluções propostas, sem mudar automaticamente o compromisso de entrega da v0.1.0.
