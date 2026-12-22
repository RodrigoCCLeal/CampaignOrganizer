# Documentação de domínio

Como as skills de engenharia devem consumir a documentação de domínio deste repositório ao explorar o código.

## Antes de explorar, leia

- **`CONTEXT.md`** na raiz do repositório.
- **`docs/adr/`**: leia os ADRs que tocam a área em que você vai trabalhar.

Se algum desses arquivos não existir, **siga em silêncio**. Não aponte a ausência nem sugira criá-los de antemão. A skill `/domain-modeling` (acionada por `/grill-with-docs` e `/improve-codebase-architecture`) os cria quando termos ou decisões são de fato resolvidos.

## Estrutura de arquivos

Este repositório é single-context:

```
/
├── CONTEXT.md
└── docs/adr/
    ├── 0001-<decisao>.md
    └── 0002-<decisao>.md
```

## Use o vocabulário do glossário

Quando sua resposta nomear um conceito do domínio (no título de uma issue, em uma proposta de refatoração, em uma hipótese, no nome de um teste), use o termo como definido em `CONTEXT.md`. Não troque por sinônimos que o glossário manda evitar.

Se o conceito de que você precisa ainda não está no glossário, isso é um sinal: ou você está inventando uma linguagem que o projeto não usa (reconsidere), ou existe uma lacuna real (anote para o `/domain-modeling`).

## Sinalize conflitos com ADRs

Se sua resposta contradiz um ADR existente, diga isso explicitamente em vez de ignorá-lo:

> _Contradiz o ADR-0007 (título do ADR), mas vale reabrir porque…_
