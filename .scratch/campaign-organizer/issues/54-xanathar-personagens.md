# 54: Conteúdo: Xanathar, subclasses e talentos

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As subclasses, os talentos e as demais opções de personagem do Guia de Xanathar entram na Biblioteca, com Efeitos.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 46 itens, em 14 lotes: as 31 subclasses e os 15 talentos raciais do livro, com Efeitos.
- Lista: comparada com a tabela de subclasses (página 7) e a de talentos raciais (página 73), sem faltas.
- Amostra: 12 itens (26%), 9 sorteados à parte e 3 dos 5 do sorteio do relatório (os outros 2 já estavam nos 9), conferidos campo a campo com a imagem. O único erro foi de grafia do sinal de grau, corrigido em todos os itens.
- São 314 correções em `correcoes.json`, quase todas de leitura. Os erros do próprio livro, corrigidos com o motivo: bônus de Duelo no dano, e não no ataque (página 15); números que faltavam nas magias da Forja (23); perícia Investigação com Inteligência (44); raio da Explosão Calcinante de 6 metros, e não 8 (52, pelo original, de memória); níveis das magias dos dois juramentos de paladino, trocados pelos das características (55 e 56); última linha das magias do Exterminador de Monstros, 17º nível (60); o "+1" que faltava na Constituição Infernal (74).
- Os termos que divergem do glossário (Faéria, Umbra, acerto crítico, dano de veneno, Adestrar Animais) seguem o glossário.
- São 56 suspeitas aceitas uma a uma, depois de vistas na imagem, com base no aval do usuário repassado pelo coordenador para as issues 53 a 59.
- Fichas, com o código do app: as 31 subclasses em cada nível em que ganham algo e no 20º (186 Fichas), mais 67, uma por opção de escolha, sem falhas. Outras 48 conferências cobrem resistências, deslocamento, iniciativa, salvaguardas, perícias, CA e magias, incluindo os níveis antes e depois do ganho.
- Importação com o SRD, o Livro do Jogador, o Manual dos Monstros e o Guia do Mestre, sem falhas.

Patrulheiro, para o usuário saber:

- O do Livro do Jogador carregado é o revisado, em que a subclasse dá algo nos níveis 3, 5, 7, 11 e 15. As três do Xanathar dão nos níveis 3, 7, 11 e 15. No 5º nível elas não dão característica, e o patrulheiro fica sem Ataque Extra, que no revisado vem da subclasse. Não foi inventada regra: quem quiser o ataque pode cadastrá-lo como Conteúdo próprio.
- O Perseguidor Obscuro (`gloom-stalker`) é a versão publicada do Conclave do Rastreador Subterrâneo do Livro do Jogador (`deep-stalker-conclave`). As chaves são diferentes, e os dois aparecem.

Fica só no texto, porque os Efeitos do app não representam:

- visão no escuro, idiomas, vantagem e bônus que dependem de situação;
- +1 na CA só com armadura pesada (Alma da Forja);
- os usos do Surto de Poder, que depois do descanso longo voltam a 1, e não ao máximo;
- a troca de salvaguarda quando já se tem a de Sabedoria (Samurai e Perseguidor Obscuro): a Ficha dá a de Sabedoria, e o texto diz o que escolher;
- as listas de magias expandidas do bruxo e a do clérigo para a Alma Favorecida.

Um uso que serve a várias magias (Consultar os Espíritos, Caminhante dos Sonhos, Manto da Majestade) entra como recurso, sem conceder as magias uma a uma.

Ficou de fora:

- as 14 invocações místicas (páginas 20 e 21): as opções são da classe bruxo, que é do Livro do Jogador, e o app não deixa um Pacote acrescentar opções à escolha de um item de outro. O usuário também não consegue escolhê-las na Ficha;
- as tabelas de personalidade e de história do personagem, as de bestas para a Forma Selvagem e as ferramentas do Mestre, que não são item.

Em aberto, para o usuário decidir: Segunda Chance (página 75) dá Constituição ou Carisma; o original em inglês, de memória, também permite Destreza. Ficou como no livro.

Para as próximas issues:

- Issue 55: nenhuma citação pendente. Todas as magias citadas aqui estão no Livro do Jogador.
- Issue 56 (Tasha): também traz opções para classes de outro livro. Convém decidir antes se o app passa a aceitar opções novas em escolha já existente; com isso, as invocações deste livro também entrariam.
- Issue 63 (Costa da Espada): `swashbuckler`, `mastermind`, `storm-sorcery` e `way-of-the-sun-soul` já existem aqui, na versão mais recente.
- Em `fichas-*.mjs`, `niveis`, `sempreEm` e `escolhasEm` conferem a subclasse em cada nível, e não só no 20º.

Depois, na issue 56:

- As 14 invocações místicas (páginas 20 e 21) entraram neste Pacote, no lote `bruxo-02`, como características opcionais da escolha de invocações do bruxo: o app passou a aceitar opções novas na escolha de um item de outro Pacote. As 14 foram comparadas com a imagem da página.
- O Pacote tem agora 203 itens, na versão 3. Os 189 anteriores ficaram idênticos à cópia feita antes, em `livros/conversao/backup/issue-56/`.
- São 16 correções novas, nas páginas 20 e 21, e 14 suspeitas aceitas, todas do mesmo tipo: o livro imprime a linha do pré-requisito sem ponto final.
- `corrigir.py` refaz a página 20: depois dele, rode `corrigir_3.py`.
