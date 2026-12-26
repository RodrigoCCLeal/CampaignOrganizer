# 35: Reforços, fugas e resumo do Participante

Status: done
Blocked by: 34

Spec: `.scratch/campaign-organizer/spec.md` (histórias 86, 88)

## O que construir

O Mestre adiciona e remove Participantes durante a luta e vê na barra lateral quem está agindo.

## Bloqueada por

- 34: Desfazer e retomar o Combate

## Critérios de aceite

- [x] Um Participante novo entra na ordem conforme sua iniciativa
- [x] Remover o Participante do turno atual passa ao próximo
- [x] A barra lateral mostra a Ficha ou o Inimigo do turno atual, com rolagens clicáveis
- [x] As ações podem ser desfeitas
- [x] Testes pela interface pública cobrem entrada e saída em vários pontos da ordem

## Comments

- **Entrar**: cada um fica no lugar da sua iniciativa, pela mesma regra de `definirIniciativa` (no empate, depois de quem já luta), sem mudar o turno nem a ordem dos outros. Uma iniciativa vale para todos os exemplares do Inimigo que entram juntos; em branco, entram no fim, até o Mestre defini-la. Os nomes novos não repetem os de quem está ou já esteve na luta.
- **Sair**: quem estava no turno passa ao próximo, com virada de rodada se era o último. O único que resta não sai: encerra-se o Combate ou entra alguém antes.
- **Quem saiu pode voltar**, seja Personagem ou Inimigo, por "Trazer de volta", com a iniciativa e o lado que tinha. O exemplar volta com os PV com que saiu; os de um Personagem são os da Ficha. Por isso um Personagem que saiu não entra de novo pelos Reforços. Limitação: um NPC que saiu como adversário não volta como aliado.
- **XP**: quem saiu continua no estado, em `sairam`, e na sugestão. O derrotado conta, o fugitivo aparece desmarcado e o PC pode receber. A tela diz quem saiu.
- **Barra lateral**: começa a mostrar quem está no turno na 1ª rodada, ou ao retomar um Combate sem nada consultado, sem tirar o foco da tela. Depois acompanha o turno. Se o Mestre abriu outro resumo, ele fica, com "Mostrar quem está no turno" quando é o de um Participante. Se fechou a barra, ela não reabre sozinha; o nome na lista a abre.
- **Rolagens**: ataques, salvaguardas e perícias saem com o nome do Participante, e continuam disponíveis para quem saiu. Com o Inimigo ausente da Biblioteca ou o Personagem excluído, resta o que o Combate guarda, com o motivo.
- `combate.json` passou à versão 4; os das versões 1 a 3 continuam abrindo.
- **Para as issues 37 e 38**: tirar quem está no turno muda o turno sem uma ação `avancar`. O que depende do fim ou do começo de um turno precisa considerar também `sair`. Uma ação nova em Participante usa `acharNaLuta`, que não acha quem saiu.
- **Fora desta issue**: ao confirmar um diálogo que some junto com a tela, o console registra um erro em `aoFecharDialogo`, de `Confirmacao.svelte`, que já existia. Não vi efeito na tela.
