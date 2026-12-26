# 64: Conteúdo: material dracônico

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Os quatro PDFs curtos com raças, subclasses, talentos, magias e itens dracônicos entram na Biblioteca, com a tradução automática revisada.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] Os termos foram ajustados ao glossário de tradução
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

Entraram 41 itens, em quatro Pacotes, um por PDF. A página é a do PDF:

- Raças (3), `raça.pdf`: Draconato Cromático (2), Draconato de Gema (3), Draconato Metálico (4).
- Subclasses (2), `Classes traduzidas.pdf`: Caminho do Dragão Ascendente, de monge (3); Protetor de Dragonete, de patrulheiro (5).
- Talentos (3), `Talentos Draconatos.pdf`: Dom do Dragão Cromático, de Gema e Metálico (2).
- Magias (7), `Spells e Itens magicos.pdf`: Passo de Ashardalon (1), Transformação Dracônica, Escudo de Platina de Fizban e Travessuras de Nathair (2), Lança Psíquica de Raulothim e Gelo Tolhedor de Rime (3), Invocar Espírito Dracônico (4).
- Itens mágicos (17), no mesmo PDF: Magnetita de Ametista, Lâmina de Cristal e Cinto de Couro de Dragão (5); Lança do Dragão, Arco de Asas de Dragão, Caneta de Esmeralda, Mangual de Tiamat e Estátua de Poderes Incríveis: Canário de Ouro (6); Cachecol de Platina, Poção da Majestade do Dragão, Gema da Trama de Rubi e Broquel de Safira (7); Aniquilador de Topázio (8); Arma da Ira do Dragão (9); Foco Tocado por Dragão (10); Receptáculo do Dragão e Ornamento de Escamas (11).
- Inimigo (1): Canário Gigante (6).
- Dons dracônicos (8), como talentos: Familiar e Renascimento (12); Sentidos, Eco da Visão do Dragão, Presença Aterradora e Alcance Psiônico (13); Tenacidade Escamosa e Língua do Dragão (14).

Nenhum tem par em outro Pacote, e nada ficou de fora por ter versão mais recente. O Draconato do Livro do Jogador tem outra chave (`dragonborn`) e continua: são quatro raças diferentes para escolher.

Lista: os trechos não têm índice. Ela saiu das 28 páginas, vistas em imagem, antes da conversão, e foi comparada de novo no fim. As páginas repetidas entre os PDFs (classes 1 e 2 = raças 3 e 4; talentos 1 = classes 8) contam uma vez, no PDF em que o item está inteiro.

Decisões:

- Página: os PDFs não têm número impresso. A Referência diz a posição no arquivo, que é a que o leitor de PDF mostra, e o título do Pacote diz de qual trecho é ("raças", "classes", "talentos", "magias e itens mágicos"). A do livro inteiro não serviria a quem abre estes PDFs. Já era o que o catálogo fazia; ficou escrito em `docs/conversao-dos-livros.md`.
- O texto foi traduzido de novo, frase a frase, com os termos do glossário, e está inteiro. As regras gerais do capítulo (raças, itens de tesouro, dons) estão repetidas em cada item que depende delas.
- "Drake" é dragonete, como em Guarda Dragonete. "Protetor", e não "guardião", porque o glossário evita esta palavra para o patrulheiro.
- Dom dracônico é talento, com "Dom Dracônico:" no nome e a raridade e a concessão pelo Mestre no pré-requisito, como as Dádivas Sombrias da 62. No app ele ocupa a escolha de um talento, embora no livro venha à parte. O Renascimento pede sempre as duas perícias, e a raça se troca na Ficha.
- Item de tesouro é um item só, com a escolha do estado (Adormecido, Agitado, Desperto, Ascendente) quando ela muda um número da Ficha.
- Só no texto, porque o app não tem Efeito para isso: percepção às cegas, vantagens, cargas, uso por amanhecer, voo igual à caminhada, dano extra, magias só como ritual e o bônus na CD de chi do cinto. O Aniquilador de Topázio não aponta para um equipamento, porque a Biblioteca não tem mosquete: o dano e o alcance estão no texto.
- Dragonete Companheiro e Espírito Dracônico ficam como quadro no texto da característica e da magia, como em Tasha, porque os números mudam com o personagem.
- Ficaram de fora: as falas do Fizban, as legendas, a apresentação geral de raças e de talentos, a tabela Laços de Personagens Dracônicos (classes 8) e o quadro em inglês sobre dar talentos como dons (magias 14). São ambientação ou conselho ao Mestre, sem item.
- O glossário ganhou 50 termos, e nenhum dos antigos mudou.

