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

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 44 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Caminho do Guardião Ancestral, Ancestrais Vingativos (10): a frase estava incompleta (T).
- Colégio do Glamour, Performance Deslumbrante (14): faltava que o efeito também acaba se você atacar o alvo (T).
- Colégio do Glamour, Manto da Majestade (14): vale para qualquer criatura enfeitiçada por você (T).
- Colégio do Glamour, Majestade Inquebrável (15): a desvantagem vale no seu próximo turno (T).
- Colégio das Espadas, Proficiência Bônus (15): a arma é corpo a corpo e serve de foco para as magias de bardo (T).
- Colégio das Espadas, Floreio Cortante (15): faltava “ver” (T).
- Colégio das Espadas, Floreio Móvel (15): faltava o limite do deslocamento (T).
- Colégio dos Sussurros, Lâminas Psíquicas (16): vale quando o ataque acerta (T).
- Colégio dos Sussurros, Lâminas Psíquicas (16): o limite é uma vez por rodada, no seu turno (T).
- Colégio dos Sussurros, Manto dos Sussurros (16): a perícia é Intuição (T).
- O Celestial, Alma Radiante (19): o bônus vale em uma só jogada de dano (T).
- Invocação Maddening Hex (21): a distância conta a partir do alvo amaldiçoado (T).
- Domínio da Forja, Impacto Divino (24): vale só nos seus turnos (T).
- Domínio da Sepultura, Olhos da Sepultura (25): dura até o final do seu próximo turno (T).
- Domínio da Sepultura, Caminho da Sepultura (25): dura até o final do seu próximo turno (T).
- Domínio da Sepultura, Conjuração Potente (25): só com truques de clérigo (T).
- Círculo dos Sonhos, Lareira de Sombra e Luar (27): acaba quando você sai da esfera (T).
- Círculo dos Sonhos, Caminhante dos Sonhos (28): é um descanso curto (T).
- Círculo dos Sonhos, Caminhante dos Sonhos (28): a magia falha se você não fez um descanso longo no plano (T).
- Arqueiro Arcano, Disparo Arcano (38): vale com qualquer flecha, e não só com uma mágica (E).
- Arqueiro Arcano, Flecha Perseguidora (40): conta o alcance máximo da arma (T).
- Inquiridor, Olhar do Detalhe (44): para achar o que está escondido (T).
- Inquiridor, Olhar do Detalhe (44): também serve para decifrar pistas (T).
- Inquiridor, Olhar Inflexível (44): a outra condição é surdo, e não caído (T).
- Inquiridor, Olhar da Fraqueza (44): depende de Combatente Perspicaz (T).
- Mentor, Mestre da Intriga (44): basta conhecer o idioma (T).
- Mentor, Mestre de Tática (44): a ajuda é para o ataque do aliado (T).
- Mentor, Mestre de Tática (44): basta o alvo ver ou ouvir você (T).
- Mentor, Manipulador Perspicaz (44): são duas características (T).
- Mentor, Alma do Enganador (44): você apresenta os pensamentos falsos (T).
- Batedor, Golpe Súbito (45): o limite é um Ataque Furtivo por alvo no turno (T).
- Mago de Guerra, Deflexão Arcana (47): até o final do seu próximo turno (T).
- Mago de Guerra, Surto de Poder (48): é um descanso curto (T).
- Mago de Guerra, Blindagem Defletora (48): a distância conta a partir de você (T).
- Estilo do Mestre Bêbado, Levantar do Chão (51): custa 1,5 metro (T).
- Estilo do Mestre Bêbado, Redirecionar Ataque (51): não vale contra quem atacou (T).
- Estilo do Kensei, Precisão Infalível (52): repete a jogada, e não o ataque (T).
- Estilo da Alma Solar, Raio Solar Radiante (52): é um ataque com magia (T).
- Estilo da Alma Solar, Escudo Solar (52): só contra ataques corpo a corpo (T).
- Juramento da Redenção, Aura do Guardião (56): é você quem recebe o dano (T).
- Andarilho do Horizonte, Ataque Distante (60): vale com a ação de Ataque (T).
- Exterminador de Monstros, Defesa Supernatural (60): é para escapar do agarrão da presa (T).
- Chamas de Phlegethos (74): duram até o final do seu próximo turno (T).
- Segunda Chance (75): a Destreza também pode ser aumentada (T).
