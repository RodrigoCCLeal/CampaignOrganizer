# 03: Transferir itens e dinheiro entre Inventários

Status: done
Blocked by: 02

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 13, 29-32)

## O que construir

O Mestre marca itens e dinheiro de um Inventário e os passa para outro, de Personagem ou do grupo, em um só passo. Serve para dar, repartir e saquear.

## Bloqueada por

- 02: Inventário do grupo

## Critérios de aceite

- [x] A Transferência aceita vários itens, parte de uma quantidade e dinheiro ao mesmo tempo
- [x] O item chega desequipado, sem sintonização e fora de venda
- [x] As quantidades se somam quando o destino já tem um item igual e simples
- [x] Ao sair a linha inteira, saem as escolhas e os Valores fixados dela; ao sair só parte, eles ficam
- [x] Uma Transferência recusada não muda nenhum dos dois Inventários
- [x] Dá para passar de uma vez tudo o que um NPC tem
- [x] Testes pela interface pública cobrem cada caso acima

## Comments

A Transferência é `acoes.transferir({ de, para, linhas, moedas })`. Na tela, o botão "Transferir…" fica em todo Inventário, menos na criação guiada, onde só há o equipamento inicial; "Tudo" marca itens e dinheiro de uma vez.

- O item chega fora de venda por construção: a linha nova é montada campo por campo, só com o que passa. A marca "À venda" vem na issue 05, e o teste dela também.
- Duas linhas iguais e simples que saem juntas chegam somadas em uma só. Se a soma passar de 99.999, a Transferência é recusada.
- Entre um Personagem e o grupo mudam dois arquivos. O do destino é gravado antes, e o da origem espera por ele, mesmo que falhe. Se o app cair entre os dois, o que passou aparece nos dois Inventários e o Mestre retira a sobra; nada some. O app não avisa dessa sobra ao reabrir.
- O `Gravador` só guardava o conteúdo mais recente de cada arquivo. Com idas e vindas entre o grupo e um Personagem antes de o disco responder, isso perderia um item em uma queda, o que um teste reproduziu. Agora ele guarda também o conteúdo anterior quando a ordem precisa dele.
- As ações de Inventário, que escolhiam entre o grupo e um Personagem em cinco pontos, foram reunidas em `src/regras/inventarios.ts`.
- A code-review achou e foram corrigidos: lentidão do `Gravador` após dezenas de idas e vindas com o disco falhando, um campo de moedas ilegível que contava como nenhuma, e o diálogo que abria com o Inventário vazio.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px: de PC para PC com parte de uma quantidade e dinheiro, e recusas, no tema escuro; de um NPC de Ficha simples para o grupo com "Tudo", o Inventário do grupo e o da criação guiada, no claro; o da Ficha completa, nos dois. Não conferido: o app no Windows com a camada nativa de verdade, um leitor de tela, e o diálogo com dezenas de itens.
