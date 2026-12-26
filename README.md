# Campaign Organizer

Organizador de campanhas de RPG para o Mestre, com o D&D 5e (2014). Roda no Windows, sem internet, sem conta e sem servidor: tudo fica no seu computador.

Este guia mostra como instalar o app e como pôr nele os livros e as campanhas.

## 1. Instalar

Você precisa do instalador, `Campaign Organizer_<versão>_x64-setup.exe`. Se ainda não o tem, veja [Gerar o instalador](#gerar-o-instalador).

1. Abra o instalador. Se aparecer "O Windows protegeu o computador", clique em **Mais informações** e em **Executar assim mesmo**: o arquivo não tem assinatura digital.
2. Siga as telas até o fim. Não precisa de administrador nem de internet.
3. Abra o **Campaign Organizer** pelo menu Iniciar ou pelo atalho na área de trabalho.

**Para atualizar**, abra o instalador novo por cima do antigo. Se ele perguntar se deve desinstalar antes, qualquer opção serve. Se a versão for a mesma, escolha reinstalar. Suas campanhas, a Biblioteca e as preferências ficam.

**Para desinstalar**, use "Aplicativos e recursos" do Windows. As campanhas e a Biblioteca não são apagadas.

## 2. Importar os livros

Cada livro é um **Pacote**, um arquivo `.json` com raças, classes, magias, itens e monstros. O app já vem com uma pequena parte do SRD 5.1; o resto entra pelos Pacotes.

Todos ficam em `livros\conversao\pacotes`, na pasta do projeto:

| Arquivo | Livro |
| --- | --- |
| `livro-do-jogador.json` | Livro do Jogador |
| `guia-do-mestre.json` | Guia do Mestre |
| `manual-dos-monstros.json` | Manual dos Monstros |
| `guia-de-xanathar.json` | Guia de Xanathar para Todas as Coisas |
| `caldeirao-de-tasha.json` | Caldeirão de Tasha para Tudo |
| `monstros-do-multiverso.json` | Monsters of the Multiverse |
| `guia-do-volo.json` | Guia do Volo para Monstros |
| `tomo-de-mordenkainen.json` | Mordenkainen’s Tome of Foes |
| `guia-de-van-richten.json` | Van Richten’s Guide to Ravenloft |
| `costa-da-espada.json` | Guia de Aventureiros da Costa da Espada |
| `fizban.json` | Fizban’s Treasury of Dragons |
| `maldicao-de-strahd.json` | Curse of Strahd (monstros e itens) |

> A pasta `livros` não vai para o GitHub, porque é conteúdo de uso pessoal. Para usar outro computador, copie a pasta `pacotes` por um pendrive.

1. No menu do app, abra **Biblioteca**. Não precisa ter uma campanha aberta.
2. Clique em **Importar Pacotes…**.
3. Abra a pasta `pacotes`. Para trazer todos, clique em um arquivo e aperte **Ctrl+A**. Para trazer alguns, clique em cada um segurando **Ctrl**.
4. Clique em **Abrir**. O app mostra o que entrou. Se um arquivo tiver problema, ele diz qual, e os outros entram.

Os Pacotes valem para todas as campanhas, e só precisam ser importados uma vez. Depois de importados, o app não usa mais os arquivos. Para atualizar um livro, importe o arquivo novo: ele entra no lugar do antigo.

Quando o mesmo item está em mais de um livro, vale o do livro mais recente.

## 3. Criar ou importar uma campanha

Cada campanha é uma **pasta** no seu computador, e o app grava nela tudo o que você muda. Use uma pasta vazia para cada campanha, fora da pasta do projeto. Por exemplo:

```
D:\Campanhas\
   Curse of Strahd\
   Minha campanha\
```

### Criar uma nova

Na tela inicial, em **Nova Campanha**, escreva o nome, diga se os personagens evoluem por XP ou por marco e escolha a pasta.

### Importar a Curse of Strahd pronta

1. Importe antes, na Biblioteca, estes cinco Pacotes: `maldicao-de-strahd`, `manual-dos-monstros`, `guia-de-van-richten`, `livro-do-jogador` e `guia-do-mestre`.
2. Na tela inicial, clique em **Importar Campanha…**.
3. Escolha o arquivo `livros\campanha-strahd\pronta\Curse of Strahd.zip`, na pasta do projeto.
4. Escolha uma pasta vazia, como `D:\Campanhas\Curse of Strahd`.
5. Em **Personagens**, cadastre os PCs, com classe e nível. A dificuldade dos Encontros depende deles.

Se algo aparecer como "ausente", falta importar um Pacote: o app diz qual.

Se importar a mesma campanha de novo, escolha **criar uma cópia**. "Substituir" apaga o que você mudou nela.

## 4. Levar uma campanha para outro computador

1. Com a campanha aberta, em **Início**, clique em **Exportar Campanha…**. O app gera um arquivo `.zip`. Confira a pasta e o nome antes de salvar, para não gravar por cima de outro arquivo.
2. No outro computador, instale o app, importe os mesmos Pacotes e use **Importar Campanha…**.

## Gerar o instalador

Só é preciso para quem tem o código e quer uma versão nova. Precisa de internet, do Node 24, do Rust (MSVC) e das Build Tools do Visual Studio 2022 com C++.

Na pasta do projeto:

```powershell
npm ci
```

```powershell
npm run build:instalador
```

O arquivo sai em `src-tauri\target\release\bundle\nsis`.

## Mais informações

- [Desenvolvimento](docs/desenvolvimento.md): como o app é feito, comandos e testes.
- [Conversão dos livros](docs/conversao-dos-livros.md): como um PDF vira Pacote.
- [Campanha Curse of Strahd](docs/campanha-strahd.md): como a campanha pronta é gerada.
