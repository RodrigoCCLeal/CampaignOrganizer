# 25: PV, espaços, recursos e condições na Ficha completa

Status: done
Blocked by: 24

Spec: `.scratch/campaign-organizer/spec.md` (histórias 36)

## O que construir

O Mestre acompanha o estado do Personagem: PV, espaços de magia, recursos e condições.

## Bloqueada por

- 24: Magias na Ficha

## Critérios de aceite

- [x] PV atuais e temporários seguem as regras de 2014 ao receber dano e cura
- [x] Espaços de magia e recursos mostram usados e disponíveis
- [x] Condições podem ser marcadas e mostram seu texto
- [x] O estado é mantido ao fechar e reabrir
- [x] Testes pela interface pública cobrem dano com PV temporários e gasto de recursos

## Comments

Decisões da implementação:

- **Dano e cura**: `receberDano` e `receberCura` valem para as duas Fichas. O dano já vem com resistências e metades, que são da issue 36. PV temporários não se somam: o campo troca o valor, e a tela lembra a regra.
- **Usados**: ficam em `estado.gastos` da Ficha completa, pela chave do total (`espacos:1`, `recurso:second-wind`). O que o Personagem deixa de ter continua guardado e volta com ele. `personagens.json` passou à versão 11.
- **Texto das condições**: tradução própria do SRD 5.1. Uma condição marcada já aparece com o texto aberto.
- **Fora desta issue**: os usos de magias concedidas por Efeitos não têm conta, e o nível de exaustão não é guardado (só a condição marcada). Dados de vida gastos ficam para a issue 26; cair a 0 PV e testes contra a morte, para a 38.
