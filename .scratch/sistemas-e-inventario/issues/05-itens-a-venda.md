# 05: Itens À venda e preços

Status: ready-for-agent
Blocked by: 01

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 16-22)

## O que construir

O Mestre marca o que um NPC vende e por quanto, o que faz dele um Lojista.

## Bloqueada por

- 01: Inventário em todo Personagem

## Critérios de aceite

- [ ] Cada item do Inventário pode ser marcado como À venda; os demais continuam como de uso próprio
- [ ] O preço vem da Biblioteca com o ajuste geral do Lojista, e o definido pelo Mestre vale no lugar dele
- [ ] Um item sem preço conhecido pode estar À venda e mostra que falta o preço
- [ ] Um item À venda pode ser sem limite de quantidade
- [ ] O dinheiro pode ficar "não controlado", que é diferente de zero
- [ ] Os preços são guardados na menor moeda, em número inteiro
- [ ] Testes pela interface pública cobrem preço da Biblioteca, preço definido, ajuste e arredondamento
