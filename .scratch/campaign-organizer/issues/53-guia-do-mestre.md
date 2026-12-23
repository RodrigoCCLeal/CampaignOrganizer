# 53: Conteúdo: Guia do Mestre

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Itens mágicos e opções de personagem do Guia do Mestre entram na Biblioteca. O material curto do Deck of Many Things serve de apoio ao item correspondente.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 278 itens, em 30 lotes: 274 itens mágicos (de A a Z, os inteligentes e os artefatos), as subclasses Domínio da Morte e Quebrador de Juramento, a sub-raça Eladrin e a raça Aasimar.
- Um item por entrada do livro. As variantes (+1, +2 ou +3, tipos de gigante, de pedra e de estátua) são uma escolha dentro do item, com raridade variável quando ela muda. As chaves são as do SRD do app quando o item existe nele.
- Lista: comparada com as tabelas de itens mágicos A a I (373 linhas), além dos títulos do livro. Só falta o Incensório de Comandar Elementais do Ar, que está na tabela, mas o livro não descreve.
- Todo cajado é também um bordão, porque o livro diz isso na regra geral dos cajados (página 139).
- Amostra: 32 itens (11,5%), os 28 do relatório e as 4 opções de personagem, conferidos campo a campo com a imagem, sem erro. Os erros achados antes, na conversão, já estavam corrigidos.
- São 34 correções em `correcoes.json`, 32 delas novas, cada uma com o motivo. As que mudam regra foram comparadas com o SRD 5.1, exceto a sintonização do Olho de Vecna (página 226), corrigida pelo contexto, e as que não estão no SRD: as cartas do Baralho das Surpresas (pelo original em inglês e pelo material do Deck of Many Things) e as quantidades do Jarro de Alquimia (pelo original, de memória). Em três cajados, a tradução tinha pulado magias que o SRD traz.
- São 47 suspeitas aceitas uma a uma, depois de vistas na imagem, com base no aval do usuário repassado pelo coordenador para as issues 53 a 59: medidas arredondadas pelo livro, volumes em metros cúbicos e números de tabelas que a ferramenta lê encostados.
- Fichas, com o código do app: cada item foi posto no inventário, equipado e sintonizado. Os Efeitos dos 77 que os têm, e de cada uma das 98 opções de escolha, valeram só depois de equipar e, se for o caso, sintonizar, e nada mais mudou. As subclasses foram conferidas no 20º nível.
- Importação com o SRD, o Livro do Jogador e o Manual dos Monstros, sem falhas.

Fica só no texto, porque os Efeitos do app não representam:

- atributo com valor fixo (Amuleto de Saúde, Manoplas de Força do Ogro, Tiara do Intelecto, Cinturão de Força do Gigante);
- cargas e recarga ao amanhecer;
- bônus na CD de magia (Bastão Guardião de Pactos, Manto do Arquimago);
- vantagem, sentidos e idiomas;
- deslocamento igual ao de caminhada;
- o +2 de dano das Braçadeiras de Arquearia;
- o que depende de situação, de quem usa ou de ativação.

A Ficha também não filtra magias por escola: o truque do Ceifador (Domínio da Morte) é uma escolha entre os dois de necromancia do Livro do Jogador.

Ficou de fora, por não haver tipo no app ou por não ser item: bênçãos, fetiches e dádivas épicas, venenos, armas de fogo e explosivos, propriedades aleatórias de artefatos e tabelas de tesouro.

Em aberto, como no livro, para o usuário decidir: áreas em metros quadrados que parecem lados (óleo, solvente e Pó da Seca) e erros de português que não mudam a regra.

Para as próximas issues:

- `livros/conversao/itens-magicos-no-app.mjs`, chamado por `importar.mjs`, confere os itens mágicos de qualquer Pacote.
- Em `fichas-*.mjs`, `base` traz as classes de outro livro, para conferir só subclasses. Cada livro responde pelas suas.
- Issue 60 (Volo): a chave do Aasimar é `aasimar`, para a versão de lá substituir a deste livro. Um truque de necromancia novo (Xanathar, Tasha) não entra sozinho na escolha do Ceifador.
