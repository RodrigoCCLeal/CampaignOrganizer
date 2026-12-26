# 39: Encerrar o Combate e dividir XP

Status: done
Blocked by: 29, 36

Spec: `.scratch/campaign-organizer/spec.md` (histórias 103-105)

## O que construir

Ao encerrar, o estado dos Personagens fica na Ficha, os exemplares de Inimigo somem e o app sugere o XP.

## Bloqueada por

- 29: XP e aviso de novo nível
- 36: Dano e cura no Combate

## Critérios de aceite

- [x] PV, recursos e condições de PCs e NPCs permanecem na Ficha
- [x] Exemplares de Inimigo são descartados
- [x] Em Campanhas por XP, a divisão é sugerida e pode ser ajustada antes de confirmar
- [x] Em Campanhas por marco, não há sugestão
- [x] Testes pela interface pública cobrem os dois tipos de Campanha

## Comments

- **O que conta**: o XP dos adversários com 0 PV, sem o multiplicador de dificuldade. O de um Inimigo vem da Biblioteca, e o de um NPC, da Ficha simples. Quem ainda tem PV aparece desmarcado, para o Mestre incluir uma fuga ou rendição: pela regra, afugentar ou capturar também é derrotar.
- **NPC adversário com Ficha completa** não tem nível de desafio nem XP e fica fora da conta, com o motivo, como nos Encontros. O mesmo vale para quem foi excluído e para o Inimigo ausente da Biblioteca. O Mestre pode compensar mudando o valor de cada PC.
- **NPC aliado conta na divisão**, como manda o Guia do Mestre de 2014 quando a ajuda dele pesou na luta. A parte dele não é registrada, porque NPC não guarda XP. Já vem marcado, por ter lutado; o Mestre desmarca se a ajuda foi pouca. Quem entrou como PC e virou NPC é tratado como aliado.
- **Ajustes**: quem conta, quem recebe e o valor de cada PC. Um valor digitado some se a divisão mudar. A sobra é mostrada, e o Mestre pode dar mais do que o total. Desmarcar "Dar XP aos PCs" encerra sem XP.
- **Encerrar e dar XP valem juntos**: se um PC não puder receber o valor, o Combate continua e ninguém recebe.
- **Ordem das gravações**: primeiro o fim do Combate, depois as Fichas. São dois arquivos, e uma queda bem entre eles deixa o Combate encerrado sem o XP, sem aviso; ele se repõe em "Dividir XP". A ordem contrária deixaria o Combate aberto com o XP já dado, e ele seria dado em dobro sem ninguém notar. Se `combate.json` não puder ser gravado, as Fichas também esperam, até "Tentar de novo" dar certo.
- **Marco**: a confirmação é a de antes, sem falar de XP.
- **Para a issue 35**: a sugestão só vê quem está em `EstadoDoCombate.participantes`. Quem sair da luta precisa continuar no estado, à parte, com os PV que tinha, e entrar em `descreverXpDoCombate`, para um Inimigo derrotado que saiu ainda contar.
- `combate.json` não mudou de versão.
