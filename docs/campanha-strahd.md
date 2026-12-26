# Campanha Curse of Strahd

A campanha pronta para usar é gerada por um script, com o código real das regras, e nada dela entra no Git. Tudo fica em `livros/campanha-strahd/`. Vale aqui o que está em [O que nunca sai de `livros/`](conversao-dos-livros.md#o-que-nunca-sai-de-livros).

O Pacote `maldicao-de-strahd`, com os Inimigos e itens próprios do livro, é outra coisa: sai do processo de [Conversão dos livros](conversao-dos-livros.md).

## Comandos

Na raiz do repositório, sem internet:

| Comando | O que faz |
| --- | --- |
| `python livros/campanha-strahd/retratos.py` | Recorta os retratos do PDF em `retratos/`. Só precisa rodar de novo se a lista dele mudar |
| `node livros/campanha-strahd/gerar.mjs` | Gera `pronta/Curse of Strahd/`, a pasta que o app abre, e `pronta/Curse of Strahd.zip`, que ele importa |
| `node livros/campanha-strahd/conferir.mjs` | Importa o `.zip` em um disco em memória, reabre e confere Personagens, Fichas, imagens e links |

`gerar.mjs` apaga e refaz `pronta/`. O resultado é sempre igual, byte a byte, para o mesmo conteúdo. Os dois scripts em Node leem o SRD e todos os `livros/conversao/*/pacote.json`: refaça o Pacote antes, se ele mudou.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `npcs/*.mjs` | Os NPCs, por capítulo: de que Inimigo vem a Ficha, o que muda nela, as páginas e as anotações |
| `retratos.py` | De que página e de que área dela sai cada retrato |
| `partes/*.mjs` | Mapas, Notas e Encontros. Ainda não existe: é por onde as próximas issues continuam |
| `auxiliares.mjs` | `npc`, `texto` (a marcação das anotações), `prepararFicha` e o rodapé com as referências |
| `entrada.ts`, `zip.mjs` | O carregamento do código do app e a leitura e escrita do `.zip` |

Na marcação, cada linha é um bloco: `# ` faz um título, `- ` um item de lista, `**…**` negrito e `[[id]]` um link. O app mostra o nome do item no lugar do link, sem flexão: escreva "seis lobos (`[[inimigo:wolf]]`)", e não "seis `[[inimigo:wolf]]`".

## Acrescentar Mapas, Notas e Encontros

Crie um arquivo em `partes/`; eles rodam na ordem do nome, depois dos NPCs. Cada um exporta uma função:

```js
export default async ({ regras, comId, imagem, certo, texto }) => {
  await comId("nota-exemplo", () => regras.acoes.criarNota({ titulo: "Exemplo", texto: texto("Veja [[npc-exemplo]].") }));
};
```

- `comId(id, ação)` faz a ação e dá esse identificador ao que ela criar. Se ela criar mais de uma coisa, passe uma lista na ordem em que o app as cria: `["imagem-do-mapa", "mapa-exemplo"]` para um Mapa. Falha se a conta não bater.
- `imagem(arquivo, tamanho)` põe um arquivo ao alcance do app e devolve a origem dele. O tamanho, `{ largura, altura }`, só é preciso nos Mapas.
- `certo(resultado, onde)` interrompe a geração se a ação for recusada.
- Um link para algo que ainda não foi criado é aceito, mas `conferir.mjs` aponta os que continuarem ausentes no fim.
- `conferir.mjs` só olha os Personagens. Acrescente a ele a conferência do que a sua parte criar.

Confira os nomes e parâmetros das ações em `src/regras/index.ts`.

## Identificadores

São escritos à mão e nunca mudam: `npc-<nome>` nos NPCs, `retrato-<nome>` nas imagens e `curse-of-strahd` na Campanha. Os links dependem deles. Para corrigir um nome, mude só o texto do nome.

## Levar uma versão nova para o app

Importar de novo com "substituir" troca a Campanha inteira: perde o que o Mestre mudou nela, como PV, anotações e PCs. Para não perder, importe como cópia ou em outra pasta. Os scripts nunca tocam na pasta de dados do app nem em Campanhas do Mestre.
