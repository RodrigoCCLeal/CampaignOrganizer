# 55: Conteúdo: Xanathar, magias e itens

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As magias e os itens mágicos do Guia de Xanathar entram na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 143 itens, em 12 lotes: 95 magias (páginas 150 a 171) e 48 itens mágicos comuns (páginas 136 a 140). Com os 46 da issue 54, que ficaram idênticos à cópia feita antes, o Pacote tem 189 itens.
- Lista: as 95 magias descritas são exatamente as das listas por classe (páginas 147 a 149), e os 48 itens mágicos são os da tabela de itens comuns (páginas 140 e 141) que não vêm do Guia do Mestre. Sem faltas. Os outros quatro da tabela (dois pergaminhos e duas poções) são daquele livro.
- Amostra: 16 itens sorteados (11%), 11 magias e 5 itens mágicos, conferidos campo a campo com a imagem, sem erro. Antes dela, os números, os dados rolados, os componentes e as listas de classe das 143 foram lidos na imagem.
- As listas de classe foram copiadas das imagens, porque a leitura do PDF mistura as colunas. No código do app, Fichas de 20º nível de cada classe mostram, no nível certo, todas as magias novas da classe e nenhuma outra: bardo 12, bruxo 36, clérigo 7, druida 40, feiticeiro 55, mago 77, paladino 3 e patrulheiro 9. Todas entram na Ficha.
- Importação com o SRD, o Livro do Jogador, o Manual dos Monstros e o Guia do Mestre, sem falhas.
- São 363 correções novas em `correcoes.json`, a maioria de leitura.
- São 23 suspeitas aceitas uma a uma, depois de vistas na imagem, com base no aval do usuário repassado pelo coordenador para as issues 53 a 59.
- Nenhuma magia ou item repete a chave de outro Pacote.

Erros do próprio livro, corrigidos com o motivo:

- "acima do" nível errado em Chamado Infernal (5º, e não 2º, página 152), Coroa de Estrelas (7º, e não 4º, 154) e Transferência de Vida (3º, e não 2º, 170): a própria frase mostra o nível;
- Inteligência e Sabedoria trocadas no quadro do Pequeno Servo (169): a Percepção passiva 10 pede Sabedoria 10;
- falta de "metros" no alcance de Maremoto (164) e Transmutar Pedra (171);
- 1,54 centímetro onde é uma polegada, 2,54, em Fortaleza Poderosa (159, pelo original, de memória);
- um dado ilegível em Infestação (161), concordância e letras trocadas em campos;
- a lista do bardo põe Fortalecimento de Perícia no 9º nível; vale o 5º, da descrição e das listas de feiticeiro e mago;
- a descrição da Flecha Inquebrável diz item maravilhoso, e a tabela, arma: ficou arma, como toda munição mágica.

A altura dos tetos do forte, em Fortaleza Poderosa (158), não se vê na imagem: os 3 metros são do original, de memória.

Em aberto, para o usuário decidir. Ficou como no livro, mas o original em inglês, de memória e sem conferência, parece dizer outra coisa:

- alcance: Abraço Terrestre e Lufada, 90 metros (seriam 9); Catapulta, 45 metros e voo de 18 (seriam 18 e 27); Queimadura de Aganazzar, pessoal (seriam 9 metros);
- duração: os quatro Mantos, 1 minuto (seriam 10); Redemoinho, 1 hora (seria 1 minuto); Parede de Luz, sem concentração (teria);
- números: Esfera Aquosa, 3 metros de raio (seria 1,5); Imolação, 7d6 e 3d6 (seriam 8d6 e 4d6); paredes do forte de Fortaleza Poderosa, 6 centímetros (seriam 15);
- texto que falta: a imunidade de construtos e mortos-vivos em Causar Medo, o rito fúnebre em Cerimônia e a frase de abertura de Lufada;
- Chamado Infernal fala em demônio, e o original, em diabo.

Para as próximas issues:

- Soar os Mortos é um truque de necromancia novo e não entra sozinho na escolha do Domínio da Morte, como a issue 53 já avisou.
- Issue 57 (Tasha): `magias-nas-fichas.mjs <livro>`, em `livros/conversao/`, confere as magias de um livro nas Fichas de todas as classes. Uma magia deste livro que volte no Tasha segue a versão mais recente, com a mesma chave.
