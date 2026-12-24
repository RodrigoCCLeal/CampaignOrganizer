# 50: Conteúdo: Manual dos Monstros (parte 1)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O primeiro terço dos Inimigos do Manual dos Monstros, na ordem do livro, entra na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 144 Inimigos, em 26 lotes. O livro inteiro tem 428 blocos de estatísticas, e a lista completa está em `livros/conversao/manual-dos-monstros/lista-completa.json`, com parte, página e os dois nomes.
- Cortes, pela página do bloco:

| Parte | Issue | Páginas | Onde | Blocos |
| --- | --- | --- | --- | --- |
| 1 | 50 | 12 a 150 | letra A até Garra Rastejante | 144 |
| 2 | 51 | 151 a 284 | Gênios até Stirge | 141 |
| 3 | 52 | 285 a 349 | Súcubo/Íncubo até o fim, com os apêndices | 143 |

- Lista e índice: todos os blocos foram localizados no índice (p. 350 e 351). As diferenças são do índice: seis variantes sem bloco próprio, cinco páginas erradas e grafias diferentes.
- Amostra: os 15 sorteados pelo relatório, conferidos campo a campo com a imagem, incluindo as páginas da descrição, sem erro. Os 144 foram relidos inteiros antes disso; os defeitos achados ali foram corrigidos e procurados nos demais.
- Conferência por script em todos: média de PV e danos, modificadores, ataque, CD, XP do ND, Percepção passiva e Dado de Vida. O que não fechou foi visto na imagem: 40 correções em `correcoes.json` (duas já existiam) e 26 suspeitas aceitas, cada uma com o motivo.
- Importação, com o SRD e o Livro do Jogador: cada Inimigo foi à Biblioteca, a um Encontro e a um Combate, e tudo o que se pode rolar foi rolado (250 ataques e 428 danos), sem falhas.

Decisões:

- A Referência é a página do bloco. A ferramenta ganhou o campo `tambem` em `esperados.json`, para a descrição que fica longe dele.
- Dano alternativo (duas mãos, outra forma, tipo à escolha) entra como mais um dano da ação, para poder ser rolado. Dano extra já somado em outro fica só no texto.
- Arma de sopro com opções: uma ação com o uso e uma para cada sopro.
- Variante sem bloco próprio e quadro com regra ficam no texto do Inimigo a que se aplicam. A introdução de um grupo é repetida nos membros; ambientação extensa ficou fora.
- Ações de covil e efeitos regionais ficam no texto dos Inimigos lendários, sob títulos: o formato não tem campo para eles.
- Magias são citadas pelo nome do Livro do Jogador. Quatro nomes foram para o `glossario.json`.
- A Percepção passiva e os modificadores não são gravados: o app calcula. Em seis páginas (84, 96, 99, 109, 110 e 128) a passiva impressa é diferente.

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- **Banshee:** sem imunidades a dano.
- **Quasit e Diabrete:** sem imunidade à condição envenenado.
- **Demilich:** sem imunidade à condição surdo. **Cavaleiro da Morte e Caveira Flamejante:** condições diferentes das do original.
- **Dracolich:** o modelo diz que não sofre exaustão, e o bloco pronto não traz a condição.
- **Alossauro:** deslocamento de 12 metros; creio que o original seja maior.
- **Balor:** o chicote tem alcance de 6 metros e o alvo é puxado 4,5; creio que no original os dois sejam maiores.

Para as issues 51, 52, 58 e 59, em `livros/conversao/` (com `PYTHONIOENCODING=utf-8`):

