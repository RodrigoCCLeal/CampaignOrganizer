# 01: Inventário em todo Personagem

Status: done
Blocked by: nenhuma

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 1-10)

## O que construir

Todo Personagem, PC ou NPC, tem um Inventário com itens e dinheiro, qualquer que seja a Ficha em uso. O que já está nas Fichas completas passa para ele.

## Bloqueada por

Nenhuma: pode começar já.

## Critérios de aceite

- [x] Um NPC de Ficha simples recebe itens da Biblioteca, itens só com nome e dinheiro
- [x] O Inventário continua o mesmo quando o NPC troca de Ficha simples para completa e de volta
- [x] Uma Campanha da versão atual abre com os mesmos itens, moedas, escolhas e Valores fixados
- [x] Equipar e sintonizar continuam mudando a Ficha completa; a Ficha simples não muda com o Inventário
- [x] A carga total aparece nas duas Fichas, sem penalidade
- [x] "Onde é citado" mostra os Personagens que têm o item, com as duas Fichas
- [x] Testes pela interface pública cobrem a migração, a Ficha simples e a troca de Ficha

## Comments

O Inventário (`itens` e `moedas`) saiu da Ficha completa e passou a `Personagem.inventario`; o formato de `personagens.json` subiu para a versão 17. O módulo `src/regras/inventario.ts` não conhece a Ficha, para servir ao do grupo.

- O dinheiro muda por `acoes.alterarMoedas`, e não mais por `alterarFichaCompleta`. O que oferecer a uma arma ou armadura mágica vem de `consultas.basesDoInventario`, com as duas Fichas.
- Na Ficha simples, dá para marcar Equipado e Sintonizado, e a marca vale ao passar à completa. Ela não mostra o limite de sintonização nem os avisos das regras, que são da completa.
- Retirar um item com a Ficha simples em uso também apaga as escolhas e os Valores fixados dele na completa guardada.
- A code-review achou uma perda de dados que subir a versão levaria a todas as Campanhas: a migração da exaustão, da versão 12, rodava também nas seguintes e zerava o nível. Agora só roda até a 12, com teste.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px: uma Ficha completa da versão 16, um NPC de Ficha simples com itens e moedas, e a troca de Ficha nos dois sentidos. A campanha de Strahd pronta, da versão 16, importa sem falhas. Não conferido: o app no Windows com a camada nativa de verdade, nem o "Citado em" na tela, que os testes cobrem.
