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
