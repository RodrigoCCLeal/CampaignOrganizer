# Cada Sistema é escrito no código

O aplicativo passa a ter cinco Sistemas: D&D 5e (2014), Tormenta 20, Call of Cthulhu 7e, Cyberpunk Red e Pathfinder 2e. Cada um é um módulo de código, com os próprios cálculos de Ficha, tipos de item da Biblioteca, Efeitos, moedas e regras de Combate. O que é comum, como Campanha, Mapas, Notas, links e Inventário, não conhece nenhum deles. Queremos cada Sistema completo, com criação guiada e Ficha calculada, e as regras são diferentes demais para caber em uma só descrição: o Cthulhu, por exemplo, não tem classe nem nível.

## Opções consideradas

- **Um construtor de Sistemas, com campos e fórmulas definidos pelo Mestre.** Seria outro produto, e exigiria as fórmulas livres que decidimos não ter.
- **Um Sistema descrito em arquivo, como um Pacote.** Acrescentar um Sistema não exigiria código, mas criação, evolução e Combate acabariam em uma linguagem de regras própria, mais difícil de testar que TypeScript.
- **Fichas genéricas, só de campos digitados.** Baratas, mas sem cálculo nem criação guiada.

## Consequências

- Acrescentar um Sistema é trabalho de desenvolvimento, e não de quem usa o aplicativo.
- O D&D 5e, que hoje aparece em boa parte do módulo de regras, precisa ser separado do que é comum antes do segundo Sistema.
- Regras parecidas podem se repetir entre Sistemas. É preferível a uma regra comum cheia de exceções.
- Os Pacotes continuam trazendo só conteúdo, e cada um pertence a um Sistema.
