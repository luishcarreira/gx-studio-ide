# Design

## Context

O frontend mantém LocalDraft em Map e o núcleo verifica tokens antes de gravar Source de Procedure. A recuperação deve complementar essa proteção e não transformar uma cópia local em fonte de verdade.

Referências: [PRD](../../../PRD.md), [arquitetura](../../../ARCHITECTURE.md), [roadmap](../../../ROADMAP.md), [contrato MCP](../../../docs/MCP.md) e [plano de features](../../../docs/plano-proximas-features.md).

## Goals / Non-Goals

Recuperação de rascunhos e comparação visual, com identidade de KB e ambiente, preservação de rascunhos e confirmação pelo backend quando houver operações na KB.

Autosave na KB, merge automático, histórico ilimitado de versões e sincronização entre máquinas ficam fora da proposta.

## Decisions

1. Persistir arquivos JSON versionados no diretório de dados do aplicativo, fora do repositório, por identidade canônica da KB, ambiente, objeto e parte. Usar GUID quando disponível; caminho sozinho não autoriza vincular um rascunho a outro objeto.

2. Guardar base, token, texto local e posição. Escrever atomicamente pelo Rust, com atraso curto para agrupar alterações e confirmação do último checkpoint. Falha de persistência aparece na interface; não alegar durabilidade de alterações ainda não confirmadas.

3. No encerramento normal, aguardar checkpoint ou permitir decisão explícita sobre alterações não persistidas. Após interrupção inesperada, recuperar o último checkpoint confirmado. Arquivo inválido não bloqueia a abertura da KB nem é descartado silenciosamente.

4. Reler o objeto antes da recuperação. Se a base divergir, abrir comparação entre rascunho e KB atual e preservar a base original até decisão explícita; resolver a comparação não grava na KB.

5. Salvar continua sujeito à precondição aplicada pelo backend e releitura final. Remover o checkpoint somente depois de confirmação de escrita e de garantir que ele não contém edição local posterior. Descartar remove a cópia correspondente.

6. Objetos removidos ou identidade não resolvida ficam como rascunhos recuperáveis sem aplicação automática. Renomeação só reaproveita o rascunho quando a identidade estável for confirmada.

## Risks / Trade-offs

Checkpoints atrasados, falha de disco e fechamento durante escrita podem causar perda se não forem observáveis. Tokens antigos nunca autorizam sobrescrever o estado atual. Conteúdo da KB nos arquivos locais não deve ser enviado a logs ou versionado.

## Migration Plan

Criar formato versionado de rascunhos e tratar versões incompatíveis sem apagar dados. Não alterar a KB. Atualizar ARCHITECTURE.md com persistência e recuperação e o PRD com o aceite após reinício.

Liberar apenas capacidades exercitadas no contrato da revisão instalada. Manter ações indisponíveis quando faltar suporte. Separar evidências de Gateway simulado, núcleo com Gateway real e aplicativo nativo.

## Open Questions

- Como obter identidade canônica estável da KB e ambiente no contrato usado?
- Qual intervalo de checkpoint mantém a edição responsiva e torna o estado de durabilidade claro?
