# 51: Conteúdo: Manual dos Monstros (parte 2)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O segundo terço dos Inimigos do Manual dos Monstros, na ordem do livro, entra na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 141 Inimigos, em 25 lotes: páginas 151 a 284, dos Gênios até Stirge. O Pacote passou a ter 285. Os 144 da parte 1 ficaram idênticos.
- Processo, cortes e decisões são os da issue 50.
- Lista e índice: os 141 blocos foram gerados, sem faltas nem repetições. As diferenças em relação ao índice são do índice (variantes sem bloco próprio, páginas e grafias).
- Amostra: 20 itens (14%), sorteados pelo relatório, conferidos campo a campo com a imagem, incluindo as páginas da descrição, sem erro. Os 141 foram relidos inteiros antes disso.
- O que a releitura achou foi corrigido e procurado também na parte 1, sem outros casos: nome de outra criatura no bloco e nomes de magia diferentes dos do Livro do Jogador (quatro foram para o `glossario.json`).
- O que não fechou nas contas foi visto na imagem: 26 correções em `correcoes.json`, cada uma com motivo (uma, a dos reflexos da Lâmia, é de memória), e 25 suspeitas aceitas uma a uma.
- Importação, com o Livro do Jogador: os 285 Inimigos foram à Biblioteca, a um Encontro e a um Combate, e tudo o que se pode rolar foi rolado (496 ataques e 769 danos), sem falhas.

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- **Imunidades e resistências:** Marid é imune a ácido, elétrico e frio (original: só resistente); Mephit da Fumaça é imune a frio (original: fogo); Senhor das Múmias resiste a armas não mágicas (creio que seja imune); Guardião do Escudo não tem imunidade a veneno; Horror de Elmo não tem a energia, necrótico e veneno; Sombra tem a condição inconsciente no lugar de amedrontado.
- **Sentidos:** Golens de Ferro e de Pedra e Otyugh, visão no escuro de 18 metros (original: 36); Hobgoblin Senhor da Guerra, 36 (original: 18); Horror de Gancho, percepção às cegas e visão no escuro trocadas; Nagas, visão verdadeira em vez de visão no escuro; Grimlock, perde a percepção às cegas quando surdo "ou" sem olfato (original: "e").
- **Alcances e áreas:** Gigante de Pedra, clava de 3 metros (original: 4,5); Gorgon, cone de 3 (original: 9); Kraken, tentáculo de 6 (original: 9); Roca, 4,5 e 3 (creio que 3 e 1,5); Slaad Verde, chamas a 45 (creio que 18).
- **Números:** Kraken, CD 22 (creio que 23); Otyugh, Pancada CD 15 (creio que 14); Salamandra, Corpo Ardente 1d6 (creio que 2d6); Sacerdotisa Sahuagin, ND 3 (creio que 2).
- **Traços e magias:** Rei/Rainha do Povo Lagarto sem o traço do tridente; pedra do Gigante de Pedra sem o teste de resistência; Djinni com muralha de vento (original: caminhar no vento); Salamandra compreende Ignan, mas não fala.
- A Percepção passiva impressa do Kuo-Toa Açoitador (19) e do Quadrone (14) não é a calculada (16 e 12). O app calcula.
- Erros de digitação do livro que não mudam a regra ficaram.

Para a issue 52, em `livros/conversao/`:

- Copie `manual-dos-monstros/inimigos_2.py` e `corrigir_2.py`. O segundo acrescenta a `correcoes.json` sem duplicar, mas não altera uma correção já gravada.
- `descricao.py` passou a aceitar "N/dia cada" nas listas de magia; a parte 1 sai igual com ele.
- Confira os nomes das magias com o Livro do Jogador, e procure no bloco o nome de outra criatura: foi o engano mais comum do livro nesta parte.
- `lotes_todos.py` leva mais de 1 minuto com os 51 lotes: rode em segundo plano.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 46 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (D) as fichas do D&D Beyond, regras de 2014; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Djinni (154): a magia é caminhar no vento (D).
- Marid (156): é resistência, não imunidade (T).
- Gigante de Pedra (163): a clava alcança 4,5 m (D).
- Gigante de Pedra (163): falta o teste contra cair com a pedra (D).
- Gnoll Presa de Yeenoghu (170): o tipo é corruptor (D).
- Golem de Carne (176): falta a frase que acaba com a fúria (D).
- Golem de Ferro (177): visão no escuro de 36 m (D).
- Golem de Pedra (177): visão no escuro de 36 m (D).
- Gorgon (178): o Sopro Petrificante é um cone de 9 metros (D).
- Grell (179): o bico atinge um alvo (E).
- Guardião do Escudo (183): falta a imunidade a dano de veneno (D).
- Harpia (184): o alvo deve se mover, sem precisar usar Disparada (E).
- Horror de Elmo (192): falta a imunidade a energia, necrótico e veneno; não é imune a exausto (T).
- Horror de Gancho (193): percepção às cegas 18 m e visão no escuro 36 m (E).
- Kraken (200): o tentáculo alcança 9 m (D).
- Kraken (200): a Tempestade de Relâmpagos pede CD 23 (D).
- Kraken (200): a Nuvem de Tinta pede CD 23 (D).
- Lobisomem (210): Ataques Múltiplos conforme a forma (E).
- Lich (211): Arcanismo +19 (E).
- Lich (211): Romper Vida afeta quem não é morto-vivo (E).
- Mephit do Vapor (225): Inteligência 11 e Carisma 12 (D).
- Mephit da Fumaça (225): a imunidade é a fogo, não a frio (T).
- Senhor das Múmias (237): é imunidade, não resistência, a ataques não mágicos (D).
- Naga dos Ossos (238): o sentido é visão no escuro, não visão da verdade (T).
- Naga Guardiã (239): o sentido é visão no escuro, não visão da verdade (D).
- Naga Espiritual (239): o sentido é visão no escuro, não visão da verdade (D).
- Espada Voadora (242): não é imune a exausto (D).
- Tapete Sufocador (242): não é imune a exausto (D).
- Observador, ação de covil (244): a área é um quadrado de 15 metros (50 pés) de lado (T).
- Tirano da Morte, ação de covil (244): a área é um cubo de 15 metros (50 pés) de lado (T).
- Observador, Raio de Desintegração (245): é um cubo de 3 metros (10 pés) de lado (T).
- Tirano da Morte, Raio de Desintegração (246): é um cubo de 3 metros (10 pés) de lado (T).
- Otyugh (255): visão no escuro de 36 m (D).
- Otyugh (255): a Pancada com Tentáculos pede CD 14 (D).
- Rei/Rainha do Povo Lagarto (264): falta a característica Espetar (Skewer) (T).
- Rei/Rainha do Povo Lagarto (264): também fala Abissal (T).
- Quimera (267): os chifres causam concussão (D).
- Ressurgido (270): nível de desafio 5 (1.800 XP) (D).
- Ressurgido (270): o novo corpo é um cadáver humanoide (E).
- Roca (271): o bico alcança 3 m (D).
- Roca (271): as garras alcançam 1,5 m (D).
- Sacerdotisa Sahuagin (273): nível de desafio 2 (450 XP) (D).
- Salamandra (275): o Corpo Ardente causa 7 (2d6) (D).
- Sirenídeo (277): não tem Percepção, e a passiva é 10 (E).
- Slaad Cinza (280): Percepção +7 (E).
- Sombra (282): a imunidade é a amedrontado, não a inconsciente (D).
