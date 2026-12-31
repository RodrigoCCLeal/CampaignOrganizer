# 15: Moedas, carga e preços por Sistema

Status: done
Blocked by: 11

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 8, 9)

## O que construir

O Inventário e a Transferência ficam comuns, e o Sistema diz quais são as moedas, quanto valem, como se mede a carga e que valor sugerir em uma venda.

## Bloqueada por

- 11: Divisão entre o comum e o Sistema

## Critérios de aceite

- [x] Inventário e Transferência não conhecem as moedas do D&D 5e
- [x] O Sistema pode decidir quanto uma compra desconta
- [x] Preços, troco, divisão e carga do D&D 5e continuam iguais
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

O Inventário, a Transferência, a compra, a venda, a divisão e o desfazer usam só `DefinicaoDeSistema.inventario`. As contas de moedas são da classe `Dinheiro` (`valor-em-moedas.ts`), que cada Sistema monta com as suas moedas. No D&D 5e, isso está em `sistemas/dnd5e/`: `dinheiro.ts`, `inventario.ts` e `inventario-da-ficha.ts`, com `equipamento.ts` e `equipados.ts`, que mudaram de pasta. Nenhum formato gravado mudou.

- `descontoDaCompra` recebe o valor e a Ficha completa de quem compra (`null` se é o grupo ou se ele não usa a completa) e devolve quanto sai do dinheiro, de 0 ao valor inteiro. O D&D 5e desconta tudo. Uma venda a um Lojista não passa por ele.
- `inventario-do-grupo.json` é lido depois de conhecer o Sistema da Campanha. Sem o arquivo, nasce vazio com as moedas dele.
- Em uma pasta sem `campanha.json` legível, as moedas e os itens do Inventário também não são conferidos, como as Fichas desde a 13. Só a mensagem muda; a Campanha não abre e nada é alterado.
- Uma moeda que não é do Sistema é recusada ao alterar as moedas e em uma Transferência. O tipo não impede mais, porque a chave é uma `string`.
- O tipo `Moedas` de `index.ts` continua o do D&D 5e, para os testes. As ações aceitam as moedas de qualquer Sistema.
- Para a issue 17: ainda são fixos na tela os textos "Peso total", "Peso de um, em kg", "com as moedas", "Acrescentar um equipamento ou item mágico", "Equipamento que ele é" e "Sintonizado". A mensagem "não pode guardar tantas" supõe uma moeda de nome feminino.
- Para as issues dos Sistemas: `comBiblioteca` não recebe dados da Campanha. Se o preço depender da época, no Call of Cthulhu, falta acrescentá-los.
- Testes existentes: só `?.` antes de `total` e `semPeso`, porque a carga pode ser `null`. Nenhum resultado esperado mudou. Foram acrescentados dois testes e três casos.
- A separação foi conferida com um segundo Sistema em um teste temporário, apagado antes do commit: uma só moeda, sem preço nem carga e com compra que não desconta até um limite guardado na Ficha. Por isso o desconto diferente do total não tem teste permanente.

Comparado com a versão anterior, com os Pacotes dos livros: preços de 647 itens com 15 ajustes, cerca de 28 mil operações sorteadas (4 mil compras e vendas concluídas, e também Transferências, divisões, desfazer e recusas), exportar, importar, restaurar, arquivos das versões 1 a 18, também danificados, e a campanha de Strahd. Tudo igual, também o texto gravado, menos a mensagem citada acima. No navegador, com a camada nativa simulada e a 1024 px, 39 telas são idênticas nos dois temas. Não conferido: o app no Windows com a camada nativa de verdade e um laptop com Celeron.
