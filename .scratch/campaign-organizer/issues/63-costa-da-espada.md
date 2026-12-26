# 63: Conteúdo: Costa da Espada, com OCR

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As opções de personagem e magias do Guia da Costa da Espada entram na Biblioteca. O livro é só imagem e precisa de OCR.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O OCR roda neste computador, sem enviar as páginas a serviços externos
- [x] O texto reconhecido foi revisado antes da conversão
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

Feito. O Pacote tem 40 itens: 1 sub-raça, 2 raças, 6 subclasses, 6 opções do Guerreiro Totêmico, 12 equipamentos e 13 antecedentes. Não há magia nova que valha.

OCR: `npm run livros -- reconhecer costa-da-espada` usa o reconhecimento de texto do Windows, neste computador e sem rede. Leu as 161 páginas; o deslocamento é 1. O número impresso confere em 137, difere em 4 (leitura errada na margem) e não foi lido em 20.

Revisão: as 25 páginas de que saem itens foram comparadas por inteiro com a imagem. As outras foram vistas em miniatura e varridas no texto por dados, testes, preços e magias, só para saber que não têm item: o texto delas não foi revisado. O registro está em `revisao.json`, na pasta do livro. São 191 correções, 28 delas para o original.

Ficou de fora, porque vale a versão mais recente:

- Do Multiverso: Duergar, Gnomo das Profundezas e Aasimar (que aqui só é citado). De Mordenkainen: o talento Magia Svirfneblin.
- Do Xanathar: Manipulador (Mastermind), Espadachim, Feitiçaria da Tempestade e Alma do Sol.
- Do Tasha: Lâmina Cantante e os quatro truques (`booming-blade`, `green-flame-blade`, `lightning-lure`, `sword-burst`).
- Do Livro do Jogador: o Shawm, que já está lá como Oboé, e as sub-raças para as quais este livro só remete a ele.

Não cabe nos tipos da Biblioteca, ou não é item: poços da lua (127), Totens Uthgardt (122) e o apêndice (155 a 157), que só adaptam opções existentes, e os quadros de ordens, mercenários, tribos, deuses e lugares.

Decisões:

- Meio-Elfo Variante e Tiefling Variante são raças inteiras: os traços comuns vêm do Livro do Jogador, e as trocas do quadro são escolhas.
- Vigia da Cidade: Investigador é um antecedente à parte, porque troca uma perícia.
- "Instrumento musical", nos antecedentes deste livro, oferece os 10 do Livro do Jogador e os 11 daqui.
- Enviado Real: a escolha tem Persuasão e as quatro alternativas. Quem já é proficiente em Persuasão escolhe outra.

Correções para o original (fontes: errata oficial; o texto em inglês no wikidot; o artigo de Ed Greenwood sobre a música dos Reinos):

- Errata: Meio-Elfo (116), Sentidos Aguçados sai das trocas; Asas do Tiefling (118), não com armadura pesada; Onda Inspiradora (128), 17 → 18; Desafio do Campeão (133), ação bônus; Herdeiro (150), só a ferramenta escolhida.
- Furioso (121): o Mestre pode remover a restrição, e não impor; ataque corpo a corpo com arma, com os espinhos; dano perfurante ao agarrar; Retribuição Farpada, dano perfurante e "incapacitado" no lugar de "inconsciente".
- Tigre (122), 14º nível: ataques com arma.
- Domínio Arcano (125): "demônio" → "corruptor"; ver e ouvir → ver ou ouvir.
- Cavaleiro Dragão Púrpura (128): ver e ouvir → ver ou ouvir (Pranto da União, Onda Inspiradora e Bastião); Onda Inspiradora, ataque com arma.
- O Eterno: magia nociva (139); descansar, e não dormir (140).
- Antecedentes: canivete, e não caneta (146); Cortesão, Persuasão (147); Cavaleiro da Ordem, roupas de viajante (151); Uthgardt, instrumento ou ferramenta de artesão, e não os dois (154).
- Instrumentos (124), pelo artigo: Gaita Escocesa → Glaur, no nome e no texto; Thellar → Thelarr; Zulkoon, órgão de foles.

Suspeitas aceitas (85), cada uma vista na imagem; o motivo de cada uma está em `aceitas.json`:

- Nomes (4): Halfling do Espírito Sagaz no singular e o rótulo do aumento dele (110); Meio-Elfo Variante (116); Tiefling Variante (118).
- Meio-Elfo Variante (30): frases dos traços iguais às do Livro do Jogador (24 e 39): Aumento no Valor de Habilidade, Idade, Tendência, Tamanho, Deslocamento, Visão no Escuro, Ancestral Feérico, Idiomas, Treinamento Élfico com Armas, Pés Ligeiros, Máscara da Natureza, Truque e Magia Drow.
- Tiefling Variante (27): idem (43): Aumento no Valor de Habilidade, Idade, Tendência, Tamanho, Deslocamento, Visão no Escuro, Resistência Infernal, Legado Infernal e Idiomas. Três são frases de ligação escritas aqui para as escolhas do quadro.
- Linhas de tabela escritas como lista: magias do Domínio Arcano (125) e Banimento Arcano (126), 8; magias da Coroa (133), 3; magias do Eterno (139), 5.
- Frases que mudam de página ou de coluna: Eterno (139 e 140), Artesão do Clã (145 e 146), Viajante Distante (148) e Cavaleiro da Ordem (151 e 152).
- Mercenário Veterano (152): os quatro jogos do Livro do Jogador, no lugar de "algum jogo à sua escolha".

Conferência:

- Sumário (3) e caixas informativas comparados com a lista: tudo está aqui ou entre o que ficou de fora.
- Amostra sorteada de 8 dos 40 itens, campo a campo com a imagem: nenhum erro. Os erros apareceram antes, na comparação das páginas.
- Importação em memória com o SRD e os outros nove Pacotes, sem falhas. As subclasses passaram por 39 Fichas, e a sub-raça, cada opção das variantes, os totens, os antecedentes, a armadura e o Enviado Real, por 153 conferências, com valores escritos à mão a partir da imagem, sem falhas.
- Os Pacotes dos outros nove livros e o glossário não mudaram.

Para as próximas issues:

- `reconhecer` chama um script do PowerShell e só funcionou a partir dele. Serve para outro PDF só de imagem.
