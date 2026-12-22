# 07: Texto formatado, links com @ e citações

Status: done
Blocked by: 06

Spec: `.scratch/campaign-organizer/spec.md` (histórias 61-64)

## O que construir

Notas e anotações de Personagens aceitam títulos, listas, negrito e links criados com `@`. Cada item mostra onde é citado.

## Bloqueada por

- 06: Personagens: PC e NPC com imagem e anotações

## Critérios de aceite

- [x] Digitar `@` sugere itens da Campanha pelo nome, e escolher um cria o link
- [x] Clicar no link abre o item
- [x] Mudar o nome do item atualiza o texto exibido do link
- [x] Cada item lista onde é citado, a partir dos links existentes
- [x] O editor é um componente único, reutilizável em outras telas
- [x] Testes pela interface pública cobrem links, mudança de nome e citações
