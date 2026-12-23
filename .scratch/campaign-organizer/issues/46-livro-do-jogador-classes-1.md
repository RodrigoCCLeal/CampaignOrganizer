# 46: Conteúdo: Livro do Jogador, classes (parte 1)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Bárbaro, bardo, bruxo, clérigo, druida e feiticeiro, com suas subclasses e Efeitos, entram na Biblioteca.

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

- Entraram 5 classes (bardo, bruxo, clérigo, druida e feiticeiro) e 16 subclasses; bárbaro e as suas duas já estavam prontos. O Pacote do Livro do Jogador tem agora 687 itens; os 666 de antes não mudaram. As classes ainda citadas por magias e fora do Pacote são paladino e patrulheiro, da issue 47.
- Lista: comparada com o sumário e com todos os títulos de subclasse das páginas 46 a 82, sem faltas.
- Amostra: bruxo inteiro com os três patronos, os dois colégios do bardo, Círculo da Terra, Círculo da Lua e Magia Selvagem, contra a imagem das páginas. A tabela de progressão das seis classes, as de magias e as demais também foram comparadas com a imagem. Um script listou as linhas do capítulo que não entraram: só introduções, quadros laterais e linhas de tabelas que viraram dados.
- Fichas: `importar.mjs` chama agora `livros/conversao/fichas.mjs`, que confere cada classe nos níveis 1, 5 e 11 contra `livro-do-jogador/fichas-1.mjs`, com valores escritos a partir das imagens (PV, proficiência, salvaguardas, CD, ataque, espaços, truques, conhecidas ou preparadas, recursos e descanso, características, pendências). Também cria cada subclasse no 20º nível, uma Ficha por opção de cada escolha e recebe o equipamento inicial. 36 Fichas, mais 82 de opções: nenhuma falha.

Decisões:

- **Sempre preparadas.** Magias de domínio e de terreno são Efeitos `magia` com `preparada`. O terreno é uma escolha de oito opções.
- **Uma vez por descanso, gastando espaço.** Nas invocações, é uma magia `preparada` mais um recurso de 1 uso.
- **Recurso que melhora.** Mesma chave, com o nível em que muda: Inspiração de Bardo passa a voltar em descanso curto no 5º nível, e Canalizar Divindade ganha usos no 6º e no 18º.
- **Só no texto, por não haver Efeito:** lista expandida dos patronos, Segredos Mágicos do bardo (o Mestre usa "de qualquer lista"; a Ficha avisa que a magia não é da lista da classe), Livro de Segredos Antigos, Forma Selvagem ilimitada no 20º nível, restrição de metal do druida e pré-requisitos das invocações, que o app não cobra.
- **Suspeitas aceitas:** fórmulas, pré-requisitos e células de tabela sem ponto final, e tabelas que viraram lista. Cada uma vista na imagem.

São 10 correções em `correcoes.json`, com o motivo. Onde dependem do SRD, ele foi citado de memória:

- pacotes de equipamento trocados em bruxo, clérigo e druida;
- ritual de clérigo e druida, que pede a magia preparada;
- magias de círculo, sempre preparadas;
- arredondamento da Recuperação Natural;
- Lançar no Inferno, no momento da volta e no descanso;
- magia de 7º nível do Deserto, que era de nível alto demais para o druida.

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- o druida tem uma linha de pacote de equipamento que o original não tem, e o feiticeiro não traz as duas adagas;
- Olhar de Duas Mentes dura até o início do próximo turno, e não até o fim;
- Bombardeio de Magia vale uma vez por rodada, e não por turno;
- erros de português ficaram como estão.

Para a issue 47:

- `livro-do-jogador/classes_1.py` (`corrigir`, `esperar`, `gravar`, `testar`) lê as tabelas de nível e monta classe e subclasse a partir do texto corrigido.
- Basta criar `livro-do-jogador/fichas-2.mjs`, no formato de `fichas-1.mjs`, que `importar.mjs` o encontra.
