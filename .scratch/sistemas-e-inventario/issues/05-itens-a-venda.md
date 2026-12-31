# 05: Itens À venda e preços

Status: done
Blocked by: 01

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 16-22)

## O que construir

O Mestre marca o que um NPC vende e por quanto, o que faz dele um Lojista.

## Bloqueada por

- 01: Inventário em todo Personagem

## Critérios de aceite

- [x] Cada item do Inventário pode ser marcado como À venda; os demais continuam como de uso próprio
- [x] O preço vem da Biblioteca com o ajuste geral do Lojista, e o definido pelo Mestre vale no lugar dele
- [x] Um item sem preço conhecido pode estar À venda e mostra que falta o preço
- [x] Um item À venda pode ser sem limite de quantidade
- [x] O dinheiro pode ficar "não controlado", que é diferente de zero
- [x] Os preços são guardados na menor moeda, em número inteiro
- [x] Testes pela interface pública cobrem preço da Biblioteca, preço definido, ajuste e arredondamento

## Comments

Um item À venda tem `venda` na linha dele, com o preço do Mestre em peças de cobre e o sem limite. O ajuste geral (`ajusteDePrecos`, de -100 a 1.000%) é do Personagem. `consultas.precosDeVenda(id)` diz o preço de cada item, e a conversão entre moedas fica só em `src/regras/valor-em-moedas.ts`, para a issue 15. `personagens.json` subiu para a versão 18; o arquivo do grupo e o exportado não mudaram de versão.

- O ajuste é arredondado para a peça de cobre mais próxima, com a metade para cima. Só com -100% algo sai de graça. Preço zero definido pelo Mestre vale.
- Uma arma mágica não tem o preço da arma que ela é: falta o preço até o Mestre o definir.
- O que é sem limite não entra na carga, e a tela diz isso. A quantidade de antes fica guardada e volta sem a marca.
- Desmarcar À venda apaga o preço definido e o sem limite, sem perguntar.
- Um PC também pode ter itens À venda; o grupo, não.
- Um NPC começa com dinheiro não controlado. Digitar uma moeda ou receber as do equipamento inicial passa a controlá-lo. Deixar de controlar com moedas registradas pede confirmação, porque as apaga. Na migração, só o NPC com tudo em zero passa a não controlado.
- “Tudo”, na Transferência, deixa de fora o que é sem limite e o dinheiro não controlado (`consultas.tudoParaTransferir`); dá para marcá-los à mão. Só dinheiro, entre dois que não o controlam, é recusado, porque nada mudaria.
- A code-review achou e foram corrigidos: a etapa nova de migração não tinha limite de versão, o que estragaria dados na próxima subida; e um preço como 0,5 po era recusado e deixava o item por 0 po.

Conferido na tela, no navegador, com a camada nativa simulada, a 1024 px e nos dois temas: um Lojista de Ficha simples com preço da Biblioteca, com ajuste, definido e em falta, sem limite, dinheiro controlado e não controlado, um PC, o grupo, e Transferências do Lojista para um PC. A campanha de Strahd pronta, da versão 16, importa sem falhas. Não conferido: o app no Windows com a camada nativa de verdade, um leitor de tela, e a criação guiada na tela.
