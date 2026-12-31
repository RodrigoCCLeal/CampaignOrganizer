# 09: Abrir a venda por Marcadores, Notas e lista

Status: done
Blocked by: 06

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 23)

## O que construir

O Mestre chega ao que um Lojista vende sem procurar por ele.

## Bloqueada por

- 06: Comprar de um Lojista

## Critérios de aceite

- [x] O resumo de um Lojista na barra lateral, aberto de um Marcador ou de uma Nota, leva à compra
- [x] A lista de Personagens mostra quem é Lojista e leva à compra
- [x] Quem não tem nada À venda não mostra a opção
- [x] Voltar da compra retorna à tela de origem

## Comments

"Comprar…" fica no resumo do Lojista, na barra lateral, e ao lado dele na lista de Personagens, que diz "NPC, Lojista". O diálogo é o mesmo do Inventário e abre por cima da tela, sem navegar: ao cancelar ou concluir, o Mapa, a Nota, os filtros e a rolagem estão como antes. Quem é Lojista vem de `consultas.ehLojista(id)`, a mesma definição de `compradoresDaVenda`. Nenhum arquivo mudou de formato.

- No editor da Nota, clicar em um link continua abrindo a tela completa do item, onde "Comprar…" está no Inventário, e "Voltar" devolve a Nota na mesma rolagem. O resumo na barra vem de uma Nota lida nela, como a ligada a um Marcador.
- O resumo oferece a compra em qualquer tela, também a partir de um Encontro, menos na tela do próprio Lojista, que já tem o Inventário. O resumo de um Participante do Combate não mudou.
- "Desfazer" aparece ali enquanto a última Transferência for uma que saiu desse NPC, mesmo que tenha sido um presente ou um saque. Vendido o último item, "Comprar…" some, o foco vai para a mensagem e "Desfazer" é o próximo.
- Um PC com itens À venda não ganha a marca nem a opção; a compra dele continua no Inventário.
- A code-review não achou erro grave. Foram corrigidos: "Desfazer" aparecia também para o NPC que só recebeu, um nome longo passaria da borda da lista, a mensagem da compra ficava depois de desfeita em outro lugar, e a condição de ser NPC estava em duas telas. Ficou como está: na barra, um nome muito longo em "Desfazer" é cortado em duas linhas, como nos outros botões dela.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px. Do Marcador, com cancelar, comprar o último item e desfazer só pelo teclado, no tema escuro, e de novo com o mouse no claro; de uma Nota na barra, no escuro, e pela tela da Nota, no claro; da lista, nos dois, com filtro, rolagem e a barra aberta; NPC sem nada À venda, PC com itens À venda, Encontro e Lojista excluído. Não conferido: o app no Windows com a camada nativa de verdade, um Mapa com imagem, um leitor de tela, a busca geral e o resumo no Combate.
