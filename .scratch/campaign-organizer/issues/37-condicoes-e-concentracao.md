# 37: Condições e concentração no Combate

Status: done
Blocked by: 36

Spec: `.scratch/campaign-organizer/spec.md` (histórias 96-98)

## O que construir

O app lembra a duração das condições e o teste de concentração.

## Bloqueada por

- 36: Dano e cura no Combate

## Critérios de aceite

- [x] Condições têm duração em rodadas ou sem prazo, com aviso ao acabar
- [x] O texto da condição está a um clique
- [x] Dano em quem está concentrado mostra a CD correta
- [x] São lembretes: nada é bloqueado
- [x] Testes pela interface pública cobrem fim da duração e CD da concentração

## Comments

- **Duração**: cada rodada é um turno inteiro de quem sofre a condição, e ela acaba no fim do último. Marcada no próprio turno dele, o turno em andamento não conta. O fim é uma rodada certa do Combate: mudar a ordem, receber reforços ou sair da luta não a encurta nem alonga. Se ele perder a vez na última rodada, ela acaba no fim da rodada. As que acabam no turno de quem as causou ficam por conta do Mestre.
- **Ao acabar, a condição não sai sozinha**: fica marcada, com um lembrete, até o Mestre escolher "Tirar" ou "Manter sem prazo". O lembrete se refaz do estado: continua ao reabrir, e some ao voltar o turno ou desfazer.
- **Personagens**: a condição é a da Ficha, e o prazo, do Combate. A marcada antes da luta aparece sem prazo. A tirada direto na Ficha não avisa. Limitação: se o Mestre a tirar e marcar de novo, as duas vezes direto na Ficha e na mesma luta, volta a valer o prazo antigo.
- **Texto**: o do SRD 5.1 em tradução própria, que já vem no app, com a atribuição na Biblioteca. Funciona sem Pacote importado. Abre ao clicar na condição, na linha do Participante.
- **Concentração**: cada aplicação de dano pede um teste por alvo, com CD 10 ou metade do valor aplicado, mesmo absorvido por PV temporários. O Mestre rola pela Bandeja e diz "Manteve" ou "Perdeu": o app não decide pelo total. Com 0 PV ou incapacitado, o lembrete do fim toma o lugar dos testes. Uma segunda magia substitui a primeira.
- **Quem saiu da luta** não tem lembretes; se voltar, eles voltam.
- `combate.json` passou à versão 5; os das versões 1 a 4 continuam abrindo.
- **Para a issue 38**: um lembrete novo entra em `LembreteDoCombate` e em `LembretesDoCombate.svelte`. `ParticipanteNaLuta.agiuAte` diz a última rodada em que ele terminou um turno, também quando ele sai no próprio turno.
