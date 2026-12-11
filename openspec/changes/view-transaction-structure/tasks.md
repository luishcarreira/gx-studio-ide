# Tasks

## 1. Leitura da KB

- [x] 1.1 Conferir o commit do pacote exercitado e consultar `tools/list` no Gateway 4.8.0. Executar a leitura de uma Transaction simples e outra multinível no GeneXus 18 U14. Registrar em `docs/MCP.md` a ferramenta, os argumentos, a identidade, a ordem, as chaves e os limites observados, com exemplos sem dados reais.
- [x] 1.2 Implementar o comando de leitura por sessão e objeto e normalizar a resposta no adaptador Rust. Exercitar com o Gateway simulado a hierarquia, os homônimos, a resposta inválida e o resultado vazio, e rodar os testes Rust existentes de Source de Procedure.

## 2. Visualização no desktop

- [x] 2.1 Abrir Atributos pela árvore e por `Ctrl+P`. Conferir a ordem, os níveis, as chaves e os estados de carregamento, vazio, indisponibilidade e nova tentativa.
- [x] 2.2 Habilitar Source em Monaco somente leitura e conferir que alternar entre as visualizações usa a mesma leitura. Verificar seleção e cópia do texto, ausência de gravação por `Ctrl+S` na Transaction e descarte de respostas após fechar a aba ou trocar de sessão. Executar a verificação TypeScript e o build do frontend.

## 3. Aceite no Windows

- [ ] 3.1 Comparar Atributos e Source de Transactions simples e multinível com o GeneXus em uma KB de teste. Exercitar homônimos em módulos distintos, alternar com uma Procedure com rascunho e confirmar que o rascunho permanece disponível. Registrar versões, cenários e resultados em `docs/MCP.md`.
