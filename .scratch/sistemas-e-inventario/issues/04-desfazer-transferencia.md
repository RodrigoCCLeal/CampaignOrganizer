# 04: Desfazer a última Transferência

Status: done
Blocked by: 03

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 33)

## O que construir

Logo após confirmar uma Transferência, o Mestre pode desfazê-la inteira.

## Bloqueada por

- 03: Transferir itens e dinheiro entre Inventários

## Critérios de aceite

- [x] Os dois Inventários voltam ao que eram, inclusive itens equipados, sintonização, escolhas e Valores fixados
- [x] Só a última pode ser desfeita, e só enquanto nenhum dos dois Inventários tiver mudado depois dela
- [x] Quando não é mais possível, a opção some ou diz por quê
- [x] Testes pela interface pública cobrem desfazer e a recusa após uma mudança

## Comments

`acoes.desfazerTransferencia()` desfaz, e `consultas.transferenciaADesfazer()` diz entre quem foi, ou `null` se já não dá. O registro fica só na memória, em `Inventarios`: como era e como ficou cada Inventário que mudou. Nenhum arquivo mudou de formato.

- Da Ficha, voltam só as escolhas e os Valores fixados das linhas que saíram. PV, nível, anotações e o que mais mudou depois ficam como estão.
- O que vale é o estado, e não o histórico: um Inventário mudado e posto de volta à mão exatamente como estava, ou um Personagem restaurado da Lixeira como foi excluído, ainda permite desfazer, porque nada se perde.
- Uma escolha ou um Valor fixado feito depois em uma linha que chegou impede. Em uma linha que já estava lá, não, e continua.
- Uma Transferência recusada não apaga a possibilidade de desfazer a anterior.
- Entre um Personagem e o grupo, quem recebe de volta é gravado antes: uma queda pode deixar o item nos dois, nunca em nenhum.
- Na tela, "Desfazer a Transferência de X para Y" fica ao lado de "Transferir…", nos dois Inventários, enquanto valer. Na criação guiada, que não tem Transferência, não aparece.
- A code-review não achou perda de dados. Foram corrigidos: a mensagem que culpava o Inventário quando o que mudou foi uma escolha, dois textos desatualizados e a falta do teste de importar por cima.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px: de PC para PC com um item equipado e sintonizado, no tema escuro; de um NPC para o grupo com "Tudo", no claro; e a opção sumindo após uma mudança, nos dois. Não conferido: o app no Windows com a camada nativa de verdade, um leitor de tela, e a mensagem de recusa na tela, porque a opção some antes; os testes a cobrem.
