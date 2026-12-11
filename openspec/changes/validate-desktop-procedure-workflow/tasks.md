# Tasks

## 1. Reproduzir e localizar a falha

- [ ] 1.1 Repetir **Nova Procedure** e a chamada direta MCP em uma KB de teste dedicada com U14 e Gateway 4.8.0. Registrar em `docs/MCP.md` as versões, o cenário e o resultado de cada estágio.
- [ ] 1.2 Identificar o estágio e a causa demonstrável da falha com o diagnóstico local do Gateway e do Worker. Registrar em `docs/MCP.md` uma reprodução mínima sanitizada caso a falha dependa do SDK.

## 2. Corrigir e confirmar o contrato

- [ ] 2.1 Aplicar a correção na camada responsável conforme o diagnóstico. Confirmar a identidade, a leitura inicial e a classificação de um resultado indeterminado pela suíte Rust de contrato. Acrescentar um teste de regressão se a reprodução revelar uma lacuna na suíte.
- [ ] 2.2 Verificar que `npm run build` passa e que o desktop abre a aba da Procedure confirmada ou exibe o estado de falha retornado pelo núcleo.

## 3. Aceite no Windows

- [ ] 3.1 Pela IDE, criar uma Procedure na KB de teste, editar o Source, salvar, reabrir e reler a alteração confirmada.
- [ ] 3.2 Preservar um rascunho, desconectar, alterar o objeto com o outro cliente e reabrir a KB. Confirmar que a IDE apresenta o Source remoto e preserva o rascunho.
- [ ] 3.3 Registrar em `docs/MCP.md` o resultado de ponta a ponta, a combinação testada e as limitações observadas.
