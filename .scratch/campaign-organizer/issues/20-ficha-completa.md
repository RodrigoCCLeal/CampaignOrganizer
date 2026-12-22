# 20: Ficha completa com o cálculo base

Status: done
Blocked by: 15, 18

Spec: `.scratch/campaign-organizer/spec.md` (histórias 25, 27)

## O que construir

O Mestre preenche raça, classe, nível e atributos de um PC ou NPC, e a Ficha calcula os valores básicos.

## Bloqueada por

- 15: Biblioteca: demais tipos e formato dos Efeitos
- 18: Ficha simples e NPC criado a partir de Inimigo

## Critérios de aceite

- [x] Calcula modificadores, bônus de proficiência, perícias, salvaguardas, PV, CA sem armadura e iniciativa
- [x] Cada valor mostra de onde vêm suas parcelas
- [x] Só as escolhas e o estado atual são gravados; os valores são recalculados
- [x] Uma Ficha com escolhas faltando continua utilizável
- [x] Testes pela interface pública comparam com exemplos calculados a partir dos livros

## Comments

### Onde ficou a fronteira com a issue 21

- O cálculo base aplica só os Efeitos sem escolha da raça, da sub-raça e da classe que são aumento de atributo com número fixo ou proficiência em perícias e salvaguardas. O atributo digitado é o de antes desses aumentos.
- Ficam para a 21: subclasse, antecedente e talentos (também a escolha e a gravação deles), toda escolha (perícias da classe, Incremento no Valor de Habilidade, estilo de luta), bônus em PV, CA, iniciativa, perícias e salvaguardas, fórmulas de CA, especialização, resistências, recursos e as outras proficiências.
- O que o Personagem já tem e não é aplicado aparece na Ficha em "Ainda fora do cálculo", e cada valor que isso pode mudar é marcado como "parcial", com o motivo. Exemplo: os PV do Anão da Colina, sem a Tenacidade Anã.

### Outras decisões

- `personagens.json` passou à versão 6, com `fichaCompleta`: escolhas e estado atual.
- Os PV depois do 1º nível usam a média do dado; o valor digitado por nível é da issue 28. O deslocamento não é calculado.
- Trocar a raça retira a sub-raça, que era da anterior.
- Sem os PV máximos, os PV atuais podem ser anotados mesmo assim.

### De onde vêm os exemplos dos testes

- Bruenor, guerreiro de 1º nível (atributos, modificadores, PV 13 e bônus +2): exemplo de criação de personagem no capítulo 1 do Livro do Jogador. A sub-raça dele não está no SRD: o teste usa uma inventada, só com Força +2.
- Modificadores e arredondamento para baixo: tabela de valores e modificadores de atributo, no mesmo livro.
- Bônus de proficiência em cada nível: tabela de avanço de personagem, no capítulo 1.
- PV por nível: "Pontos de Vida" do guerreiro e do mago, no capítulo 3; o ajuste quando o modificador de Constituição muda, no capítulo 1.
- Mínimo de 1 PV por nível: errata oficial em inglês do Player's Handbook, conferida só por fontes secundárias na web.
