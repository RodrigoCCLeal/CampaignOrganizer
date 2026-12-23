# 41: Busca geral com Ctrl+K

Status: done
Blocked by: 32

Spec: `.scratch/campaign-organizer/spec.md` (histórias 112)

## O que construir

De qualquer tela, `Ctrl+K` encontra qualquer item da Campanha ou da Biblioteca.

## Bloqueada por

- 32: Encontros com dificuldade

## Critérios de aceite

- [x] Encontra Personagens, Mapas, Marcadores, Notas, Encontros e itens da Biblioteca
- [x] Ignora acentos e aceita o nome em inglês dos itens da Biblioteca
- [x] Pode ser usada só com o teclado, e escolher um resultado abre o item
- [x] Continua rápida com milhares de itens na Biblioteca
- [x] Testes pela interface pública cobrem os tipos e a ordenação dos resultados

## Comments

Decisões da implementação:

- **O que acha**: `consultas.buscaGeral(busca)` devolve até 50 resultados e o total, com o aviso de que há mais. Sem nada digitado, nenhum. Sem Campanha aberta, só a Biblioteca, e a tela diz isso.
- **Ordem**: nome igual, começo do nome, começo de outra palavra e meio de uma palavra; em empate, a Campanha antes da Biblioteca e a ordem alfabética. As sugestões do `@` passaram a usar a mesma proximidade: o nome igual vem primeiro, e uma palavra também começa depois de hífen ou parêntese.
- **Mesmo nome**: cada resultado diz o tipo e o que o distingue (etiquetas, PC ou NPC, Mapa do Marcador, adversários, livro). Se dois ainda parecerem iguais, entram o começo do texto e, por fim, "1 de 2".
- **Outro diálogo aberto**: `Ctrl+K` não abre a busca por cima dele; o atalho do WebView é evitado do mesmo jeito.
- **O que estava sendo digitado**: ao fechar com Esc, voltam o foco, o cursor e também um nome ou número recusado. Ao escolher um resultado, cadastros, edições, a etiqueta por acrescentar e o item fora da Biblioteca ficam lembrados. Um nome ou número recusado volta ao que está salvo ao sair da tela, como já acontecia pelo menu.

Desempenho, com 5.000 itens a mais na Biblioteca:

- Nas regras (com 600 itens e 400 Marcadores na Campanha): mediana de 0,3 a 1,9 ms por busca e cerca de 5 ms na primeira, que monta o índice. Com 500 NPCs de mesmo nome, 116 ms na primeira busca e cerca de 1,5 ms nas seguintes, até algo mudar.
- No aplicativo, da tecla à tela pronta: 3 a 18 ms; com a CPU 6 vezes mais lenta, 19 a 79 ms.
