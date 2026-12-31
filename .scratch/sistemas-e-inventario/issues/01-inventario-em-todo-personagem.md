# 01: Inventário em todo Personagem

Status: ready-for-agent
Blocked by: nenhuma

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 1-10)

## O que construir

Todo Personagem, PC ou NPC, tem um Inventário com itens e dinheiro, qualquer que seja a Ficha em uso. O que já está nas Fichas completas passa para ele.

## Bloqueada por

Nenhuma: pode começar já.

## Critérios de aceite

- [ ] Um NPC de Ficha simples recebe itens da Biblioteca, itens só com nome e dinheiro
- [ ] O Inventário continua o mesmo quando o NPC troca de Ficha simples para completa e de volta
- [ ] Uma Campanha da versão atual abre com os mesmos itens, moedas, escolhas e Valores fixados
- [ ] Equipar e sintonizar continuam mudando a Ficha completa; a Ficha simples não muda com o Inventário
- [ ] A carga total aparece nas duas Fichas, sem penalidade
- [ ] "Onde é citado" mostra os Personagens que têm o item, com as duas Fichas
- [ ] Testes pela interface pública cobrem a migração, a Ficha simples e a troca de Ficha
