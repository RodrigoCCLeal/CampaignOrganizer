# 06: Comprar de um Lojista

Status: done
Blocked by: 04, 05

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 24-27)

## O que construir

O Mestre abre um Lojista, escolhe quem compra, marca itens e quantidades, vê o total e confirma uma vez.

## Bloqueada por

- 04: Desfazer a última Transferência
- 05: Itens À venda e preços

## Critérios de aceite

- [x] O total, o que falta e o troco aparecem antes de confirmar
- [x] O dinheiro é descontado com troco automático entre as moedas
- [x] Se faltar dinheiro, há um aviso e nada muda
- [x] O valor final pode ser alterado antes de confirmar, até zero; um item sem preço exige um valor
- [x] Itens sem limite não diminuem, e o dinheiro não controlado não é somado
- [x] O grupo também pode comprar
- [x] A compra inteira pode ser desfeita
- [x] Testes pela interface pública cobrem troco, falta de dinheiro, preço zero e item sem limite

## Comments

A compra é `acoes.comprar({ de, para, linhas, valorFinal })`, uma Transferência com pagamento, e `consultas.previaDaCompra` diz antes, pelo mesmo cálculo, o total, o que falta, as moedas entregues, o troco e por que seria recusada. Na tela, o botão "Comprar…" fica ao lado de "Transferir…" em todo Personagem com itens À venda. Nenhum arquivo mudou de formato.

- Paga-se com o valor exato, se as moedas o dão; senão, com o mínimo a mais, e o troco volta em po, pp e pc. Platina e electro de quem compra podem ser gastos, mas nunca vêm de troco. Entre formas exatas, vão as moedas maiores.
- Quem vende dá do troco as moedas que tem; para o resto, troca uma maior das dele. O valor total sobe exatamente o preço.
- O valor final é uma quantia em uma só moeda, como 2,5 po, e aceita zero. Em branco, vale o total.
- Entre um Personagem e o grupo, quem recebe os itens é gravado antes, e ao desfazer também. Se o app cair entre os dois, os itens ficam nos dois Inventários e o dinheiro já saiu de um lado sem chegar ao outro; o Mestre acerta à mão. Na ordem contrária, os itens sumiriam. O app não avisa disso ao reabrir.
- A lista da compra rola, sem busca própria.
- A code-review achou e foram corrigidos: uma peça de ouro que sumia se quem vende tivesse moedas no limite do que dá para contar, a tela que escrevia o dinheiro por conta própria, nomes que confundiam quem recebe os itens com quem recebe o dinheiro, e comentários desatualizados. Ficou como está a lista de itens parecida nos diálogos de comprar e de transferir.

Conferido na tela, no navegador, com a camada nativa simulada e a 1024 px. No tema escuro: compra com troco, falta de dinheiro, valor final mudado e zero, item sem preço e sem limite, compra do grupo, comprador que não controla o dinheiro, 40 linhas, compra de tudo e desfazer. No claro: 40 linhas, troco e falta de dinheiro. Não conferido: o app no Windows com a camada nativa de verdade, um leitor de tela, e um PC como vendedor na tela, que os testes cobrem.
