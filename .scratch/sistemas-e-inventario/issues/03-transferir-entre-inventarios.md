# 03: Transferir itens e dinheiro entre Inventários

Status: ready-for-agent
Blocked by: 02

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 13, 29-32)

## O que construir

O Mestre marca itens e dinheiro de um Inventário e os passa para outro, de Personagem ou do grupo, em um só passo. Serve para dar, repartir e saquear.

## Bloqueada por

- 02: Inventário do grupo

## Critérios de aceite

- [ ] A Transferência aceita vários itens, parte de uma quantidade e dinheiro ao mesmo tempo
- [ ] O item chega desequipado, sem sintonização e fora de venda
- [ ] As quantidades se somam quando o destino já tem um item igual e simples
- [ ] Ao sair a linha inteira, saem as escolhas e os Valores fixados dela; ao sair só parte, eles ficam
- [ ] Uma Transferência recusada não muda nenhum dos dois Inventários
- [ ] Dá para passar de uma vez tudo o que um NPC tem
- [ ] Testes pela interface pública cobrem cada caso acima
