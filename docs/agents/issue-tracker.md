# Issue tracker: markdown local

As issues e specs deste repositório ficam em arquivos markdown em `.scratch/`. Não use o GitHub Issues nem o `gh`, mesmo que o `git remote` aponte para o GitHub.

## Convenções

- Uma feature por pasta: `.scratch/<feature-slug>/`
- A spec é `.scratch/<feature-slug>/spec.md`
- As issues de implementação são um arquivo por ticket em `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numeradas a partir de `01`; nunca um único arquivo com todos os tickets
- O estado de triagem fica em uma linha `Status:` perto do topo de cada issue (os valores estão em `triage-labels.md`; uma issue concluída usa `done`)
- Comentários e histórico de conversa vão no fim do arquivo, sob o título `## Comments`

## Quando uma skill disser "publish to the issue tracker"

Crie um arquivo novo em `.scratch/<feature-slug>/` (criando a pasta, se necessário).

## Quando uma skill disser "fetch the relevant ticket"

Leia o arquivo no caminho indicado. Normalmente o usuário passa o caminho ou o número da issue.

## Como fechar uma issue

Ao concluir uma issue, edite o arquivo dela:

1. Marque os critérios de aceite com `[x]`.
2. Troque a linha `Status:` para `Status: done`.

## Operações de wayfinding

Usadas pelo `/wayfinder`. O **mapa** é um arquivo, com um arquivo **filho** por ticket. Estes tickets usam os status próprios abaixo, não `done`.

- **Mapa**: `.scratch/<effort>/map.md` (com as seções Notes / Decisions-so-far / Fog).
- **Ticket filho**: `.scratch/<effort>/issues/NN-<slug>.md`, numerado a partir de `01`, com a pergunta no corpo. Uma linha `Type:` registra o tipo (`research`/`prototype`/`grilling`/`task`); uma linha `Status:` registra `claimed`/`resolved`.
- **Bloqueio**: uma linha `Blocked by: NN, NN` perto do topo. O ticket está desbloqueado quando todos os arquivos listados estão `resolved`.
- **Fronteira**: procure em `.scratch/<effort>/issues/` os arquivos abertos, desbloqueados e sem dono; o de menor número vem primeiro.
- **Assumir**: defina `Status: claimed` e salve antes de começar qualquer trabalho.
- **Resolver**: acrescente a resposta sob o título `## Answer`, defina `Status: resolved` e acrescente uma referência (resumo + link) em Decisions-so-far no `map.md`.
