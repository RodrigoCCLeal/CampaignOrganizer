# Conversão dos livros

Como os livros do Mestre, em PDF, viram Pacotes. A ferramenta fica em `ferramentas/conversao/`, fora do app, e roda sem internet com `npm run livros -- <comando>`. Sem comando, ela lista todos.

Precisa do Python com o PyMuPDF (`pymupdf`), que lê os PDFs. O `pdftotext` não serve: embaralha os acentos do Caldeirão de Tasha.

## O que nunca sai de `livros/`

O texto dos livros é só para uso pessoal. Tudo o que a ferramenta grava fica em `livros/conversao/`, que o Git ignora; ela recusa gravar fora dali. Vale também para o que você escrever: nenhum trecho de livro entra em commit, teste, issue, documentação ou serviço externo. Os testes usam texto inventado. Os PDFs nunca são alterados.

## Quem faz o quê

| A ferramenta | Quem converte (o agente) |
| --- | --- |
| Extrai o texto de cada página, na ordem de leitura, com a página impressa | Confere na imagem da página o que parecer estranho |
| Divide em lotes os itens esperados | Escreve a lista de esperados, a partir do índice e das listas do livro |
| Prepara o texto e os termos de cada lote | Lê o texto e escreve os itens no formato do Pacote |
| Valida, aponta suspeitas e registra o que está pronto | Corrige, ou aceita a suspeita com um motivo |
| Junta os lotes prontos no Pacote e faz o relatório | Confere a amostra com o livro e importa o Pacote no app |

## Passo a passo

