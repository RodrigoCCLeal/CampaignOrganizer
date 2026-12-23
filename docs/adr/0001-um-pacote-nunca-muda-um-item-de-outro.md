# Um Pacote nunca muda um item de outro

Um livro pode acrescentar algo a uma classe de outro: mais estilos de luta, magias na lista, características que o Mestre decide se usa. Isso entra na Biblioteca como item próprio, do tipo `caracteristica-opcional`, que diz a que classes ou subclasses pertence; o item da classe continua como o livro dele o traz. Assim, cada Pacote vale sozinho e em qualquer ordem de importação, a Referência de cada texto é a do livro de onde ele veio, e a Ficha guarda o que foi escolhido pelo identificador do item, como já faz com talentos e magias, inclusive quando ele não está na Biblioteca.

## Opções consideradas

- **Republicar a classe inteira no Pacote mais novo.** Do mesmo item vale só o do livro mais recente: dois livros que acrescentassem algo à mesma classe se anulariam, e o texto de um sairia com a Referência do outro.
- **Um remendo que altera o item do outro Pacote.** O resultado dependeria de quais Pacotes estão importados e em que ordem, e a página da classe deixaria de ser a do livro.

## Consequências

- As chaves das escolhas de uma classe, como `fighting-style`, e os nomes das características dela passam a ser citados por outros Pacotes. Renomeá-los em um Pacote pronto desliga, sem erro, o que os cita.
- A lista de magias de uma classe vem de dois lados: da magia, que cita a classe, e do Efeito `lista-de-magias`, que cita a magia.
- O tipo serve a qualquer classe. Nenhuma regra de uma classe fica no código.
