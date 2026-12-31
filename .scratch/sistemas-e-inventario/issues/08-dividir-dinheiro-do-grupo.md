# 08: Dividir o dinheiro do grupo

Status: done
Blocked by: 04

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 14, 15)

## O que construir

O Mestre marca os PCs e divide entre eles, por igual, o dinheiro do grupo.

## Bloqueada por

- 04: Desfazer a última Transferência

## Critérios de aceite

- [x] Só os PCs marcados recebem, e todos recebem o mesmo
- [x] O que não dá para dividir fica com o grupo, e a soma não muda
- [x] A prévia mostra quanto cada um recebe antes de confirmar
- [x] A divisão pode ser desfeita, com a mesma regra da Transferência
- [x] Testes pela interface pública cobrem sobra, moedas diferentes e desfazer

## Comments

A divisão é `acoes.dividirDinheiro(pcs)`, e `consultas.previaDaDivisao(pcs)` diz antes, pelo mesmo cálculo, quanto cada um recebe e quanto fica com o grupo, ou por que seria recusada. Na tela, "Dividir o dinheiro…" fica no Inventário do grupo, se há dinheiro e PC. Nenhum arquivo mudou de formato.

- Cada tipo de moeda é dividido por si, sem trocar um por outro: 10 po e 7 pp entre 4 PCs dão 2 po e 1 pp a cada um, e ficam 2 po e 3 pp. Quem quiser dividir mais troca as moedas à mão.
- Divide-se sempre todo o dinheiro do grupo. Um só PC marcado recebe tudo.
- É recusada, sem mudar nada, se nenhuma moeda dá ao menos uma para cada, se alguém ficaria com moedas demais para contar, ou com um NPC, um PC excluído ou repetido.
- Entra no mesmo registro da Transferência: só a última das duas pode ser desfeita, no Inventário do grupo ou no de qualquer PC que recebeu. `transferenciaADesfazer` dá `de` e `entre` no lugar de `de` e `para`.
- Uma queda entre as gravações, ao dividir ou ao desfazer, deixa o dinheiro nos dois lados, e nunca em nenhum. O Mestre acerta à mão.
- As mensagens de que já não dá para desfazer deixaram de dizer "a Transferência", porque servem às duas.
- A code-review não achou erro de cálculo nem de gravação. Foram corrigidos: um alerta dentro de outra região anunciada, a distinção entre Transferência e divisão repetida em três pontos da tela, e a falta do teste de passar dinheiro para o grupo e logo o dividir. Ficou como está a lista de PCs parecida com a de dividir XP. Em aberto para o glossário: se a divisão é uma Transferência, já que vai de um Inventário para vários.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px, nos temas escuro e claro: divisão com sobra, PC desmarcado e o caso em que não dá. No escuro: o diálogo só pelo teclado, desfazer a partir do grupo e de um PC, e uma Transferência e uma compra se desfazendo. Não conferido: o app no Windows com a camada nativa de verdade, um leitor de tela, e o diálogo com dezenas de PCs.
