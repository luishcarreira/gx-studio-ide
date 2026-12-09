# Roadmap da v0.1.0

Cada etapa entrega um fluxo verificável. O escopo de produto está no [PRD](PRD.md) e as responsabilidades técnicas estão na [arquitetura](ARCHITECTURE.md).

## 1. Sessão real e navegação em uma KB

- Fixar a versão do Genexus18MCP, registrar a instalação e o upgrade do GeneXus usados e identificar o transporte e as ferramentas necessárias.
- Abrir uma KB de teste pelo aplicativo, navegar pelos módulos, pesquisar e abrir um objeto em modo de leitura.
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
- **Aceite** — registrar os resultados por cenário e as limitações observadas, incluindo upgrades testados, comportamento concorrente, disponibilidade de logs e metas de desempenho atingidas.

Os testes prévios do MCP em algumas KBs são o ponto de partida. A primeira etapa já entrega navegação pela IDE e verifica o novo cliente no ambiente-alvo.
