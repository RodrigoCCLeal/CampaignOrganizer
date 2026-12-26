# Campanha Curse of Strahd

A campanha pronta para usar é gerada por um script, com o código real das regras, e nada dela entra no Git. Tudo fica em `livros/campanha-strahd/`. Vale aqui o que está em [O que nunca sai de `livros/`](conversao-dos-livros.md#o-que-nunca-sai-de-livros).

O Pacote `maldicao-de-strahd`, com os Inimigos e itens próprios do livro, é outra coisa: sai do processo de [Conversão dos livros](conversao-dos-livros.md).

## Usar no app

1. Em Biblioteca, com "Importar Pacotes…", importe os cinco Pacotes de que ela precisa. Estão em `livros/conversao/pacotes/`, e dá para escolher todos de uma vez, com Ctrl:

   | Pacote | Arquivo | O que a campanha usa dele |
   | --- | --- | --- |
   | Curse of Strahd | `maldicao-de-strahd.json` | Inimigos e itens próprios do livro |
   | Manual dos Monstros | `manual-dos-monstros.json` | A maior parte dos Inimigos |
   | Van Richten’s Guide to Ravenloft | `guia-de-van-richten.json` | O homem-corvo, na versão mais recente |
   | Livro do Jogador | `livro-do-jogador.json` | Magias e equipamentos citados nos textos |
   | Guia do Mestre | `guia-do-mestre.json` | Itens mágicos citados nos textos |

2. Em Início, com "Importar Campanha…", escolha `livros/campanha-strahd/pronta/Curse of Strahd.zip` e uma pasta vazia.
3. Cadastre os PCs em Personagens, com classe e nível: a dificuldade dos Encontros depende deles. O andamento da mesa vai em Notas e nas anotações dos Marcadores.

A ordem entre 1 e 2 não importa. Se faltar um Pacote, o app diz qual ao importar, e o que vem dele aparece como "ausente", com o nome do Pacote, até você o importar. Um Inimigo ausente fica fora da dificuldade e do Combate. Os outros Pacotes não são necessários e não atrapalham.

Não abra a pasta `pronta/Curse of Strahd` para jogar: `gerar.mjs` a apaga.

## Comandos

Na raiz do repositório, sem internet:

| Comando | O que faz |
| --- | --- |
| `python livros/campanha-strahd/retratos.py` | Recorta os retratos do PDF em `retratos/`. Só precisa rodar de novo se a lista dele mudar |
| `python livros/campanha-strahd/mapas.py` | Recorta as imagens dos Mapas do PDF em `mapas/`. Só precisa rodar de novo se um recorte mudar |
| `python livros/campanha-strahd/mapas.py ajustar <mapa>…` | Põe cada ponto no centro do rótulo impresso mais próximo e mostra os duvidosos. Serve para rótulos em disco claro com aro vermelho |
| `python livros/campanha-strahd/mapas.py desenhar <pasta> [mapa…]` | Desenha os Marcadores sobre as imagens, para conferir a olho. A pasta fica fora do repositório |
| `node livros/campanha-strahd/gerar.mjs` | Gera `pronta/Curse of Strahd/`, a pasta que o app abre, e `pronta/Curse of Strahd.zip`, que ele importa |
| `node livros/campanha-strahd/conferir.mjs` | Importa o `.zip` em um disco em memória, reabre e confere tudo: Personagens, Fichas, Mapas, Marcadores, Notas, Encontros, imagens, links, a lista de áreas esperadas e as ligações entre Mapas, nos dois sentidos. Também confere que os Pacotes declarados no `.zip` bastam e que nenhum sobra |
| `node livros/campanha-strahd/comparar.mjs 33-48 95-125 [marcador…]` | Compara tamanho, números e nomes próprios de cada área, e de cada página impressa, com o texto em inglês. Só aponta suspeitas; com o id de um Marcador, mostra os dois textos |

`gerar.mjs` apaga e refaz `pronta/`. O resultado é sempre igual, byte a byte, para o mesmo conteúdo. Os dois scripts em Node leem o SRD e todos os `livros/conversao/*/pacote.json`: refaça o Pacote antes, se ele mudou.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `npcs/*.mjs` | Os NPCs, por capítulo: de que Inimigo vem a Ficha, o que muda nela, as páginas e as anotações |
| `retratos.py` | De que página e de que área dela sai cada retrato |
| `partes/*.mjs` | Mapas, Notas, Encontros e Marcadores, por capítulo |
| `mapas.json` | De cada Mapa, a página impressa, o recorte e os pontos dos Marcadores, em pixels da página a 150 dpi |
| `mapas.py`, `mapas/` | O recorte das imagens dos Mapas e a conferência das posições |
| `esperados.mjs` | As áreas do livro que precisam de Marcador, escritas a partir dos rótulos e títulos do livro, antes das partes. Traz também `ligacoes`: os pares de Marcadores que levam de um Mapa ao outro e voltam |
| `castelo.mjs` | O que as partes do capítulo 4 têm em comum: os ids dos Mapas do castelo e os construtores das áreas que atravessam andares |
| `auxiliares.mjs` | `npc`, os construtores das partes, `texto` (a marcação das anotações), `prepararFicha` e o rodapé com as referências |
| `entrada.ts`, `zip.mjs` | O carregamento do código do app e a leitura e escrita do `.zip` |

Na marcação, cada linha é um bloco: `# ` faz um título, `- ` um item de lista, `**…**` negrito e `[[id]]` um link. O app mostra o nome do item no lugar do link, sem flexão: escreva "seis lobos (`[[inimigo:wolf]]`)", e não "seis `[[inimigo:wolf]]`".

Nas partes, uma linha que começa por `> ` é o que o livro manda ler aos jogadores. Ela sai sob o título "Leia aos jogadores", e o que vem depois ganha "Para o Mestre", se não tiver título próprio.

## Mapas, Notas, Encontros e Marcadores

Cada arquivo de `partes/` exporta listas, que só descrevem o conteúdo. `gerar.mjs` junta todas e cria tudo em uma ordem fixa: a ordem dos arquivos não importa, e um texto pode citar o que está em outra parte.

```js
import { area, completar, encontro, mapa, nota, passagem, saida } from "../auxiliares.mjs";
export default {
  mapas: [mapa("mapa-exemplo", "Exemplo, térreo")],
  notas: [nota("nota-exemplo", "Exemplo", { etiquetas: ["Capítulo 5"], p: "96 e 97" }, `Texto.`)],
  encontros: [encontro("encontro-x1-ratos", "X1. Ratos", { inimigos: { rat: 5 }, npcs: ["npc-inimigo"], aliados: ["npc-amigo"], p: "96" }, `**Quantidade:** 2d4.`)],
  marcadores: [
    area("marcador-x1", "X1. Porão", { mapa: "mapa-exemplo", tipo: "perigo", icone: "espadas", p: "96" }, `
> Um porão escuro.
Há cinco ratos: [[encontro-x1-ratos]].`),
    saida("saida-exemplo", "Saída: região", { mapa: "mapa-exemplo", abre: "mapa-barovia" }, `**Escala:** cada quadrado tem 1,5 metro.`),
  ],
  completar: [completar("marcador-x", { abre: "mapa-exemplo" }, `Texto a mais, se houver.`)],
};
```

- **Onde vai o texto.** O texto inteiro de uma área fica nas anotações do Marcador dela, para o Mestre ter tudo na barra lateral. O que não é de uma área só (regras, eventos, facções, famílias) é uma Nota. As táticas e as quantidades em dados ficam no Encontro.
- **Links.** O Marcador liga sozinho o que o texto cita, nesta ordem: o Mapa de `abre`, outros Mapas, Encontros, NPCs, Notas e Inimigos. Itens e magias ficam só no texto.
- **Tipos, cores e ícones.** Azul: a função do Marcador é levar a outro Mapa (porta, casa, torre ou bandeira). Vermelho: perigo (espadas se há Encontro, alerta para armadilha ou risco). Verde: NPC. Amarelo: tesouro. Roxo: missão. Branco: o resto. Quando mais de um serve, vale o que o Mestre mais precisa ver no Mapa.
- **Mapas.** Um por andar. As escadas ligam os andares (`passagem`), e a saída volta ao Mapa de fora e diz a escala em metros (`saida`).
- **Área com mais de um rótulo.** Dê a lista de nomes em `pontos` e uma lista de pontos em `mapas.json`, na mesma ordem. Sai um Marcador em cada um, com o mesmo texto e os ids `marcador-x`, `marcador-x-2`…
- **Área que atravessa andares** (escada, poço, torre). O livro repete o rótulo em cada Mapa. O texto inteiro fica no Marcador de um deles (`marcador-k18`); os outros (`marcador-k18-corte`) dizem aonde se chega e levam ao Mapa seguinte. Cada ligação entra em `ligacoes`, em `esperados.mjs`.
- **Encontros.** Um por luta que o livro prevê. Quantidade variável entra pela média, com os dados nas anotações.
- **Cartas.** O que depende da leitura das cartas fica sob o título "Cartas", na área. A leitura em si é `nota-leitura-das-cartas`. `cap-01b` tem uma tabela só, com as 54 cartas: dela saem as Notas dos resultados, os Marcadores nos Mapas com as imagens das cartas (uma Nota só tem uma imagem, e no Mapa cada carta leva ao seu resultado) e o trecho "Cartas que indicam este lugar" de cada área. Para corrigir um resultado, mude a tabela.
- **Casa da Morte.** O livro numera as áreas dela só com números; aqui os ids levam `casa-`, como `marcador-casa-15a`.

Para um local que já tem Marcador, mas ainda não tem Mapa (`conferir.mjs` os lista como "ainda sem Mapa"), use `completar`: ele muda o Marcador, ou acrescenta texto a uma Nota ou a um Encontro, sem trocar o id, e os links que já existem continuam valendo. O texto entra no fim: se o alvo termina sob outro título, como "Cartas", comece por `# Veja também`.

Para acrescentar um trecho: escreva as áreas dele em `esperados.mjs`; ponha o recorte e os pontos em `mapas.json`; rode `mapas.py`, `ajustar` e `desenhar`, e olhe as imagens; escreva a parte; gere; e rode `conferir.mjs` e `comparar.mjs`. `gerar.mjs` para se faltar um ponto, sobrar outro ou houver id repetido.

## Identificadores

São escritos à mão e nunca mudam: `npc-<nome>` nos NPCs, `retrato-<nome>` nas imagens deles e `curse-of-strahd` na Campanha; `mapa-<local>-<andar>`, `nota-<assunto>`, `encontro-<área>-<quem>`, `marcador-<área do livro>`, `passagem-<de onde>-para-<para onde>` e `saida-<local>`. A imagem de um Mapa é `imagem-<id do Mapa>`. Os links dependem deles. Para corrigir um nome, mude só o texto do nome.

## Levar uma versão nova para o app

Importar de novo com "substituir" troca a Campanha inteira: perde o que o Mestre mudou nela, como PV, anotações e PCs. Para não perder, importe como cópia ou em outra pasta. Os scripts nunca tocam na pasta de dados do app nem em Campanhas do Mestre.