1. `extrair <livro>` grava o texto. Já foi feito para todos os que têm texto; repetir só é preciso se `extrair.py` mudar. Um PDF só de imagens é recusado, para não apagar um texto lido por OCR: o desse vem de `reconhecer <livro>` (veja [Livro que é só imagem](#livro-que-é-só-imagem)).
2. `paginas <livro>` compara o número impresso em cada página com o esperado. As divergências devem ser só números soltos lidos na margem.
3. Escreva os itens do trecho em `<livro>/esperados.json`. Faça isso antes de converter, e a partir do índice do livro: é essa lista que mostra o que faltou.
4. `dividir <livro>` cria os lotes do que ainda não tem um. Os que já existem não mudam, e por isso a lista pode crescer de uma issue para outra. Enquanto houver itens sem lote, os comandos avisam.
5. `proximo <livro>` prepara o primeiro lote que não está pronto e diz que arquivo ler e qual escrever. `lote <livro> <lote>` prepara um escolhido.
6. Escreva os itens em `<livro>/lotes/<lote>.json`. Pode ser aos poucos: o lote fica "em andamento" e diz o que falta.
7. `conferir <livro> <lote>` lista tudo o que há a resolver. `concluir` faz o mesmo e, sem nada a resolver, registra o lote como pronto.
8. `juntar <livro>` grava `<livro>/pacote.json` com os lotes prontos, e uma cópia em `pacotes/<livro>.json`. Antes, confere todos de novo: um termo novo no glossário pode criar suspeitas em um lote que continua "pronto".
9. `relatorio <livro>` grava `<livro>/relatorio.md`. Confira cada item da amostra com o livro (`imagem <livro> <página>` gera a imagem) e corrija o que achar. Se achar um erro, sorteie outra com `--sorteio 2`.
10. Importe o Pacote no app, pela tela da Biblioteca. A pasta `pacotes/` tem todos juntos, para escolher vários de uma vez.

Para continuar em outra sessão, rode `situacao <livro>` e depois `proximo <livro>`. Nada depende da sessão anterior: um lote é "pronto" enquanto os itens, o texto das páginas e a lista de esperados dele forem os mesmos de quando foi concluído. Se algo mudar, ele aparece como mudado, volta a ser o próximo e impede `juntar`, até ser concluído de novo.

## Livro que é só imagem

`reconhecer <livro>` lê as páginas com o reconhecimento de texto do Windows, neste computador e sem internet, e grava `texto.json` como `extrair` faria. As imagens passam direto de um programa a outro: nada vai ao disco nem à rede. Um livro inteiro leva alguns minutos.

- O idioma do livro precisa do reconhecimento de texto instalado no Windows. Sem ele, o comando avisa e não grava nada.
- O comando chama um script do PowerShell. Se o Windows estiver configurado para bloquear scripts, ele falha sem gravar nada, conforme o terminal de onde é chamado; neste computador, funciona a partir de uma janela do PowerShell.
- O OCR devolve linhas soltas, e a ferramenta as põe em ordem: uma coluna e depois a outra, com " | " entre as células de uma tabela. Ele não marca negrito nem parágrafo: veja-os na imagem.

Revise o texto antes de converter, comparando com a imagem cada página de que sai um item. Das outras, basta saber que não têm item nenhum. O que estiver errado vai para `correcoes.json`. Os enganos mais comuns:

- O "º" lido como número: "3º nível" vira "30" ou "32", e "17º", "170".
- Letra no lugar de número nos dados e valores ("Id8", "a O pontos"), ou um espaço no meio ("1 d 12").
- Título em versalete ilegível, acento perdido em maiúscula e letras soltas tiradas das ilustrações.
- Uma célula de tabela que falta, quase sempre a primeira de uma linha.

O registro da revisão, com as páginas vistas e o que se achou em cada uma, fica em `<livro>/revisao.json`.

## Arquivos

Em `livros/conversao/`. Os escritos à mão são conferidos: um campo faltando ou com o nome errado é apontado.

| Arquivo | Quem escreve | Conteúdo |
| --- | --- | --- |
| `glossario.json` | agente | `ingles`, `portugues`, `categoria` e, se houver, `tipo`, `pagina`, `evitar`, `livros`, `obs` |
| `<livro>/texto.json` | ferramenta | O texto extraído ou lido por OCR, por página do PDF |
| `<livro>/esperados.json` | agente | `grupo`, `tipo`, `nome`, `nomeOriginal`, `pagina` e, se houver, `ate`, `tambem`, `confere` |
| `<livro>/correcoes.json` | agente | `pagina`, `trecho`, `correto`, `motivo` |
| `<livro>/original.py` | agente | As correções de `correcoes.json` que trocam a tradução pelo original em inglês (veja [Qual versão vale](#qual-versão-vale)) |
| `<livro>/revisao.json` | agente | Só de livro lido por OCR: o que foi revisado contra a imagem |
| `<livro>/lotes.json`, `progresso.json`, `aceitas.json` | ferramenta | Os lotes, o que foi concluído e as suspeitas aceitas |
| `<livro>/lotes/<lote>.txt` | ferramenta | O que ler para converter o lote |
| `<livro>/lotes/<lote>.json` | agente | Os itens |
| `<livro>/pacote.json`, `relatorio.md`, `paginas/` | ferramenta | O Pacote, o relatório e as imagens |
| `pacotes/<livro>.json` | ferramenta | Uma cópia de cada Pacote, para importar no app |

Em `esperados.json`:

- `grupo` separa assuntos em lotes diferentes e dá nome a eles (`magias` gera `magias-01`).
- `pagina` é a impressa em que o item começa, e vira a da Referência. `ate` é a última; sem ela, a ferramenta inclui a página seguinte.
- `tambem` são outras páginas com texto do item, longe da dele: `[16]`, da descrição de um grupo de Inimigos. Entram no texto do lote e na comparação, e não no tamanho dele.
- `confere` são valores que outra parte do livro diz do item, pelo caminho: `{ "dados.nivel": 3, "dados.classes": ["wizard"] }`, das listas de magias. Assim, a descrição e a lista se conferem.

`correcoes.json` é o lugar dos erros conhecidos do livro, de tradução ou de impressão. O `trecho` tem de aparecer uma só vez na página. O texto já chega corrigido ao lote, e o relatório lista cada correção com o motivo; uma que não se aplica impede de concluir os lotes daquela página. Já estão anotadas as do Dragão Vermelho Adulto (Manual dos Monstros), as dos limites de XP dos níveis 11 e 15 (Guia do Mestre) e a do equipamento do bárbaro (Livro do Jogador).

## Como escrever um item

O formato é o do Pacote (veja [Biblioteca e Pacotes](desenvolvimento.md#biblioteca-e-pacotes)), com uma facilidade: um `texto` pode ser uma só string. Cada linha é um parágrafo, `# ` começa um título, `- ` é uma linha de lista e `**` marca o negrito. No equipamento inicial de uma classe, `texto` é um texto comum.

- **Chave**: a do nome em inglês, como no SRD do app: minúsculas e hifens, sem apóstrofos nem o que está entre parênteses. "Smith’s Tools" é `smiths-tools`. É ela que faz o mesmo item de dois livros ser um só; a ferramenta aponta a que for diferente. Os livros em português não trazem o nome em inglês: use o da edição original.
- **Texto**: fiel ao livro, inclusive nos erros de português, mas com os valores e as regras do original (veja [Qual versão vale](#qual-versão-vale)). De um livro em inglês, traduza com os termos do lote.
- **O que entra**: as regras e a descrição do item. Ficam de fora os quadros, as listas de nomes próprios e a ambientação da raça ou da classe.
- **Tabelas**: o app não as tem. Viram um título e uma lista ("Segunda coluna: valor"). O que a tabela da classe diz e não é característica entra na característica a que se refere.
- **Efeitos**: só o que vale sempre. O que depende de uma situação, como estar em fúria, fica no texto. Usos que aumentam com o nível são o mesmo `recurso` repetido com `nivel`.
- **Opções dentro de uma característica** são uma `escolha`, mesmo sem Efeitos: a Ficha guarda qual foi feita.
- **O que um livro acrescenta à classe de outro** (um estilo de luta, uma invocação, uma característica opcional) é um item `caracteristica-opcional`, e nunca uma mudança no Pacote do outro. Com `escolha`, é mais uma opção daquela escolha; sem ela, é o Mestre que a liga em cada Personagem. As magias que um livro põe na lista de uma classe entram pelo Efeito `lista-de-magias`, pela chave, mesmo que sejam de outro livro.
- O texto dos itens de um livro em português pode ser copiado de `texto.json` por um script seu, em vez de digitado: sai mais fiel e muito mais rápido. Guarde o script em `livros/conversao/`; o da prova, `livro-do-jogador/converter.py`, é só para ler como exemplo: rodá-lo troca `esperados.json` pela lista dele.

## Problemas e suspeitas

Os **problemas** vêm do módulo de regras (`problemasDoPacote`, a mesma conferência de `lerPacote`, sem o limite de três). Ao juntar, o Pacote ainda é importado em uma Biblioteca de memória, com o SRD do app. Nenhuma regra de formato é repetida na ferramenta.

As **suspeitas** são o que o app aceitaria, mas pode estar errado:

| Suspeita | Quando aparece |
| --- | --- |
| Texto diferente do livro | Livro em português: uma frase, nome ou valor não está nas páginas do lote. Todos: um dado rolado não está nelas |
| Coluna misturada | O começo e o fim da frase estão em lugares diferentes |
| Campo vazio, texto cortado, palavra partida, caractere estranho | Restos da extração |
| Número fora da faixa | Dado que não existe, distância que não vem de pés, média que não é a dos dados, ataque ou CD que não saem dos atributos do Inimigo |
| Diferente da lista | Nome, página ou `confere` não batem com `esperados.json` |
| Chave diferente | Não é a do nome em inglês |
| Tradução divergente | Termo que o glossário manda evitar, item com outro nome em outro livro, inglês esquecido no texto |

Cada uma tem um código. Corrija o item ou, se ele estiver certo, `aceitar <livro> <código> "<motivo>"`. A aceitação vale para aquela frase: se ela mudar, a suspeita volta. Uma citação de item que não existe não impede de concluir, porque ele pode estar em outro lote ou livro; o relatório lista todas.

A ferramenta **não** percebe tudo, e por isso a amostra é conferida por uma pessoa ou por quem converte:

- Um parágrafo esquecido no meio de um item não gera suspeita: ela só procura no livro o que foi escrito.
- Um valor certo de outro item das mesmas páginas passa, como o alcance da magia ao lado.
- Nível, escola e outros campos que não são texto só são comparados se estiverem em `confere`.

## Qual versão vale

Quando duas versões de uma regra divergem, vale a mais recente em inglês, sempre dentro do D&D 5e de 2014:

- **Tradução e original**: vale o original, com a errata oficial. Isso inclui o que a tradução esqueceu e o que ela trouxe de um material de teste, como o patrulheiro do Livro do Jogador. A ambientação, a ordem das frases e os nomes ficam como no livro, salvo um nome que a tradução trocou por outra coisa.
- **Dois livros**: vale o publicado por último.
- **Regras de 2024**: nunca. No D&D Beyond, as fichas de 2014 são as marcadas como "Legacy".

As fontes, em ordem: a [errata oficial](https://www.dndbeyond.com/sources/dnd/sae), o SRD 5.1, as fichas do D&D Beyond e, por último, o texto da regra em outras páginas públicas. O que se escreve no lugar do trecho errado é curto e em palavras próprias.

Cada correção dessas é uma linha de `<livro>/original.py`, com a página, o trecho, o correto e o motivo, que começa por "Corrigido para o original" e diz a fonte. Para acrescentar ou desfazer uma, mude `original.py` e, em `livros/conversao/`:

1. Rode `python aplicar_original.py <livro>`, que as leva para `correcoes.json`. No Caldeirão de Tasha, é `python caldeirao-de-tasha/corrigir.py`.
2. Rode os scripts do livro que gravam os itens.
3. Rode `python fechar.py <livro>`, que conclui de novo só os lotes que mudaram, junta e refaz o relatório.
4. Rode `python lista_original.py`, que refaz `livros/correcoes-para-o-original.md`: a lista de todas, com o antes, o depois e a fonte, para uma pessoa conferir.

## Glossário

`glossario.json` vale para todos os livros e segue o Livro do Jogador; `pagina` é onde ele traz o termo. Acrescente os termos novos com a tradução de lá. Os do Manual dos Monstros e do Guia do Mestre só entram se o Livro do Jogador não os tiver.

- `evitar` lista as outras traduções que os livros usam. O Caldeirão de Tasha, por exemplo, diz "salvaguarda" e "contundente". Troque-as pelas do glossário: a comparação com o livro já conta com a troca e com a das palavras antes do termo que concordam com ele, como em "essa mesma". As trocas seguem a ordem do arquivo: o termo que contém outro vem antes dele ("jogada de salvaguarda", e depois "salvaguarda").
- `livros` diz em quais livros vale o `evitar` do termo, quando a palavra é outra coisa nos demais: "Guardião" só é o patrulheiro no Caldeirão de Tasha.
- `tipo` é para nomes de itens: a mesma palavra pode ser uma magia e um equipamento.
- Os nomes de itens não precisam ser repetidos nele. A ferramenta usa os de `esperados.json` do Livro do Jogador e, depois, os dos livros mais antigos.

## Livros

O catálogo, com data de publicação e deslocamento, está em `ferramentas/conversao/livros.ts`. O deslocamento é a página do PDF menos a impressa. "Conferem" são as páginas em que o número impresso foi lido e é o esperado. Os lotes são uma estimativa, pela contagem de magias, Inimigos e itens mágicos no texto e pelos limites normais (5 páginas ou 12 itens).

| Livro | Texto | Deslocamento | Conferem | Lotes |
| --- | --- | --- | --- | --- |
| `livro-do-jogador` | Ótimo | 1 | 310 de 317 | 70: 33 de magias, 37 do resto |
| `manual-dos-monstros` | Bom | 0 | 348 de 351 | 80 |
| `guia-do-mestre` | Bom | 1 | 310 de 322 | 30 |
| `guia-de-xanathar` | Bom, com ruído de OCR | −1 | 176 de 191 | 25 |
| `caldeirao-de-tasha` | Bom | 0 | 155 de 162 | 30 |
| `monstros-do-multiverso` | Bom, em inglês, com ruído de OCR | 1 | 218 de 291 | 70 |
| `guia-do-volo` | Bom; alguns títulos ilegíveis | 2 | 217 de 226 | 25 inteiro; menos, sem o que foi republicado |
| `tomo-de-mordenkainen` | Bom, em inglês; títulos com letras separadas | 1 | 77 de 258 | 35 inteiro; menos, sem o que foi republicado |
| `guia-de-van-richten` | Bom, em inglês; títulos ruins | 1 | 165 de 259 | 15 |
| `maldicao-de-strahd` | Razoável, em inglês, com ruído de OCR | 1 | 62 de 258 | 12 de Inimigos e itens; o resto vai para a [campanha](campanha-strahd.md), não para um Pacote |
| `fizban-racas`, `-classes`, `-talentos`, `-magias` | Bom, mas tradução automática | 0 | sem número impresso | 9 nos quatro |
| `baralho-das-surpresas` | Bom, em inglês | 0 | sem número impresso | Só apoio ao item do Guia do Mestre |
| `costa-da-espada` | Bom, lido por OCR: o PDF é só imagem | 1 | 137 de 161 | 11 |

- Onde o número impresso falta em muitas páginas, confira a página de cada item na imagem.
- Em um PDF sem número impresso, o deslocamento é 0 e a página da Referência é a posição no arquivo, a mesma que o leitor de PDF mostra.
- O Fizban está em quatro PDFs, cada um com os seus lotes, e vira um Pacote só: `juntar fizban`. As partes estão em `reunioes`, em `ferramentas/conversao/livros.ts`. A página da Referência é a do PDF de onde o item vem: raças, de `raça.pdf`; subclasses, de `Classes traduzidas.pdf`; os talentos de dom do dragão cromático, de gema e metálico, de `Talentos Draconatos.pdf`; e o resto, inclusive os "Dom Dracônico", de `Spells e Itens magicos.pdf`.
- Na tradução automática, o texto é revisado, e por isso não é comparado com o do PDF; só os dados rolados são.
- A data de publicação decide qual versão de um item vale no app: o livro publicado por último vence.

## Código

`ferramentas/conversao/index.ts` é a única interface: `criarConversao(portas)` recebe os arquivos, os livros e os Pacotes do app, e não acessa o disco nem os PDFs. Os testes, em `testes/conversao/`, usam arquivos em memória; "outra sessão" é criar a conversão de novo com os mesmos arquivos. `principal.mjs` é a linha de comando, `disco.mjs` é o único que grava, `extrair.py` lê o PDF e `reconhecer.ps1` faz o OCR.

Um erro previsto é um `ErroDeConversao`, mostrado como mensagem. Qualquer outro é um defeito da ferramenta e aparece inteiro.
