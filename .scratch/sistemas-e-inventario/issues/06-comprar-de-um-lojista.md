# 06: Comprar de um Lojista

Status: ready-for-agent
Blocked by: 04, 05

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 24-27)

## O que construir

O Mestre abre um Lojista, escolhe quem compra, marca itens e quantidades, vê o total e confirma uma vez.

## Bloqueada por

- 04: Desfazer a última Transferência
- 05: Itens À venda e preços

## Critérios de aceite

- [ ] O total, o que falta e o troco aparecem antes de confirmar
- [ ] O dinheiro é descontado com troco automático entre as moedas
- [ ] Se faltar dinheiro, há um aviso e nada muda
- [ ] O valor final pode ser alterado antes de confirmar, até zero; um item sem preço exige um valor
- [ ] Itens sem limite não diminuem, e o dinheiro não controlado não é somado
- [ ] O grupo também pode comprar
- [ ] A compra inteira pode ser desfeita
- [ ] Testes pela interface pública cobrem troco, falta de dinheiro, preço zero e item sem limite
