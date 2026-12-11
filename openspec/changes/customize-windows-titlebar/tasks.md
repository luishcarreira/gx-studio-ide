# Tasks

## 1. Barra de título

- [ ] 1.1 Adicionar a barra ao contêiner comum de `App` e desativar as decorações da janela `main` no Windows. Verificar que a tela de conexão e a área de trabalho exibem uma única barra de título e conservam o acesso às ações existentes.
- [x] 1.2 Ligar arraste, minimizar, maximizar, restaurar e fechar à API do Tauri com permissões explícitas para `main`. Executar `npm run build` e compilar o desktop com os lockfiles. Na janela, testar os botões por mouse e teclado, o duplo clique, o fechamento por Alt+F4 e a atualização do botão após maximização externa.
- [x] 1.3 Atualizar `docs/plano-interface-ide.md` e registrar o aceite da barra na etapa 6 de `ROADMAP.md`. Conferir se a orientação sobre as decorações coincide com a implementação.

## 2. Aceite no Windows

- [ ] 2.1 Verificar o redimensionamento pelas bordas, o arraste, a restauração e o foco dos controles a 760 × 530 e 1200 × 780, com escala de 100% e 150%. Exercitar as telas de conexão e de trabalho e registrar a versão do Windows e do Tauri.
- [ ] 2.2 No Windows 11, testar o encaixe por arraste, Win+Z e o menu ao passar o mouse sobre Maximizar. Registrar o resultado de cada gesto e a necessidade de integração Win32 caso a equipe exija o menu por mouse.
