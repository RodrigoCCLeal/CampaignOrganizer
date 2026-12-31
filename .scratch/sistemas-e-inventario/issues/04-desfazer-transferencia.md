# 04: Desfazer a última Transferência

Status: ready-for-agent
Blocked by: 03

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 33)

## O que construir

Logo após confirmar uma Transferência, o Mestre pode desfazê-la inteira.

## Bloqueada por

- 03: Transferir itens e dinheiro entre Inventários

## Critérios de aceite

- [ ] Os dois Inventários voltam ao que eram, inclusive itens equipados, sintonização, escolhas e Valores fixados
- [ ] Só a última pode ser desfeita, e só enquanto nenhum dos dois Inventários tiver mudado depois dela
- [ ] Quando não é mais possível, a opção some ou diz por quê
- [ ] Testes pela interface pública cobrem desfazer e a recusa após uma mudança
