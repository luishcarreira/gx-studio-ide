# Instruções para agentes no GX Studio

Leia o [PRD](PRD.md), a [arquitetura](ARCHITECTURE.md) e a etapa correspondente do [roadmap](ROADMAP.md) antes de alterar o projeto. A plataforma-alvo inicial é Windows com GeneXus 18 e Genexus18MCP. Use a documentação para orientar o trabalho e confirme o contrato de integração na versão fixada durante a implementação.

## Trabalho no repositório

- Mantenha as regras de sessão, edição e operações na KB no núcleo Rust. Concentre a tradução do contrato do MCP na camada de integração.
- Trate a KB como fonte de verdade. Preserve rascunhos e use o estado confirmado pelo backend ao relatar resultados de gravação, build e XPZ.
- Execute verificações que escrevem na KB em uma KB de teste. Mantenha credenciais e dados de KBs reais fora do repositório e dos logs compartilhados.
- Para mudanças que dependem do GeneXus, registre o upgrade testado, a versão do MCP, o fluxo exercitado e o resultado. Informe quando a verificação em Windows estiver pendente.
- Atualize o documento responsável ao alterar escopo, arquitetura ou critérios de aceite.

## Consulta de documentação técnica

Use Context7 para dúvidas sobre APIs, bibliotecas, frameworks, CLIs e serviços. Resolva o identificador oficial com `npx ctx7@latest library <nome> "<consulta>"` e busque a documentação com `npx ctx7@latest docs <id> "<consulta>"`. Sempre que aplicável, consulte a versão usada pelo projeto. Execute o Context7 fora do sandbox padrão e mantenha credenciais fora das consultas.
