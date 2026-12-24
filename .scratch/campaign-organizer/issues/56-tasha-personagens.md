# 56: Conteúdo: Tasha, artífice, subclasses e talentos

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O artífice, as subclasses, as características opcionais e os talentos do Caldeirão de Tasha entram na Biblioteca, com Efeitos.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] Os acentos embaralhados pela extração foram corrigidos
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

O que entrou:

- Pacote `caldeirao-de-tasha`, com 108 itens em 21 lotes: a classe artífice, 30 subclasses, 61 características opcionais (25 são opções novas de escolhas que já existiam e 36 o Mestre liga), 15 talentos e a Linhagem Personalizada, como raça.
- Pacote `guia-de-xanathar`: as 14 invocações místicas que a issue 54 deixou de fora. Tem agora 203 itens, e os 189 anteriores ficaram idênticos à cópia feita antes.

O que o app passou a fazer, porque o conteúdo exigia. Nada conhece uma classe pelo nome, e Pacotes, Conteúdo próprio e Campanhas já gravados continuam valendo:

- Tipo novo da Biblioteca, "Característica opcional" (`caracteristica-opcional`). O que um livro acrescenta à classe de outro é um item próprio, que diz de quais classes ou subclasses é; o item da classe nunca muda (ADR 0001). Com `escolha`, é mais uma opção daquela escolha, guardada na Ficha pelo identificador, como magias e talentos. Sem ela, o Mestre a liga em cada Personagem, a partir do nível dela, na Ficha, na criação guiada ou na subida de nível; desligada, não é pendência. Ela pode tomar o lugar de outras características.
- Efeito novo `lista-de-magias`: a lista de uma classe pode citar magias de outros livros. A de uma classe vale na Biblioteca inteira; a de outro item, só na Ficha em que ele vale. É assim que o artífice tem lista e que as magias adicionais das outras classes só contam quando ligadas.
- Uma `escolha` pode usar as opções da escolha de uma classe ou subclasse que o Personagem não tem. É o que os talentos de iniciação pedem.
- Bônus em `sintonizacao`, que não estava no pedido: o artífice passa a 4, 5 e 6 itens sintonizados nos níveis 10, 14 e 18, e a Ficha fixava 3.
- `personagens.json` passou à versão 15, com migração.
- Na ferramenta de conversão, `evitar` pode valer só em alguns livros (`livros`, no glossário), e a troca de um termo conta com as palavras antes dele que concordam com ele.

Conferência:

- Lista: comparada com o sumário (página 3) e com os títulos do capítulo 1, sem faltas.
- Amostra: todos os 108 itens e as 14 invocações, comparados campo a campo com a imagem da página. Um erro de digitação do livro achado assim era procurado nos demais itens.
- Acentos: não sobrou no Pacote nenhum caractere estranho ao português, e foram lidas uma a uma as palavras que só diferem de outra pelo acento e as que não aparecem em nenhum outro livro.
- São 116 correções em `correcoes.json`, e 16 novas no do Xanathar. As tabelas de magias adicionais e a de magias do artífice foram lidas das imagens, porque não têm texto no PDF ou vêm com as colunas misturadas.
- São 78 suspeitas aceitas no Tasha e 14 nas invocações, uma a uma, depois de vistas na imagem, com base no aval do usuário repassado pelo coordenador para as issues 53 a 59.
- Fichas, com o código do app e sem falhas: 207 de classes e subclasses, em cada nível em que ganham algo e no 20º, e 172, uma por opção de escolha. Outras 599 conferências cobrem o artífice do 1º ao 20º nível e a lista de magias dele, as opções novas nas 173 escolhas de todas as classes e subclasses dos Pacotes (só aparecem nas certas), cada característica opcional ligada e desligada, cada talento, a linhagem e as invocações.
- Importação com o SRD e todos os Pacotes prontos, sem falhas. Os outros quatro foram reconferidos com o glossário novo, sem nada a apontar.

Decisões de conteúdo:

