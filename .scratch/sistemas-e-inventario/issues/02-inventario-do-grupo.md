# 02: Inventário do grupo

Status: ready-for-agent
Blocked by: 01

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 11, 12)

## O que construir

Cada Campanha tem um Inventário do grupo, junto dos Personagens, onde o Mestre registra o tesouro que ainda não é de ninguém.

## Bloqueada por

- 01: Inventário em todo Personagem

## Critérios de aceite

- [ ] Itens da Biblioteca, itens só com nome e dinheiro podem ser acrescentados, alterados e retirados
- [ ] Ele não aparece como Personagem em listas, Encontros ou Combate
- [ ] Uma Campanha da versão atual abre com ele vazio
- [ ] Ele entra nas cópias de segurança, na exportação, na importação e em "onde é citado"
- [ ] Testes pela interface pública cobrem reabrir, exportar e importar