Suspeitas aceitas: nenhuma. A ferramenta não acusou nenhuma, mas em tradução automática ela só compara com o PDF os dados rolados; o resto foi conferido na imagem e com o texto em inglês.

Correções para o original (45), onde a tradução automática mudou a regra ou perdeu o sentido. A errata oficial não traz este livro:

- `raça.pdf`:
  - p. 1: o tipo é Corruptor (Fiend), e não só demônio. Fonte: de memória, lista de tipos do Livro do Jogador e do Manual dos Monstros.
  - p. 1: Curar Ferimentos não funciona em nenhum dos dois; o nome do tipo é constructo. Fonte: dnd5e.wikidot.com/spell:cure-wounds.
  - p. 2: Arma de Sopro cromática: a linha tem 5 pés, 1,5 metro, de largura. Fonte: dnd5e.wikidot.com/lineage:dragonborn.
  - p. 3: Arma de Sopro de gema: é um cone, e não um raio. Fonte: dnd5e.wikidot.com/lineage:dragonborn.
  - p. 4: Arma de Sopro metálica: é um cone, e não um raio. Fonte: dnd5e.wikidot.com/lineage:dragonborn.
- `Classes traduzidas.pdf`:
  - p. 5: Aspecto Ascendente: o dano são quatro jogadas do dado de Artes Marciais. Fonte: dnd5e.wikidot.com/monk:ascendant-dragon.
  - p. 6: O espírito é um drake (dragonete), e não um dragão. Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 6: Origem 3: quem nasce da pedra é o drake (dragonete), e não um pato. Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 7: A criatura invocada é o drake (dragonete). Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 7: Quem permanece é o drake (dragonete), e não um pato. Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 7: Dragonete Companheiro: ele age por conta própria quando quem está incapacitado é o patrulheiro. Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 7: Golpes Infundidos: a distância e a reação são do drake (dragonete). Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 7: Vínculo de Presa e Escama: quem cresce é o drake (dragonete). Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 7: Presa Mágica: a mordida é do drake (dragonete). Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 8: Sopro do Dragonete: quem sopra é o drake (dragonete). Fonte: dnd5e.wikidot.com/ranger:drakewarden.
  - p. 8: Mordida Fortalecida: a mordida é do drake (dragonete). Fonte: dnd5e.wikidot.com/ranger:drakewarden.