- Golpes Abençoados toma o lugar de Golpe Divino e de Conjuração Poderosa, e também das mesmas características com os nomes que elas têm na Forja e na Sepultura, do Xanathar.
- Maestria em Itens Mágicos entra no 18º nível, como na tabela da classe (página 9), e não no 14º, como no título dela (página 13).
- Replicar Item Mágico entra como uma opção de infusão por item das tabelas (páginas 20 e 21), e os itens comuns, como uma só. Escolher uma não põe o item no inventário.
- Tocado pelas Fadas e Tocado pelas Sombras trazem as magias possíveis como opções, porque uma escolha do app não filtra magias por escola.
- Os quadros de estatísticas de companheiros (Defensor de Aço, Servo Homúnculo, Item Dançante, Espírito do Fogo Selvagem e as três bestas do patrulheiro) estão no texto: dependem do nível e do bônus de proficiência de quem os tem, e um Inimigo tem números fixos.

Patrulheiro, para o usuário saber:

- As características opcionais foram escritas para o patrulheiro original, e o do Livro do Jogador carregado é o revisado. Hábil toma o lugar de Explorador Natural; Inimigo Eleito, o de Inimigo Favorito, mas Inimigo Favorito Maior e Matador de Inimigos continuam; Consciência Primordial, o de Consciência Primitiva; Véu Natural, o de Mimetismo; Companheiro Primitivo, o de Companheiro Animal, e as outras características do Conclave da Besta continuam. Se alguma sobrar, o Mestre decide na mesa.
- Andarilho Feérico e Portador do Enxame dão algo nos níveis 3, 7, 11 e 15. Como nas subclasses do Xanathar, no 5º nível o patrulheiro fica sem Ataque Extra. Não foi inventada regra.

Fica só no texto, porque os Efeitos do app não representam:

- visão no escuro, idiomas, vantagens, dano extra, armas de fogo e o que depende de situação;
- escalada e natação iguais à caminhada, em Hábil: só o aumento da caminhada é Efeito;
- pré-requisitos das invocações, das infusões e dos talentos: o app mostra, mas não confere;
- magias conjuradas com outro recurso, como pontos ou Canalizar Divindade, ou um número de vezes que depende de um atributo: em Reagentes Restauradores, o recurso com os usos é Efeito, e a magia fica no texto;
- não repetir uma opção tirada das listas de duas classes: um paladino com Iniciado em Combate, que usa a lista do guerreiro, pode marcar duas vezes o mesmo estilo de luta. Na mesma lista, a Ficha não deixa.

Ficou de fora, porque não é item: as regras de trocar origem, idiomas, perícias e subclasse (páginas 6 e 7), os Estilos de Mestres de Batalha (62 e 63), a ambientação do artífice, as aberturas de grupo e as falas da Tasha, os patronos de grupo (capítulo 2) e os ajudantes e as ferramentas do Mestre (capítulo 4). As magias e os itens mágicos (capítulo 3) são da issue 57.

Em aberto, para o usuário decidir. Ficou como no livro, mas o original em inglês, de memória e sem conferência, parece dizer outra coisa:

- Artífice, equipamento inicial (página 10): pacote de explorador; seria o de aventureiro.
- Atirador, Proficiência com Ferramentas, Canhão Místico (16) e Arma de Fogo Arcana (17): ferramentas de carpinteiro; seriam as de entalhador.
- Cavaleiro Rúnico, Proficiências Bônus (60): ferramentas de artesão, que entraram como escolha; seriam as de ferreiro.
- Domínio da Paz, Vínculo Encorajador (38): o livro não diz quantos usos; seriam iguais ao bônus de proficiência, por descanso longo.
- Domínio do Crepúsculo (39 e 40): falta a característica de 17º nível (Twilight Shroud).
- Guerreiro Psiônico, Baluarte Telecinético (59): volta em descanso curto ou longo; seria só no longo.
- Lâmina Cantante, Canção da Lâmina (69): volta em descanso curto ou longo; seria só no longo.
- Magias Adicionais de Druida (41): a tabela não traz Invocar Besta no 2º nível; traria. A descrição da magia é da issue 57.
- Companheiro Primitivo (56): a Besta do Mar e a do Céu repetem os números da Besta da Terra. A do Mar teria deslocamento de 1,5 metro; a do Céu seria Pequena, com 4 PV mais 4 por nível (d6), deslocamento de 3 metros, Força 6, Destreza 16 e Constituição 13. O dano do ataque da do Céu, no próprio livro, já usa Destreza 16.
- Telecinético (82): o empurrão usa uma ação mágica; seria ação bônus.
- Alma Laminada, Lâminas Psíquicas (67): o livro perdeu uma linha. Uma nota entre colchetes no item diz o que falta.

