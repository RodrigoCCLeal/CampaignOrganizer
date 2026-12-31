# 18: Retirar os acessos diretos ao D&D 5e

Status: done
Blocked by: 17

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35)

## O que construir

Nada do que é comum usa o D&D 5e diretamente, e uma verificação automática impede que volte a usar.

## Bloqueada por

- 17: Telas conforme o Sistema da Campanha

## Critérios de aceite

- [x] A forma antiga, mantida durante a mudança, foi removida
- [x] A verificação do projeto falha se o comum citar um Sistema ou se um Sistema citar outro
- [x] Uma cópia da campanha de Strahd abre, com Fichas, Combate e Biblioteca iguais
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

Nada do que é comum importa nem cita mais o D&D 5e. `dnd5e.ts` é agora `sistemas/dnd5e/termos.ts`, e `npm run check:regras` falha, com arquivo e linha, se algo sair do lugar em `src/regras/` ou em `src/interface/`. A regra inteira está em `docs/desenvolvimento.md`, "O isolamento dos Sistemas".

- Só três módulos comuns importam um Sistema: `src/regras/sistemas.ts`, `src/regras/publico-dos-sistemas.ts`, que só `index.ts` importa, e `src/interface/sistemas.ts`. `index.ts` não importa mais nenhum: cada Sistema monta as suas ações e consultas (`montarDnd5e`) com o que o comum lhe dá (`FontesDasAcoes`) e diz em `publico.ts` o que sai das regras.
- Os comentários também contam como citação, e não há exceção. As únicas citações que havia fora dos pontos de ligação eram importações e exemplos.
- `encerrarCombate` recebe `recompensas`, e não mais `xp`: o que são, o Sistema diz. No D&D 5e continua sendo o XP de cada PC.
- `aceitaVantagem` passou a `aceitaModos`, como em `RolagensDoSistema`. Em dois testes, `combate.test.ts` e `rolagens.test.ts`, mudou só o nome do campo. Nenhum resultado esperado mudou.
- `contaNoMultiplicador` fica no comum, porque é gravado em `encontros.json`; outro Sistema o deixa como `true`.
- `CaracteristicaDaFicha.svelte` foi para as telas do D&D 5e, que eram as únicas a usá-la.
- Para a issue 19: `itensCitadosNosDados`, `modificador` e `proficienciaPorDesafio` continuam públicos, agora pelo `publico.ts` do D&D 5e, só para a ferramenta de conversão. A ferramenta não é conferida pela verificação.
- Para as issues 20, 36, 52 e 67: ligue o Sistema novo nos três pontos. Se dois exportarem o mesmo nome em `publico.ts`, ou tiverem uma ação de mesmo nome, `publico-dos-sistemas.ts` é o lugar de resolver. O que mais se diz de um Sistema, como "Cthulhu", entra em `outrosNomes`, em `scripts/isolamento.ts`.
- A verificação não vê uma palavra que só um Sistema usa, nem uma tela comum que chame uma ação ou consulta própria de um. Hoje nenhuma chama.
- A code-review achou formas de contornar a verificação: trazer as regras inteiras, reexportar com outro nome, um `publico.ts` com `export *` e nomes como "dnd". Foram fechadas, com testes. Os testes dela estão em `testes/scripts/isolamento.test.ts`, com dois Sistemas inventados.
- Strahd von Zarovich, que o percurso da issue 17 não achou, não é um defeito: a lista mostra 100 Personagens por vez, e ele é o 105º dos 124. Aparece com "Mostrar mais 24" ou pela busca, e a Ficha abre.

Comparado com a versão anterior, com os Pacotes dos livros e uma cópia da campanha de Strahd: as 124 Fichas, os 197 Encontros levados a Combate, os 2291 itens da Biblioteca e o texto gravado, também depois de reabrir; e mais 44 Combates sorteados, 700 Encontros, cerca de 470 mil rolagens e arquivos antigos e danificados. Tudo igual. No navegador, com a camada nativa simulada e a 1024 px, 79 telas no tema claro e 82 no escuro são idênticas, entre elas a lista de Personagens e as Fichas principais de Strahd. O pacote da interface continua com 867 kB (64 bytes a mais). A verificação leva cerca de 1,5 s.

Não conferido: o app no Windows com a camada nativa de verdade, que esta issue não toca, e um laptop com Celeron.
