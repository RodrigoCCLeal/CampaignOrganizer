# 26: Descanso curto e longo

Status: done
Blocked by: 25

Spec: `.scratch/campaign-organizer/spec.md` (histórias 44, 45)

## O que construir

O Mestre aplica um descanso a um PC ou ao grupo e recupera tudo de uma vez.

## Bloqueada por

- 25: PV, espaços, recursos e condições na Ficha completa

## Critérios de aceite

- [x] O descanso curto permite gastar dados de vida, com resultado digitado ou rolado no app
- [x] O descanso longo recupera PV, metade dos dados de vida, espaços e recursos, conforme as regras de 2014
- [x] Cada recurso volta no descanso indicado em seu Efeito
- [x] O Mestre vê o que será recuperado antes de confirmar
- [x] Testes pela interface pública cobrem os dois descansos para um PC e para o grupo

## Comments

Decisões da implementação:

- **Exaustão com nível (decisão nossa, que o usuário pode rever)**: o estado das duas Fichas guarda o nível, de 0 a 6, e quem só tinha a condição marcada passou ao 1º. O descanso longo reduz 1 nível, mostrado na prévia. Isso supõe que o Personagem comeu e bebeu; se não, o Mestre volta o nível na Ficha. Os efeitos de cada nível continuam fora das contas: a partir do 4º, a prévia avisa que os PV máximos caem à metade. `personagens.json` passou à versão 13.
- **Dados de vida**: um por nível, do tipo da classe, com os gastos ao lado dos espaços e recursos. São gastos um a um, digitados ou rolados no app, e cada um cura o que deu mais o modificador de Constituição, nunca menos de 0.
- **Descanso longo**: devolve todos os PV, espaços e recursos, também os do que o Personagem deixou de ter, e até metade dos dados de vida (mínimo 1). Os PV temporários acabam, como nas regras de 2014. As outras condições não mudam.
- **Quem não se beneficia**: com 0 PV, do longo; no 6º nível de exaustão, de nenhum. No grupo, ele fica como estava e os outros descansam.
- **Onde fica**: na Ficha completa e, para o grupo, na tela de Personagens, com todos os PCs e a opção de tirar algum. Um NPC com Ficha completa também descansa; a Ficha simples não tem descanso.
- **Fora desta issue**: o limite de um descanso longo a cada 24 horas não é controlado, e o descanso aplicado não pode ser desfeito.