Corrigido pelo original, de memória, por ser engano claro:

- as magias de 7º e 9º nível do Domínio da Ordem (37), onde a tabela traz o nome de um cenário;
- Aura de Vida, no lugar de uma "Aura de Devoção" que não existe como magia, no Domínio do Crepúsculo (39) e no Círculo do Fogo Selvagem (44);
- uma palavra que sobrava na Runa da Pedra, do Cavaleiro Rúnico (61);
- a ordem das palavras do bônus de dano da Arma de Fogo Arcana, do Atirador (17): as palavras são do livro, e a ordem é a do original.

Corrigido por outra página ou pela própria regra: termos mal traduzidos e medidas em pés no Canhão Místico e no Canhão Explosivo, do Atirador (16 e 17); o resultado até o qual vale o Arrebatamento da Ordem, da Alma Cronométrica (50), que inclui o 9, como nas páginas 29 e 44; a Trombeta da Destruição, que não pede sintonização no Guia do Mestre (21).

Para as próximas issues:

- Issue 57: 21 magias são citadas aqui e ainda não têm item. Criá-las com estas chaves: `blade-of-disaster`, `booming-blade`, `dream-of-the-blue-veil`, `green-flame-blade`, `intellect-fortress`, `lightning-lure`, `mind-sliver`, `spirit-shroud`, `summon-aberration`, `summon-beast`, `summon-celestial`, `summon-construct`, `summon-elemental`, `summon-fey`, `summon-fiend`, `summon-shadowspawn`, `summon-undead`, `sword-burst`, `tashas-caustic-brew`, `tashas-mind-whip` e `tashas-otherworldly-guise`. Até lá, a importação e as Fichas funcionam: a Mente Aberrante, a Alma Cronométrica e o Andarilho Feérico mostram a chave no lugar do nome, e as listas não as oferecem.
- Issue 57: a descrição de `summon-shadowspawn` (114) diz 8º círculo, e as listas das páginas 30 e 68, 3º; a escola de `summon-undead` muda entre a lista (68) e a descrição (113), e ficou a da descrição; alguns nomes de magia mudam entre a lista e a descrição.
- As chaves das escolhas e os nomes das características de uma classe passam a ser citados por outros Pacotes. Renomeá-los em um Pacote pronto desliga, sem erro, o que os cita.
- O talento Adepto Marcial, do Livro do Jogador, já pode oferecer as manobras, com `subclasse` na escolha. Os Pacotes prontos não foram mudados para isso.
- Em `livros/conversao/caldeirao-de-tasha/`, `palavras_trocadas.py`, `concordancia.py`, `pares_estranhos.py` e `genero.py` aceitam outro livro e acham erros de digitação que dão uma palavra de verdade.
- `termos.py glossario` refaz o glossário a partir da cópia anterior a esta issue: acrescente os termos novos nele, ou direto no glossário sem rodá-lo de novo.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 50 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- O Companheiro Primitivo passou a ser do Senhor das Feras (`beast-master`), o arquétipo oficial, e não do Conclave da Besta.
- `fichas-1.mjs` e `efeitos.mjs` têm os valores esperados já com as correções.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Linhagem Personalizada (7): conta como raça própria (E).
- Artífice, equipamento inicial (10): é o pacote de 12 po (dungeoneer’s pack) (T).
- Artífice, Engenharia Mágica (10): faltava a quarta propriedade (T).
- Lista do artífice (11): Purificar Alimentos pode ser ritual (E).
- Armeiro, Armadura Perfeita (Guardião) (16): puxa até 7,5 metros, se a criatura falhar (E).
- Atirador (16): a ferramenta é a de entalhador (woodcarver’s tools) (T).
- Atirador, Canhão Místico (16): ferramentas de entalhador (T).
- Atirador, Arma de Fogo Arcana (17): ferramentas de entalhador (T).
- Disparo Recorrente (20): ignora a recarga, e não a munição (T).
- Disparo Recorrente (20): vale para quem estiver com a arma (E).
- Caminho da Besta, Mordida (23): só com menos da metade dos pontos de vida (T).
- Caminho da Besta, Chamado de Caça (24): o bônus é no dano (T).
- Colégio da Criação, Espetáculo Animado (27): não vale para item vestido ou carregado (E).
- O Gênio, Ira do Gênio (33): só nos seus turnos (T).
- O Gênio, Receptáculo do Gênio (33): a cerimônia também repõe um receptáculo perdido (T).
- Domínio da Ordem, Golpe Divino (38): só nos seus turnos (T).
- Domínio da Paz, Vínculo Encorajador (38): faltava o limite de usos (T).
- Domínio da Paz, Bálsamo da Paz (38): não cura você mesmo (T).
- Domínio do Crepúsculo, Golpe Divino (40): só nos seus turnos (T).
- Domínio do Crepúsculo (40): faltava a característica de 17° nível (Twilight Shroud) (T).
- Magias adicionais do druida (41): faltava Invocar Besta (T).
- Círculo dos Esporos, Entidade Simbiótica (42): só ataques com arma (T).
- Espírito do Fogo Selvagem (45): Carisma 11 (T).
- Mente Aberrante, Implosão Anômala (48): a CD é a das suas magias (E).
- Dons de Faéria (53): são galhadas (T).
- Dons de Faéria (53): combinam com a estação do ano (T).
- Andarilho Feérico, Andarilho da Névoa (54): a criatura precisa querer ir (T).
- Portador do Enxame, Enxame Reunido (54): vale enquanto você estiver vivo (E).
- Portador do Enxame, Enxame Reunido (54): só nos seus turnos (T).
- Companheiro Primitivo (55): você cede um ataque, e não a ação toda (T).
- Besta do Mar (56): 1,5 metro fora da água (T).
- Besta do Céu (56): tamanho, pontos de vida, deslocamento e atributos (o livro repetia os da Besta da Terra) (T).
- Manobra Lançamento Rápido (58): é um ataque à distância (T).
- Guerreiro Psiônico, Golpe Psiônico (59): só nos seus turnos (T).
- Guerreiro Psiônico, Baluarte Telecinético (59): só com descanso longo (T).
- Guerreiro Psiônico, Mestre Telecinético (59): sentido trocado (T).
- Cavaleiro Rúnico, Proficiências Bônus (60): são as ferramentas de ferreiro (T).
- Runa da Nuvem (60): você precisa ver a criatura atacada (T).
- Cavaleiro Rúnico, Poderio Gigante (61): só nos seus turnos (T).
- Alma Laminada, Lâminas Psíquicas (67): faltava uma linha no livro (T).
- Alma Laminada, Mente Pura (67): repetir custa três dados (T).
- Formulação de Truques (68): vale para truques de mago (T).
- Lâmina Cantante, Canção da Lâmina (69): só com descanso longo (T).
- Ordem dos Escribas, Manifestar Mente (71): basta a mente ver o espaço (T).
- Máscara Misericordiosa (73): é lisa (blank), e não preta (black) (T).
- Caminho da Forma Astral (75): é uma saraivada de ataques (barrage), e não uma barreira (T).
- Juramento da Glória, Lenda Viva (78): só nos seus turnos (T).
- Adepto Místico (80): você escolhe o atributo de conjuração (E).
- Esmagador (81): quem se move é o alvo (T).
- Telecinético (82): é uma ação bônus (T).
