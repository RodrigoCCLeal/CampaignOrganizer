# 52: Conteúdo: Manual dos Monstros (parte 3)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O restante do Manual dos Monstros entra na Biblioteca, com os apêndices de criaturas diversas e NPCs.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 143 Inimigos, em 16 lotes: páginas 285 a 349, do Súcubo/Íncubo ao Zumbi e os dois apêndices (criaturas diversas e PdMs). O livro está completo, com 428. Os 285 das partes 1 e 2 ficaram idênticos.
- Processo, cortes e decisões são os das issues 50 e 51. Os PdMs repetem o texto sobre personalizar PdMs. As ações do Yuan-ti Mestiço levam o tipo no nome ("Tipo 1: Mordida").
- Lista e índice: os 428 blocos foram gerados, sem faltas nem repetições. As diferenças em relação ao índice são do índice (grafias, quebras de linha e variantes sem bloco próprio).
- Amostra: 18 itens (13%), sorteados entre os 143 (não pelo relatório), conferidos campo a campo com a imagem, incluindo a descrição, sem erro. Os 143 foram relidos inteiros, e todas as páginas dos apêndices foram vistas na imagem: nenhum bloco perdeu nem ganhou linhas do vizinho.
- São 31 correções em `correcoes.json`, cada uma com o valor impresso e o motivo, e 24 suspeitas aceitas uma a uma, com o aval do usuário. O ataque do Cavalo de Carga estava entre as suspeitas e virou correção (+4 para +6), a pedido.
- Correção de memória: no Arcano e no Arquimago, névoa obscurecente (1° nível) virou passo nebuloso na lista de 2° nível.
- Importação, com o Livro do Jogador: os 428 Inimigos foram à Biblioteca, a um Encontro e a um Combate, e tudo o que se pode rolar foi rolado (699 ataques e 1.020 danos), sem falhas.

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- **Números:** Alce Gigante, danos iguais aos do Alce e menores do que a Força dele pede (original: maiores, com alcance de 3 metros).
- **Traços e magias:** Yuan-ti Mestiço sem Resistência à Magia; Cão Teleportador com teletransporte sem recarga (original: 4–6); Arquimago com identificação, de 1° nível, na lista de 2° (original: reflexos).
- **Deslocamento:** Enxame de Serpentes Venenosas com escalada (original: natação).
- **Nomes:** Cria Vampírica com o subtipo metamorfo, sem o traço, e "o vampiro" no agarrar; "imprevisíveis" na descrição do Furioso; o quadro de invocação dos yugoloths, com erros de digitação nas linhas do Mezzoloth e do Nycaloth.
- A Percepção passiva impressa da Baleia Assassina (11), do Bico de Machado (1) e do Cavalo Marinho (14) não é a calculada (13, 10 e 10). O app calcula.
- Erros de digitação do livro que não mudam a regra ficaram.

Para as issues 58 e 59, em `livros/conversao/`:

- Nos apêndices os blocos não têm caixa, e a descrição vem depois do bloco: `dos_apendices()`, em `manual-dos-monstros/inimigos_3.py`, resolve isso.
- `inimigos_leitura.py`: uma correção cujo trecho tem quebra de linha troca só a parte diferente e preserva as linhas e as marcas. As páginas 12 a 284 são lidas como antes.
- Um ataque ou uma CD que não fecha com os atributos pode ser erro do livro: compare com o dano do próprio bloco antes de tratar como exceção.
- Aceitar suspeitas pede o aval do usuário: leve a lista de códigos, com o que cada uma é.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 42 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (D) as fichas do D&D Beyond, regras de 2014; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Tartaruga-Dragão (288): o Sopro de Vapor pede Constituição CD 18 (D).
- Unicórnio (294): o teletransporte é uma vez por dia (D).
- Cria Vampírica (299): Sabedoria 10 (D).
- Cria Vampírica (299): a estaca destrói a cria (D).
- Yeti (304): visão no escuro de 18 m (D).
- Yuan-Ti Mestiço (308): falta a característica Resistência à Magia (T).
- Observador Zumbi, Raio de Desintegração (316): é um cubo de 3 metros (10 pés) de lado (T).
- Aranha (318): visão no escuro de 9 m (D).
- Alce Gigante (318): a marrada alcança 3 m e causa 11 (2d6 + 4) (D).
- Alce Gigante (318): os cascos atingem uma criatura caída e causam 22 (4d8 + 4) (D).
- Arbusto Desperto (320): Força 3 (D).
- Cão Teleportador (323): o teletransporte recarrega com 4–6 (D).
- Cão Teleportador (323): falta a frase sobre a mordida junto com o teletransporte (D).
- Cavalo Marinho (324): deslocamento de natação de 6 m (D).
- Cavalo Marinho (324): não tem visão no escuro, e a Percepção passiva é 10 (D).
- Coruja (325): Sabedoria 12 (D).
- Coruja (325): Percepção +3, pela Sabedoria 12 (D).
- Coruja (325): Percepção passiva 13 (D).
- Cobra Voadora (325): falta a característica Sobrevoo (D).
- Coruja Gigante (326): Sabedoria 13 (D).
- Coruja Gigante (326): Percepção +5, pela Sabedoria 13 (D).
- Coruja Gigante (326): Percepção passiva 15 (D).
- Coruja Gigante (326): a tendência é neutro (D).
- Elefante (326): a Investida pede Força CD 12 (D).
- Enxame de Corvos (327): os bicos alcançam 1,5 m (D).
- Enxame de Ratos (328): o sentido é visão no escuro, não percepção às cegas (D).
- Enxame de Serpentes Venenosas (328): o segundo deslocamento é natação, não escalada (D).
- Hiena (330): nível de desafio 0 (10 XP) (D).
- Sapo (336): visão no escuro de 9 m (D).
- Tigre (338): falta a visão no escuro de 18 m (D).
- Tigre Dentes-De-Sabre (338): a mordida causa 10 (1d10 + 5) (D).
- Tigre Dentes-De-Sabre (338): as garras causam 12 (2d6 + 5) (D).
- Urso Negro (339): mordida +4 para atingir (E).
- Urso Negro (339): garras +4 para atingir (E).
- Urso Marrom (339): mordida +6 para atingir (E).
- Urso Marrom (339): garras +6 para atingir (E).
- Arquimago (342): falta que conjura disfarçar-se e invisibilidade à vontade (D).
- Arquimago (342): as magias de 1° nível (D).
- Arquimago (342): as magias de 2° nível (D).
- Druida (345): falta o dano do bordão com as duas mãos (D).
- Guerreiro Tribal (347): Carisma 8 (D).
- Sacerdote (349): Religião +5 (E).
