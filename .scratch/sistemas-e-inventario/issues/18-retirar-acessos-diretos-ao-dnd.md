# 18: Retirar os acessos diretos ao D&D 5e

Status: ready-for-agent
Blocked by: 17

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35)

## O que construir

Nada do que é comum usa o D&D 5e diretamente, e uma verificação automática impede que volte a usar.

## Bloqueada por

- 17: Telas conforme o Sistema da Campanha

## Critérios de aceite

- [ ] A forma antiga, mantida durante a mudança, foi removida
- [ ] A verificação do projeto falha se o comum citar um Sistema ou se um Sistema citar outro
- [ ] Uma cópia da campanha de Strahd abre, com Fichas, Combate e Biblioteca iguais
- [ ] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela
