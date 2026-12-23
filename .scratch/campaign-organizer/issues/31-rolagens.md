# 31: Rolagens digitadas ou feitas no app

Status: done
Blocked by: 23

Spec: `.scratch/campaign-organizer/spec.md` (histórias 89-92)

## O que construir

O Mestre rola com um clique na Ficha ou digita o resultado do dado físico, para qualquer Personagem ou Inimigo.

## Bloqueada por

- 23: Inventário, equipamento e sintonização

## Critérios de aceite

- [x] Ataques, perícias e salvaguardas podem ser rolados pela Ficha completa, pela simples e pelo Inimigo
- [x] Toda rolagem oferece digitar o valor do dado, com o app somando o bônus
- [x] Há vantagem, desvantagem e rolagem livre como `2d6+3`
- [x] O resultado mostra dados e bônus
- [x] Testes pela interface pública cobrem as duas origens, com dados predefinidos

## Comments

Decisões da implementação:

- **Nada é gravado**: `acoes.rolar` só devolve o resultado, e nenhum arquivo mudou de versão. Os dados do app vêm da porta `acaso`.
- **Dados físicos**: o Mestre digita a soma de cada tipo de dado, como a dos 2d6. Com vantagem ou desvantagem, digita os dois d20 e o app escolhe.
- **O que se rola**: também o dano e o ataque de magia, além do que a issue pede. No Inimigo e na Ficha simples, todas as salvaguardas e perícias, com ou sem proficiência, e o ataque e os danos de cada característica, também no resumo da barra.
- **Vantagem**: vale só para uma rolagem com um só d20 e fica escolhida até o Mestre mudá-la ou fechar a bandeja. O app não a escolhe sozinho: mostra o aviso que a Ficha já tem, como a desvantagem em Furtividade pela armadura.
- **Tela**: o resultado aparece em uma bandeja embaixo da área central, para não tomar a barra lateral de onde o Mestre pode estar rolando.
- **Fora desta issue**: o acerto crítico não dobra os dados (há a rolagem livre), e nada é aplicado aos PV, o que fica para a 36. A iniciativa fica para a 33. Não há histórico de rolagens.