- `inimigos_leitura.py` lê as letras e as caixas coloridas e guarda em `<livro>/letras.json`: apague esse arquivo ao mudar a extração. `inimigos.py` tem `blocos`, que separa os blocos, e `montar_dados`, que os põe no formato. `corrido.py` e `descricao.py` tiram a descrição do texto corrido, pelo título.
- `python conferir_inimigos.py <livro> <de> <ate>` lista tudo o que não fecha. Comece por ele: cada aviso é erro de leitura, do livro ou exceção real.
- `python ler_inimigos.py <livro> <de> <ate>` mostra os itens escritos ou, com `bruto` no fim, o que o conversor lê do PDF, e `python recortes.py <livro> <saida.png> "<página>:<trecho>"` recorta a imagem em volta de um trecho.
- `manual-dos-monstros/inimigos_1.py` gera `esperados.json` e os lotes desta parte. Copie-o para as partes 2 e 3, acrescentando ao `esperados.json` sem refazer o que há. `lista.py` gera a lista completa.
- `inimigos-no-app.mjs`, usado por `importar.mjs`, confere qualquer Inimigo novo sem mudança.
- Por resolver na parte 3: o Yuan-ti Mestiço (p. 308) tem ações separadas por tipo, e os apêndices (p. 317 em diante) não têm caixa colorida, e o leitor separa os blocos pela letra.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 48 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (D) as fichas do D&D Beyond, regras de 2014; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Abocanhador Matraqueante (13): o que se perde é a ação e a ação bônus (D).
- Solar (19): coluna de chamas não está na lista (D).
- Solar (19): falta a última frase da Espada Voadora (D).
- Aparição (22): não é imune a inconsciente (D).
- Banshee (25): falta a linha de imunidade a frio, necrótico e veneno (frio não é resistência) (D).
- Banshee (25): a imunidade é a amedrontado, não a inconsciente (D).
- Banshee (25): o Lamento causa dano psíquico (D).
- Banshee (25): Detectar Vida vale para quem não é morto-vivo nem constructo (E).
- Caçador Invisível (35): falta a imunidade a petrificado (D).
- Cavaleiro da Morte (39): as imunidades são a amedrontado, envenenado e exausto (o livro trazia enfeitiçado) (T).
- Caveira Flamejante (40): a imunidade é a paralisado, não a exausto (D).
- Demilich (46): falta a imunidade a surdo (T).
- Demilich (46): os dados de vida são 32d4 (E).
- Balor (53): o chicote alcança 9 m (D).
- Balor (53): o chicote puxa até 7,5 metros (D).
- Dretch (55): visão no escuro de 18 m (D).
- Quasit (61): falta a imunidade a envenenado (D).
- Quasit (61): garras +4 para atingir (D).
- Erínia (74): o sentido é visão verdadeira (D).
- Erínia (74): deslocamento de voo de 18 m (D).
- Diabrete (77): visão no escuro de 36 m (D).
- Diabrete (77): falta a imunidade a envenenado (D).
- Diabrete (77): na forma de aranha, a escalada é de 6 m (D).
- Alossauro (80): deslocamento de 18 m (D).
- Dracolich Azul Adulto (83): falta a imunidade a exausto (T).
- Dracolich Azul Adulto (83): os quatro testes de resistência sobem 1 (E).
- Dracolich Azul Adulto (83): Furtividade +6 e Percepção +14 (E).
- Dracolich Azul Adulto (83): Percepção passiva 24 (E).
- Dracolich Azul Adulto (83): mordida +13 para atingir (E).
- Dracolich Azul Adulto (83): garra +13 para atingir (E).
- Dracolich Azul Adulto (83): cauda +13 para atingir (E).
- Dragão Azul Jovem (87): deslocamento de escavação de 6 m (D).
- Dragão Branco Jovem (90): deslocamento de escavação de 6 m (D).
- Dragão Negro Filhote (94): falta a característica Anfíbio (D).
- Dragão Verde Ancião (95): a garra causa 22 (4d6 + 8) (D).
- Dragão Vermelho Jovem (100): a mordida soma 3 (1d6) de fogo (D).
- Dragão de Cobre Adulto e Ancião, ação de covil (108): a área é um quadrado de 3 metros (10 pés) de lado (T).
- Dragão de Latão Adulto (110): deslocamento de escavação de 9 m (D).
- Dragão de Latão Jovem (110): deslocamento de escavação de 6 m (D).
- Dragão de Latão Filhote (111): deslocamento de escavação de 4,5 m (D).
- Drider (120): a mordida causa 2 (1d4) mais o veneno (D).
- Elemental da Terra (124): não é imune a agarrado, caído nem impedido (D).
- Drow (128): o drow comum não tem Ataques Múltiplos (D).
- Ente (131): falta a ação Pedra (D).
- Androesfinge (133): é imunidade, não resistência (D).
- Espectro (136): Constituição 11 (D).
- Fantasma (142): a imunidade é a amedrontado, não a inconsciente (D).
- Guinchador (147): o Guincho é uma reação (D).
