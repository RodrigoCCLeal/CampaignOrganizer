# 29: XP e aviso de novo nível

Status: done
Blocked by: 28

Spec: `.scratch/campaign-organizer/spec.md` (histórias 38)

## O que construir

Em Campanhas por XP, o Mestre registra XP e é avisado de quem pode subir de nível.

## Bloqueada por

- 28: Subida de nível

## Critérios de aceite

- [x] XP pode ser dado a um PC ou dividido no grupo
- [x] O aviso segue a tabela de 2014 e leva à subida de nível
- [x] Em Campanhas por marco, nada de XP aparece
- [x] Testes pela interface pública cobrem os limites da tabela

## Comments

Decisões da implementação:

- **Onde fica**: o total está no Personagem, fora da Ficha, e `personagens.json` passou à versão 16. Quem já existia abre sem XP registrado.
- **Sem registro não é zero**: um PC criado já em nível alto não gera aviso, e a conta parte do mínimo do nível dele (6.500 no 5º) quando recebe XP. Um total menor que o do nível é mantido, e a Ficha diz.
- **O nível não muda sozinho**: o aviso aparece na Ficha, na lista e no Resumo. Na Ficha e na lista, um botão leva à subida de nível, que é um nível por vez. No 20º não há aviso. Conta o nível da Ficha, que é o total: o app só tem uma classe por Personagem.
- **Divisão**: em "Dividir XP", na lista de Personagens, entre os PCs escolhidos, arredondada para baixo. O que sobra é mostrado e ninguém recebe.
- **Correção**: na Ficha, pelo total digitado ou por "Retirar XP", que para em zero. O campo em branco volta a ser "não registrado".
- **Marco**: nada de XP dos PCs aparece na Ficha, na lista ou no Resumo, e as ações o recusam. O tipo de evolução pode mudar depois de criada a Campanha; o XP guardado volta com ele. O mesmo vale para um PC que vira NPC.
- **Encontros e Inimigos por marco**: a dificuldade de um Encontro e o XP de um Inimigo continuam à vista, porque são a medida da regra, e não a evolução dos PCs.
- **Para a issue 39**: `acoes.darXp` aceita um valor por PC, de uma vez, e `dividirXp` (`src/regras/xp.ts`) é a conta pura.
