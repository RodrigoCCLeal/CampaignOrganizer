# 51: Conteúdo: Manual dos Monstros (parte 2)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O segundo terço dos Inimigos do Manual dos Monstros, na ordem do livro, entra na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 141 Inimigos, em 25 lotes: páginas 151 a 284, dos Gênios até Stirge. O Pacote passou a ter 285. Os 144 da parte 1 ficaram idênticos.
- Processo, cortes e decisões são os da issue 50.
- Lista e índice: os 141 blocos foram gerados, sem faltas nem repetições. As diferenças em relação ao índice são do índice (variantes sem bloco próprio, páginas e grafias).
- Amostra: 20 itens (14%), sorteados pelo relatório, conferidos campo a campo com a imagem, incluindo as páginas da descrição, sem erro. Os 141 foram relidos inteiros antes disso.
- O que a releitura achou foi corrigido e procurado também na parte 1, sem outros casos: nome de outra criatura no bloco e nomes de magia diferentes dos do Livro do Jogador (quatro foram para o `glossario.json`).
- O que não fechou nas contas foi visto na imagem: 26 correções em `correcoes.json`, cada uma com motivo (uma, a dos reflexos da Lâmia, é de memória), e 25 suspeitas aceitas uma a uma.
- Importação, com o Livro do Jogador: os 285 Inimigos foram à Biblioteca, a um Encontro e a um Combate, e tudo o que se pode rolar foi rolado (496 ataques e 769 danos), sem falhas.

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- **Imunidades e resistências:** Marid é imune a ácido, elétrico e frio (original: só resistente); Mephit da Fumaça é imune a frio (original: fogo); Senhor das Múmias resiste a armas não mágicas (creio que seja imune); Guardião do Escudo não tem imunidade a veneno; Horror de Elmo não tem a energia, necrótico e veneno; Sombra tem a condição inconsciente no lugar de amedrontado.
- **Sentidos:** Golens de Ferro e de Pedra e Otyugh, visão no escuro de 18 metros (original: 36); Hobgoblin Senhor da Guerra, 36 (original: 18); Horror de Gancho, percepção às cegas e visão no escuro trocadas; Nagas, visão verdadeira em vez de visão no escuro; Grimlock, perde a percepção às cegas quando surdo "ou" sem olfato (original: "e").
- **Alcances e áreas:** Gigante de Pedra, clava de 3 metros (original: 4,5); Gorgon, cone de 3 (original: 9); Kraken, tentáculo de 6 (original: 9); Roca, 4,5 e 3 (creio que 3 e 1,5); Slaad Verde, chamas a 45 (creio que 18).
- **Números:** Kraken, CD 22 (creio que 23); Otyugh, Pancada CD 15 (creio que 14); Salamandra, Corpo Ardente 1d6 (creio que 2d6); Sacerdotisa Sahuagin, ND 3 (creio que 2).
- **Traços e magias:** Rei/Rainha do Povo Lagarto sem o traço do tridente; pedra do Gigante de Pedra sem o teste de resistência; Djinni com muralha de vento (original: caminhar no vento); Salamandra compreende Ignan, mas não fala.
- A Percepção passiva impressa do Kuo-Toa Açoitador (19) e do Quadrone (14) não é a calculada (16 e 12). O app calcula.
- Erros de digitação do livro que não mudam a regra ficaram.

Para a issue 52, em `livros/conversao/`:

- Copie `manual-dos-monstros/inimigos_2.py` e `corrigir_2.py`. O segundo acrescenta a `correcoes.json` sem duplicar, mas não altera uma correção já gravada.
- `descricao.py` passou a aceitar "N/dia cada" nas listas de magia; a parte 1 sai igual com ele.
- Confira os nomes das magias com o Livro do Jogador, e procure no bloco o nome de outra criatura: foi o engano mais comum do livro nesta parte.
- `lotes_todos.py` leva mais de 1 minuto com os 51 lotes: rode em segundo plano.
