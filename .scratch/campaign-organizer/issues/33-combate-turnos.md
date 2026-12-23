# 33: Combate: iniciar e conduzir turnos

Status: done
Blocked by: 31, 32

Spec: `.scratch/campaign-organizer/spec.md` (histórias 80-85, 87)

## O que construir

O Mestre inicia um Combate, por um Encontro, um Marcador ou do zero, define iniciativas e avança os turnos.

## Bloqueada por

- 31: Rolagens digitadas ou feitas no app
- 32: Encontros com dificuldade

## Critérios de aceite

- [x] O Mestre escolhe quais PCs participam
- [x] A iniciativa de cada Participante pode ser digitada ou rolada, e a ordem pode ser ajustada
- [x] Cada exemplar de Inimigo tem nome distinto e PV próprio
- [x] A rodada atual aparece, e é possível avançar e voltar turnos
- [x] Só há um Combate em andamento por Campanha
- [x] O Combate é registrado como sequência de ações
- [x] Testes pela interface pública cobrem as três formas de iniciar, os empates e a troca de rodada

## Comments

- **Encerrar, mínimo.** Como só pode haver um Combate por Campanha, o Mestre ficaria preso ao primeiro até a issue 39. `encerrarCombate` só descarta o Combate, com confirmação, sem resumo nem XP. A 39 deve estendê-lo.
- **Do Marcador**, o Combate parte de um Encontro ligado a ele ou citado nas anotações dele.
- **O Mestre pode começar com iniciativas faltando**: quem não tem fica no fim da ordem.
- **Empate**: quem recebe a iniciativa depois fica atrás de quem já a tinha, e a tela avisa. Reordenar não muda o número.
- **Mudar de lugar quem está agindo não tira o turno dele.** Por isso, descê-lo na ordem pula quem passou à frente nesta rodada, e subi-lo faz os outros agirem de novo. O Mestre corrige com "Próximo turno", "Turno anterior" ou outra mudança na ordem.
- **PV**: cada exemplar já tem os seus, à vista, mas ainda sem ação que os mude (issue 36). Os de um Personagem são os da Ficha: desfazer um dano nele não se resolve só com `combate.json`.
