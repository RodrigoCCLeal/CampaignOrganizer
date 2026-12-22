# 12: Exclusão com aviso e Lixeira

Status: ready-for-agent
Blocked by: 11

Spec: `.scratch/campaign-organizer/spec.md` (histórias 106-110)

## O que construir

Excluir um item avisa onde ele é usado e o manda para a Lixeira da Campanha, de onde pode voltar.

## Bloqueada por

- 11: Links do Marcador com resumo na barra lateral

## Critérios de aceite

- [ ] O aviso lista os itens que apontam para o excluído
- [ ] Links para ele aparecem como "item excluído"
- [ ] Restaurar reativa todos os links
- [ ] Apagar de vez pede confirmação e remove também a imagem, se nenhum outro item a usar
- [ ] Testes pela interface pública cobrem excluir, restaurar e apagar de vez
