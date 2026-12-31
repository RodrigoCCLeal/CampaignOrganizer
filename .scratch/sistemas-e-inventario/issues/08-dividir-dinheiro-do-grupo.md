# 08: Dividir o dinheiro do grupo

Status: ready-for-agent
Blocked by: 04

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 14, 15)

## O que construir

O Mestre marca os PCs e divide entre eles, por igual, o dinheiro do grupo.

## Bloqueada por

- 04: Desfazer a última Transferência

## Critérios de aceite

- [ ] Só os PCs marcados recebem, e todos recebem o mesmo
- [ ] O que não dá para dividir fica com o grupo, e a soma não muda
- [ ] A prévia mostra quanto cada um recebe antes de confirmar
- [ ] A divisão pode ser desfeita, com a mesma regra da Transferência
- [ ] Testes pela interface pública cobrem sobra, moedas diferentes e desfazer
