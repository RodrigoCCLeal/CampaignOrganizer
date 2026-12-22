# 07: Texto formatado, links com @ e citações

Status: ready-for-agent
Blocked by: 06

Spec: `.scratch/campaign-organizer/spec.md` (histórias 61-64)

## O que construir

Notas e anotações de Personagens aceitam títulos, listas, negrito e links criados com `@`. Cada item mostra onde é citado.

## Bloqueada por

- 06: Personagens: PC e NPC com imagem e anotações

## Critérios de aceite

- [ ] Digitar `@` sugere itens da Campanha pelo nome, e escolher um cria o link
- [ ] Clicar no link abre o item
- [ ] Mudar o nome do item atualiza o texto exibido do link
- [ ] Cada item lista onde é citado, a partir dos links existentes
- [ ] O editor é um componente único, reutilizável em outras telas
- [ ] Testes pela interface pública cobrem links, mudança de nome e citações
