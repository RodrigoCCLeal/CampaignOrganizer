# 11: Divisão entre o comum e o Sistema

Status: done
Blocked by: 10

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35, 38)

## O que construir

Existe um lugar definido para tudo o que é de um Sistema, com o D&D 5e como o primeiro. A forma nova convive com a antiga, para que as próximas issues movam uma parte por vez.

## Bloqueada por

- 10: Conferência e entrega do Inventário

## Critérios de aceite

- [x] O que um Sistema fornece ao comum está definido em um só lugar, conforme a spec e o ADR 0002
- [x] Um primeiro uso pequeno já passa pela divisão, do módulo de regras até a tela
- [x] Nada é previsto para Sistemas além dos cinco da spec
- [x] A documentação de desenvolvimento explica a divisão
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

Cada Sistema é um objeto que cumpre `DefinicaoDeSistema` (`src/regras/definicao-de-sistema.ts`). O do D&D 5e está em `src/regras/sistemas/dnd5e/definicao.ts`, e só `sistemas.ts` conhece a lista. O primeiro uso são as formas de evolução, por `consultas.evolucoesDoSistema(id)`, em Nova Campanha e nos dados da Campanha. Nenhum arquivo mudou de formato.

- Foi descartada uma tabela por assunto em cada módulo comum: espalharia o que é de um Sistema e faria o comum citar cada um pelo nome.
- A verificação de isolamento não foi estendida. Além dos 46 módulos que importam `dnd5e.ts`, 11 dependem do D&D 5e por outros, como `inimigo.ts` e `equipamento.ts`. Ao mover esses arquivos, a lista de exceções cresceria em vez de só diminuir. Fica na issue 18.
- Para a issue 12: `acharDefinicao(id)` dá a definição de um Sistema, e `acharSistema` deixou de existir. `biblioteca.ts` ainda usa `sistemas[0]`. `consultas.sistemas()` e `campanha.sistema` continuam só com `id` e `nome`, e um teste exige isso; o que a tela precisar a mais vem de uma consulta. Os passos para mover uma parte estão em `docs/desenvolvimento.md`.
- Para as issues 20 e 36: Nova Campanha ainda começa em "Por XP", e a recusa ainda diz "por XP ou por marco". No Cthulhu, que não tem essa escolha, `Campanha.evolucao` e o que é gravado dela precisam ser decididos.
- A code-review não achou erro grave. Foram corrigidas três imprecisões da documentação e uma consulta indireta. Os dois pontos acima, também dela, ficaram para quando houver um Sistema que os use.

Conferido no navegador, com a camada nativa simulada, a 1024 px e nos dois temas: Nova Campanha e a tela de uma Campanha existente têm os mesmos elementos, textos, posições e cores de antes; criar por marco, trocar a evolução, fechar e reabrir. Não conferido: o app no Windows com a camada nativa de verdade e a campanha de Strahd.