- `Spells e Itens magicos.pdf`:
  - p. 1: Gelo Tolhedor de Rime: as classes são feiticeiro e mago (sorcerer, wizard). Fonte: dnd5e.wikidot.com/spell:rimes-binding-ice.
  - p. 1: Escudo de Platina de Fizban: as classes são feiticeiro e mago (sorcerer, wizard). Fonte: dnd5e.wikidot.com/spell:fizbans-platinum-shield.
  - p. 2: Passo de Ashardalon: o limite é uma vez por turno, de qualquer criatura, e não uma vez no turno de quem conjura. Fonte: dnd5e.wikidot.com/spell:ashardalons-stride.
  - p. 2: Transformação Dracônica: a metade do dano é para quem passa no teste. Fonte: dnd5e.wikidot.com/spell:draconic-transformation.
  - p. 3: Lança Psíquica de Raulothim: o próximo turno é o de quem conjura. Fonte: dnd5e.wikidot.com/spell:raulothims-psychic-lance.
  - p. 3: Gelo Tolhedor de Rime: o gelo tolhe e zera o deslocamento, mas não dá a condição impedido. Fonte: dnd5e.wikidot.com/spell:rimes-binding-ice.
  - p. 3: Gelo Tolhedor de Rime: o mesmo, no efeito do gelo. Fonte: dnd5e.wikidot.com/spell:rimes-binding-ice.
  - p. 3: Gelo Tolhedor de Rime: o mesmo, no sucesso. Fonte: dnd5e.wikidot.com/spell:rimes-binding-ice.
  - p. 5: Invocar Espírito Dracônico: o ataque Rend é Rasgar, o mesmo dos Ataques Múltiplos. Fonte: dnd5e.wikidot.com/spell:summon-draconic-spirit.
  - p. 5: Magnetita de Ametista: a raridade é muito raro (rare foi traduzido por cru). Fonte: dnd5e.wikidot.com/wondrous-items:amethyst-lodestone.
  - p. 5: Lâmina de Cristal: a raridade é raro. Fonte: dnd5e.wikidot.com/wondrous-items:crystal-blade.
  - p. 5: Cinto de Couro de Dragão: o de +2 é raro. Fonte: dnd5e.wikidot.com/wondrous-items:dragonhide-belt.
  - p. 6: Lança do Dragão: as armas são lance e pike, lança de montaria e lança longa. Fonte: dnd5e.wikidot.com/wondrous-items:dragonlance.
  - p. 6: Lança do Dragão: a dos soldados é a lança longa, e a dos cavaleiros, a de montaria. Fonte: dnd5e.wikidot.com/wondrous-items:dragonlance.
  - p. 6: Lança do Dragão: a distância é de quem empunha a arma. Fonte: dnd5e.wikidot.com/wondrous-items:dragonlance.
  - p. 6: Arco de Asas de Dragão: a raridade é raro. Fonte: dnd5e.wikidot.com/wondrous-items:dragon-wing-bow.
  - p. 6: Canário de Ouro: vale enquanto faltarem ao dono metade ou mais dos pontos de vida. Fonte: dnd5e.wikidot.com/wondrous-items:figurine-of-wondrous-power.
  - p. 7: Cachecol de Platina: é a escama (scale) que vira escudo. Fonte: dnd5e.wikidot.com/wondrous-items:platinum-scarf.
  - p. 7: Cachecol de Platina: a arma é o martelo leve (light hammer). Fonte: dnd5e.wikidot.com/wondrous-items:platinum-scarf.
  - p. 7: Cachecol de Platina: é a escama que desaparece. Fonte: dnd5e.wikidot.com/wondrous-items:platinum-scarf.
  - p. 7: Gema da Trama de Rubi: qualquer conjurador (spellcaster) pode se sintonizar, e não só feiticeiro. Fonte: dnd5e.wikidot.com/wondrous-items:ruby-weave-gem.
  - p. 7: Broquel de Safira: a raridade é muito raro. Fonte: dnd5e.wikidot.com/wondrous-items:sapphire-buckler.
  - p. 9: Itens de tesouro: quem perde poder é o item, e não o tesouro. Fonte: dnd5e.wikidot.com/wondrous-items:dragons-wrath-weapon.
  - p. 10: Foco Tocado por Dragão: qualquer conjurador (spellcaster) pode se sintonizar. Fonte: dnd5e.wikidot.com/wondrous-items:dragon-touched-focus.
  - p. 10: Foco Tocado por Dragão, metálico: a vantagem é no teste de resistência. Fonte: dnd5e.wikidot.com/wondrous-items:dragon-touched-focus.
  - p. 11: Receptáculo do Dragão: a poção precisa ser bebida em 24 horas. Fonte: dnd5e.wikidot.com/wondrous-items:dragon-vessel.
  - p. 12: Dons dracônicos: a raridade do dragão jovem é raro. Fonte: dnd5e.wikidot.com/draconic-gifts.
  - p. 13: Renascimento Dracônico: as perícias são da raça (race) anterior. Fonte: dnd5e.wikidot.com/draconic-gifts.
  - p. 13: Eco da Visão do Dragão: a magia é Contato Extraplanar (contact other plane). Fonte: dnd5e.wikidot.com/draconic-gifts.

Conferência: a amostra teve 13 dos 41 itens, comparados com a imagem da página, sem erro nos dados: as três raças, as duas subclasses, os três talentos, Escudo de Platina de Fizban, Magnetita de Ametista, Cinto de Couro de Dragão, Broquel de Safira e Ornamento de Escamas. A ficha do Canário Gigante foi conferida à parte. Além de `importar.mjs` e `magias-nas-fichas.mjs`, `fizban-magias/efeitos.mjs` compara 74 valores da Ficha com os escritos à mão a partir das páginas.
