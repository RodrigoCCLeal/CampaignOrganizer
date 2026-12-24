# 47: Conteúdo: Livro do Jogador, classes (parte 2)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Guerreiro, ladino, mago, monge, paladino e patrulheiro, com suas subclasses e Efeitos, entram na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] Uma Ficha de cada classe foi conferida nos níveis 1, 5 e 11
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 6 classes e 23 subclasses. O Pacote do Livro do Jogador tem agora 716 itens; os 687 de antes não mudaram. Com isso o livro está completo e não resta citação pendente.
- Lista: comparada com o sumário e com todos os títulos das páginas 83 a 121, sem faltas.
- Amostra: Mestre de Batalha, Escola de Transmutação, Caminho da Sombra, Caminho dos Quatro Elementos, os três juramentos e os três conclaves (10 de 29), mais as páginas de regras do mago, do monge e do guerreiro, contra a imagem. As tabelas de progressão das seis classes, as das duas subclasses que conjuram e as de magias também foram comparadas com a imagem. A leitura do que foi convertido achou uma fórmula partida em duas linhas, no Mestre de Batalha, já corrigida; a comparação com as imagens não achou outros erros. Um script listou as linhas do capítulo que não entraram: só introduções, dois quadros laterais sem regra e o que virou dado.
- Fichas: valores em `livro-do-jogador/fichas-2.mjs`. São 51 Fichas (níveis 1, 5 e 11 de cada classe, cada subclasse no 20º, e Cavaleiro Arcano e Trapaceiro Arcano também nos níveis 3, 5, 11, 14 e 20), mais 105 de opções e todas as opções do equipamento inicial: nenhuma falha.

Decisões:

- **Código.** Uma quantidade de Efeito aceita agora `mais`, um número somado depois de multiplicar. Sem ele, não havia como dizer "1 + modificador de Carisma", os usos do Sentido Divino.
- **Conjuração da subclasse.** Cavaleiro Arcano e Trapaceiro Arcano têm `conjuracao` própria, com a lista do mago; o app já representava isso. A restrição de escolas fica no texto. Mãos Mágicas do Trapaceiro Arcano já está na conta de truques da tabela, e por isso não é dada por Efeito.
- **Escolhas que crescem.** Manobras e disciplinas elementais são uma escolha, mais outras de mesma lista nos níveis seguintes. O nível que uma disciplina pede fica no texto dela: o app não o cobra.
- **Deslocamento do monge.** Bônus que se somam: 3 m e mais 1,5 m em cada degrau da tabela.
- **Resistência a dano de magias.** Todos os tipos de dano, com a condição "de magias".
- **Quadros laterais.** Os que são regra entraram como título no texto: grimório, juramento quebrado e os dois do companheiro animal.
- **Só no texto, por não haver Efeito:** vantagens, dano extra, visão no escuro do Rastreador Subterrâneo, idioma do inimigo favorito e a ficha do companheiro animal.

São 3 correções em `correcoes.json`, com o motivo: a armadura do guerreiro (conforme o recorte do SRD do projeto), o pacote de equipamento do paladino e a escola citada na Pedra de Transmutador (as duas últimas, de memória).

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- o patrulheiro do livro é o revisado (Unearthed Arcana), e não o do original: não tem escolha de terreno nem o Mestre das Feras;
- o ladino pode começar com espada longa, e não com espada curta;
- a construção rápida do mago cita dois truques, e não três;
- Prodígio vale uma vez por rodada, e não por turno;
- O Terceiro Olho e Eu Ilusório só voltam em descanso longo;
- erros de português ficaram como estão.

Para as próximas issues:

- As de subclasses (54 e 56) usam as chaves `fighter`, `rogue`, `wizard`, `monk`, `paladin` e `ranger`. Um livro que suponha o patrulheiro original pode não casar com os níveis deste (3, 5, 7, 11 e 15).
- `livro-do-jogador/classes_2.py` tem funções para conjuração de subclasse, escolhas que crescem e quadros.
- O talento Adepto Marcial ainda não oferece as manobras, que agora existem na escolha `maneuvers` do Mestre de Batalha.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 19 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (S) o SRD 5.1; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- O livro traduzido trazia, no lugar do patrulheiro, o revisado de 2016, que é material de teste. `ranger` agora é o oficial de 2014, com os arquétipos Caçador (`hunter`) e Senhor das Feras (`beast-master`): tradução própria do SRD 5.1 (CC-BY-4.0) e, no Senhor das Feras, palavras próprias com a errata. O que estava no livro continua inteiro, como Patrulheiro Revisado (`revised-ranger`), com os três conclaves. São 3 itens novos, e o Pacote tem 719. Uma Ficha antiga de patrulheiro pode pedir as escolhas de novo.
- `fichas-2.mjs` tem os valores esperados dos dois patrulheiros.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Ladino, equipamento (91): a segunda opção é a espada curta (S).
- Trapaceiro Arcano (93): a magia do 3° nível também pode ser trocada por uma de qualquer escola (E).
- Mago, Construção Rápida (95): são três truques (T).
- Escola de Adivinhação, Prodígio (98): o limite é uma vez por turno (T).
- Escola de Adivinhação, O Terceiro Olho (98): basta um descanso curto (T).
- Escola de Ilusão, Eu Ilusório (100): basta um descanso curto (T).
- Escola de Necromancia, Colheita Sinistra (100): o triplo é do nível da magia, não do seu nível (T).
- Escola de Necromancia, Escravos Mortos-Vivos (101): o bônus entra no dano com arma (T).
- Escola de Transmutação, Alquimia Menor (101): a medida é 1 pé cúbico, um cubo de 30 centímetros (T).
- Escola de Transmutação, Transformação Maior (101): a medida é um cubo de 1,5 metro (5 pés) de lado (T).
- Sintonia Elemental (107): a errata troca “próximas” por “a até 9 metros de você” (E).
- Sintonia Elemental (107): o último efeito molda terra, fogo, água ou névoa em um cubo de 30 centímetros (T).
- Moldar o Rio Corrente (107): a área tem 9 metros (30 pés) de lado (T).
- Moldar o Rio Corrente (107): a área tem 9 metros (30 pés) de lado (T).
- Destruição Divina (111): a errata limita o total a 6d8 (E).
- Destruição Divina Aprimorada (111): a errata apagou a última frase (E).
- Juramento dos Anciões, Expulsar os Infiéis (113): a criatura precisa ouvir você (T).
- Juramento dos Anciões, Expulsar os Infiéis (113): faltava dizer que a forma verdadeira se revela (T).
- Patrulheiro (121): o livro traz o revisado, um material de teste de 2016. Acrescentado o oficial de 2014, com o Caçador e o Senhor das Feras; o revisado continua como item à parte, com os conclaves dele (E, S).
