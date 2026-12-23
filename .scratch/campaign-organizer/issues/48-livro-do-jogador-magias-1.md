# 48: Conteúdo: Livro do Jogador, magias de nível 0 a 3

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Os truques e as magias de 1º a 3º nível entram na Biblioteca, com as listas de cada classe.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 192 magias, além das 6 até o 3º nível que já estavam prontas: 27 truques, 62 de 1º nível, 59 de 2º e 50 de 3º, 198 no total. O Pacote do Livro do Jogador tem agora 507 itens.
- Lista: as listas de magias das oito classes têm 198 nomes até o 3º nível, todos com descrição, e nenhuma descrição até o 3º nível está fora delas.
- Amostra: 26 magias (19 sorteadas pelo relatório e 7 das mesmas páginas ou de outras já abertas) conferidas campo a campo com a imagem, sem erro de extração. As 192 foram relidas inteiras, e um script confirmou que todas as palavras de cada descrição estão no item.
- Os dados de todas foram ainda comparados com uma tabela da edição original, escrita de memória. Ela só apontou o que olhar: cada diferença foi vista na imagem da página.

Diferenças resolvidas:

- **Lista e descrição.** Falar com Plantas repetia na descrição a linha de outra magia; vale o que dizem as três listas. A escola de Escuridão está errada só na lista de feiticeiro, e vale a descrição. Dois nomes têm grafia diferente nas listas, e vale o da descrição. O resto é letra faltando nas listas.
- **Descrição e SRD 5.1.** Alcance de Sono, Flecha Ácida de Melf e Velocidade; componentes de Ilusão Menor; tipo de teste em Luz; volume em Prestidigitação; um sentido invertido em Escrita Ilusória; erros de impressão que mudavam o sentido e pontos finais que faltavam. São 16 correções em `correcoes.json`, com o motivo; uma delas é da extração, e não do livro. O SRD 5.1 completo não está no projeto: o que ele diz veio de memória. Os outros erros de português ficaram como no livro.
- **Bruxaria (Hex): em aberto.** O livro dá 18 metros de alcance; a edição original, até onde sei, 27. Ficou como no livro, porque a magia não está no SRD e o próprio livro não mostra o engano.
- **Chaves.** As do nome original, com os nomes próprios, como `melfs-acid-arrow`. As magias que o SRD do app também tem ficaram com a mesma chave, e por isso não se duplicam.

Conversor de magias, para as issues 49, 55 e 57, em `livros/conversao/` (fora do Git):

- `magias.py`: `ler_listas` (nível, classes, escola e ritual das listas), `ler_descricoes` (separa as magias), `montar` (faz o item), `divergencias` (o que a lista e a descrição dizem de diferente) e `ler_corpo`, que acerta o parágrafo depois de uma lista e aceita `marcas` para os que escaparem. Tabelas e quadros pedem um `corpo` próprio.
- `livro-do-jogador/magias_0a3.py comparar|esperar|gravar`: o que é deste livro, com a tabela de nomes em inglês. É o exemplo a copiar.
- `python ler_magias.py <livro> <de> <ate>`: mostra o texto das magias escritas, para reler.
- Para a 49: `montar` já lê as 163 magias de 4º a 9º nível sem erro. Têm tabela ou quadro, a tratar à parte: Animar Objetos, Confusão, Controlar o Clima, Criação, Reencarnação e Teletransporte. Lista e descrição divergem na escola de Muralha de Pedra e de Telepatia. Metamorfose, Vidência, Cura Completa e Desejo já estão prontas.
- Xanathar e Tasha: confira antes o formato do cabeçalho; outro formato entra pelo parâmetro `cabecalho`.
