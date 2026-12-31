# 07: Vender a um Lojista

Status: done
Blocked by: 06

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 28)

## O que construir

Um PC ou o grupo vende itens a um Lojista, com o valor sugerido pela regra do D&D 5e.

## Bloqueada por

- 06: Comprar de um Lojista

## Critérios de aceite

- [x] O valor sugerido segue o livro e pode ser alterado antes de confirmar
- [x] Um item sem preço conhecido exige um valor
- [x] Um Lojista com dinheiro controlado só paga o que tem; o de dinheiro não controlado sempre paga
- [x] A venda inteira pode ser desfeita
- [x] Testes pela interface pública cobrem sugestão, valor alterado e Lojista sem dinheiro bastante

## Comments

A venda é `acoes.vender({ de, para, linhas, valorFinal })`, com `consultas.previaDaVenda`: o mesmo cálculo da compra, com outros valores e outras condições. Na tela, "Vender…" fica entre "Comprar…" e "Transferir…" no Inventário de um PC e no do grupo, se há item e NPC. Nenhum arquivo mudou de formato.

- A regra é a do Livro do Jogador, página 146: armas, armaduras e outros equipamentos valem metade do preço; gemas, joias, obras de arte e bens comerciais, o preço inteiro; item mágico não tem preço de venda.
- A Biblioteca não distingue o que vale o preço inteiro. A sugestão é sempre a metade, e a tela diz ao Mestre que mude o valor final nesses casos.
- A base é o preço da Biblioteca, sem o ajuste nem o preço do Mestre. A metade é do preço vezes a quantidade de cada linha, arredondada para baixo na peça de cobre. Uma unidade de 1 pc dá zero, que é um valor conhecido e não exige o valor final.
- Qualquer NPC pode comprar; os que já são Lojistas vêm antes na escolha. O item chega fora de venda.
- Uma queda no meio da venda do grupo deixa o item nos dois Inventários, com o Lojista já sem o dinheiro e o grupo ainda sem recebê-lo, como na compra.
- Os diálogos de comprar e de vender são um só, `PagamentoPorItens.svelte`. Na compra só mudaram dois textos: o botão diz de quem se compra, e a conta, quem paga.
- A code-review não achou erro de cálculo nem de gravação. Foram corrigidos: duas mensagens que chamavam de Lojista qualquer NPC, e a falta do teste de vender o que é sem limite. Ficaram como estão os nomes `Compra` e `PreviaDaCompra`, que servem também à venda.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px. No tema escuro: venda de um PC com parte de uma quantidade, só pelo teclado, a um NPC sem dinheiro controlado; dinheiro insuficiente; item sem preço; valor mudado; desfazer. No claro: venda do grupo, valor zero, desfazer e a compra. Não conferido: o app no Windows com a camada nativa de verdade, um leitor de tela, e o diálogo de vender com dezenas de itens.
