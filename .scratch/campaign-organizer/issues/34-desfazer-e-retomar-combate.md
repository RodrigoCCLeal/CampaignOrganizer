# 34: Desfazer e retomar o Combate

Status: done
Blocked by: 33

Spec: `.scratch/campaign-organizer/spec.md` (histórias 101, 102)

## O que construir

O Mestre desfaz a última ação do Combate e retoma uma luta interrompida.

## Bloqueada por

- 33: Combate: iniciar e conduzir turnos

## Critérios de aceite

- [x] É possível desfazer várias ações em sequência, até o início do Combate
- [x] Fechar e reabrir o app volta ao mesmo turno e estado
- [x] Novas ações de Combate passam a ser desfeitas sem mecanismo próprio
- [x] Testes pela interface pública cobrem desfazer e retomar

## Comments

- **Desfazer é tirar a última ação.** Como tudo é refeito das ações, um tipo novo já nasce desfeito. O histórico vai inteiro no arquivo, sem limite, para dar para voltar ao início: cada ação guarda só o que mudou, e 2 mil turnos somam cerca de 100 KB.
- **Fichas.** Uma ação que as muda leva em `fichas` os campos do estado que mudaram, antes e depois. Nenhuma ação de hoje faz isso: a primeira será o dano (issue 36). Aqui, a volta é testada com um arquivo de Combate que já as traz.
- **O que o Mestre mudou na Ficha depois da ação não se perde.** Ao desfazer, um campo que já não está como a ação deixou fica como está, os outros voltam, e um aviso diz qual ficou. O app não tenta descontar o dano do valor novo: se o Mestre já corrigiu os PV à mão, somar de volta daria um número errado.
- **Personagem excluído ou com outra Ficha** não impede de desfazer: o aviso diz que a Ficha dele não voltou.
- **"Turno anterior" não é desfazer**: é uma ação a mais, que também pode ser desfeita. Encerrar o Combate continua sem volta. Não há "refazer".
- O botão "Desfazer" diz qual é a ação, para quem reabre o app dias depois.
