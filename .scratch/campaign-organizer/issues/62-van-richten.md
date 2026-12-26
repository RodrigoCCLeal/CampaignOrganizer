# 62: Conteúdo: Van Richten

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As linhagens, subclasses, antecedentes, itens e Inimigos do Van Richten entram na Biblioteca, traduzidos do inglês.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

Entraram 56 itens, nenhum com par em outro Pacote:

- Raças (3): Dhampir (16), Sangue de Bruxa (18), Renascido (20).
- Subclasses (2): Colégio dos Espíritos, de bardo (28); O Morto-Vivo, de bruxo (30).
- Antecedentes (2): Assombrado (34), Investigador (35).
- Talentos (8), as Dádivas Sombrias: Alma Ecoante (22), Sussurros Reunidos (23), Sombra Viva e Andarilho das Brumas (24), Segunda Pele (25), Ser Simbiótico e Toque da Morte (26), Observadores (27).
- Item mágico (1): Mordida de Harkon (137).
- Equipamento (4): Pacote de Caçador de Monstros (34), Talismã das Brumas (62), Olho de Hazlik (117), Coração Inquebrável (143).
- Inimigos (36): as 32 fichas do bestiário (226 a 255) e os quatro sobreviventes da página 201 (Aprendiz, Discípulo, Escudeiro e Gatuno).

Nada ficou de fora por ter versão mais recente: nenhum livro da Biblioteca, nem o Multiverso, republicou algo deste.

Não cabe nos tipos da Biblioteca:

- Traços de lacaio e o Homem do Saco (225), e os ajustes a uma ficha de outro livro, como o de Elise (143): são modelos que o Mestre soma a outra criatura.
- Domínios e Senhores Sombrios, maldições, medo e estresse, sementes do medo, armadilhas assombradas, bugigangas de horror, a tábua de espíritos e a aventura: texto e regras de Mestre, sem ficha própria. As sugestões de domínio de cada linhagem também não entraram.

Lista: os 32 nomes da tabela por nível de desafio (226) estão todos aqui. As opções de personagem foram conferidas pelo sumário, e os itens, por uma busca no texto do livro inteiro, em que só a Mordida de Harkon tem tipo e raridade.

Decisões:

- Linhagem é uma raça inteira. As regras comuns estão no texto das três. O Legado Ancestral pede sempre as duas perícias; quem troca de raça e prefere manter as antigas, ou um deslocamento, ajusta na Ficha.
- Dádiva Sombria é talento, com “Dádiva Sombria:” no nome e a condição de ganho no pré-requisito, porque o talento é o tipo que aceita efeitos, recurso e escolha fora da raça e da classe. No app ela ocupa a escolha de um talento, embora no livro venha à parte.
- As características opcionais e as tabelas de horror (31 a 33) estão no texto dos dois antecedentes.
- O livro não dá tendência às criaturas: a ficha diz “não indicada no livro”.
- Os sobreviventes não têm nível de desafio; no app ficam com 0 e 0 XP.
- Necrícor: o livro imprime 3.900 XP para o nível de desafio 7; vale 2.900, da tabela do Guia do Mestre, com nota na ficha.
- Horror Indizível: os membros são uma tabela, e cada opção de feitiço é uma ação à parte. A imunidade a petrificado vale só para uma das armaduras e fica no traço.
- Dullahan: as ações míticas são as últimas das lendárias.
- As descrições dos itens estão inteiras, inclusive a história das ordens dos inquisidores e do Sacerdote de Osybus, as regras comuns das linhagens e das Dádivas Sombrias e o texto geral dos sobreviventes (198 a 200), repetido nos quatro. Ficam de fora só quadros à parte, tabelas de ideias que não são do item, bugigangas e as sugestões de domínio das linhagens.
- O glossário ganhou 65 termos, e nenhum dos antigos mudou.

Correções: 109 em `correcoes.json`, todas de leitura (letras no lugar de números, nos dados). Nenhuma para o original, porque o livro já é em inglês, e a página de errata do D&D Beyond não traz este livro.

Suspeitas aceitas (5), cada uma vista na imagem e impressa assim:

- Cabeça da Morte (232): CD 10 na Mordida Confusa e na Mordida Petrificante, que não sai dos atributos (2).
- Gremishka (235): média 3 para 1d4 + 2; a certa é 4.
- Enxame de Larvas (247): CD 12 na Infestação, que não sai dos atributos.
- Devorador de Mentes Vampírico (252): média 11 para 1d6 + 4; a certa é 7.

Conferência: três amostras, 21 itens dos 56, comparadas com a imagem das páginas. A primeira achou uma linha errada na tabela de fomes do Dhampir; a segunda, uma palavra na descrição do Strigoi; a terceira, nada. A busca pelo glossário achou “com medo” no lugar de “amedrontado” em dez itens. Tudo corrigido.

- CA, PV, ataques, alcances, CDs e danos dos 36 Inimigos foram comparados com duas leituras independentes da página, a do PDF e a do Windows; o que uma leu mal, a outra confirmou. Os outros 543 valores das fichas (atributos, salvaguardas, perícias, sentidos, deslocamentos, defesas, nível de desafio) também; os quatro que as leituras não acharam foram vistos na imagem.
- As três raças foram postas em 9 Fichas, e as duas subclasses, em outras 9, com valores escritos à mão a partir da imagem, sem falhas. De sete valores trocados de propósito, seis foram acusados. O sétimo era o nível de uma característica, adiado: `fichas.mjs` só confere os níveis escritos nos esperados. Os níveis das dez características foram conferidos à parte com o livro.
- Os Inimigos passaram pela Biblioteca, por um Encontro e por um Combate, com todas as rolagens, sem falhas.
- Importação com o SRD e os outros oito Pacotes, sem falhas nem chaves ou nomes repetidos. Os oito são idênticos à cópia feita antes, e os lotes deles foram reconferidos com o glossário novo, sem nada a apontar.

Para as próximas issues:

- Issue 65: Curse of Strahd, de 2016, também deve trazer o Homem-Corvo (`wereraven`) e o antecedente Assombrado (`haunted-one`). Pela regra da versão mais recente, valem os daqui, de 2021.
- Livro escaneado: `segunda-leitura.ps1` só roda pela ferramenta PowerShell; chamado de outro terminal, o Windows bloqueia scripts.
