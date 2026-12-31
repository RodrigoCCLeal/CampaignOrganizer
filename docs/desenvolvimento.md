# Desenvolvimento

## Preparação

No Windows: Node 24, Rust (MSVC), Build Tools do Visual Studio 2022 com C++ e WebView2. Depois de clonar o repositório, rode `npm ci`. Só a instalação de dependências, a primeira compilação e a geração do instalador usam a internet.

## Comandos

Todos na raiz do repositório.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o app em desenvolvimento, com recarga automática |
| `npm test` | Roda os testes do módulo de regras e da conversão dos livros |
| `npm run check` | Verifica o isolamento do módulo de regras e os tipos de regras, ferramentas, testes e interface |
| `npm run livros` | Converte os livros do Mestre em Pacotes: veja [Conversão dos livros](conversao-dos-livros.md) |
| `npm run build` | Gera `src-tauri/target/release/campaign-organizer.exe`, sem instalador |
| `npm run build:instalador` | Gera o executável e o instalador para Windows (ver "Instalador") |

`npm run dev` usa um servidor do Vite em `127.0.0.1:1420`, só durante o desenvolvimento. No executável, a interface vai embutida e não há servidor. Não abra o `.exe` de `target/debug` sozinho: ele depende desse servidor.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/regras/` | Módulo de regras, em TypeScript puro. `index.ts` é a única interface pública |
| `src/interface/` | Interface em Svelte. Usa as regras só por `src/regras/index.ts` |
| `src-tauri/` | Camada nativa, em Rust |
| `pacotes/` | Pacotes que acompanham o app, embutidos no executável |
| `testes/regras/` | Testes, que usam só a interface pública do módulo de regras |
| `testes/conversao/` | Testes da conversão dos livros, só pela interface pública dela |
| `ferramentas/conversao/` | A [conversão dos livros](conversao-dos-livros.md) em Pacotes, fora do app |
| `scripts/` | Verificações usadas por `npm run check` |

`criarModuloDeRegras(portas)` recebe o que vem de fora (`src/regras/portas.ts`: armazenamento, relógio, gerador de ids, acaso (os dados) e o texto dos Pacotes que acompanham o app) e devolve:

- `acoes`: o que o Mestre faz. Uma falha prevista volta no `Resultado`, com código e mensagem pronta para a tela; nunca é lançada.
- `consultas`: o que a tela mostra, sempre a partir da memória e com valores imutáveis.
- `observar`: avisa quando alguma consulta pode ter mudado.

`index.ts` exporta também `EdicaoDeTexto`, a edição em andamento de um texto formatado (veja [Texto formatado e links](#texto-formatado-e-links)), e `Enquadramento`, o zoom e a posição de um Mapa na tela (veja [Mapas](#mapas)).

Nos componentes, use `obterRegras()` (`src/interface/regras.ts`): `ler((c) => c.campanhaAberta())` dentro de `$derived` se refaz sozinho.

### O comum e o Sistema

Cada Sistema é escrito no código ([ADR 0002](adr/0002-cada-sistema-e-escrito-no-codigo.md)), e o que é comum não conhece nenhum deles.

| Lugar, em `src/regras/` | O que é |
| --- | --- |
| `definicao-de-sistema.ts` | `DefinicaoDeSistema`: tudo o que um Sistema fornece ao comum, em um só lugar |
| `sistemas/<sistema>/` | O que é de um Sistema. `definicao.ts` cumpre a `DefinicaoDeSistema` |
| `sistemas.ts` | A lista dos Sistemas, o único módulo comum que importa cada `definicao.ts`. `acharDefinicao(id)` dá a de um |
| `dnd5e.ts` | A forma antiga: termos e contas do D&D 5e, importados direto por muitos módulos. Sai aos poucos |

O comum chega às regras pelo Sistema da Campanha, com `acharDefinicao(campanha.sistema.id)`. A Biblioteca ainda usa o primeiro Sistema da lista, até a issue 12. Nunca compara o `id` com o de um Sistema nem importa algo de `sistemas/<sistema>/`. A `DefinicaoDeSistema` não sai do módulo de regras: a tela recebe só `Sistema` (`id` e `nome`) e consulta o resto. O primeiro uso são as formas de evolução: o Sistema diz quais oferece, `ofereceEvolucao`, em `campanha.ts`, as confere ao criar, alterar e abrir, e as telas as mostram por `consultas.evolucoesDoSistema(id)`.

- É comum: Campanha, Mapas, Marcadores, Notas, links, busca, Lixeira, cópias de segurança, exportação, gravação, Inventário, Transferência e a condução do Combate (turnos, participantes e desfazer).
- É do Sistema, e hoje ainda está misturado ao comum, até a issue que o move (em `.scratch/sistemas-e-inventario/issues/`):
  - 12: Biblioteca, Pacotes e Conteúdo próprio de cada Sistema, com tipos de item, validação, cadastro e Efeitos.
  - 13: Ficha completa, criação e evolução.
  - 14: Ficha simples, PV, condições e descansos.
  - 15: moedas, carga e preços sugeridos.
  - 16: ordem dos turnos, dano, morte, dificuldade, recompensas e rolagens.
  - 17: telas de Ficha, criação, cadastro e Combate, e os termos que aparecem nelas.

Para mover uma parte:

1. Ache o ponto em que o comum precisa de algo do D&D 5e e acrescente à `DefinicaoDeSistema` só o que ele vai usar já, com termos que sirvam aos cinco Sistemas. O Call of Cthulhu, sem classe nem nível, é o melhor teste.
2. Preencha-o em `sistemas/dnd5e/definicao.ts` e troque, no comum, a importação direta pela definição.
3. Leve para `sistemas/dnd5e/` o que ficou só do D&D 5e. O que um módulo comum ainda importa fica onde está até ele deixar de fazê-lo.
4. Os testes do D&D 5e continuam passando sem mudar o que esperam, e nenhum arquivo gravado muda de formato.

Regras parecidas podem se repetir entre Sistemas; é preferível a uma regra comum cheia de exceções. Um Sistema não importa outro. A verificação automática disso é a issue 18, quando não houver mais exceções.

### Telas

`Estrutura.svelte` monta o menu, a área central e a barra lateral, e escolhe a tela pelo lugar atual. Ela recomeça sempre que `consultas.abertura()` muda: a cada Campanha aberta, restaurada de uma cópia ou fechada. Em qualquer tela ou resumo:

- `obterNavegacao()`: `abrir("mapas", id)` abre um item, `abrir("mapas")` abre a tela e `voltar()` volta à anterior.
- `navegacao.lembrar("filtro", { nome: "" })`, chamado ao criar o componente, devolve um estado reativo próprio daquele lugar (tela e item), que continua lá quando o Mestre volta. A rolagem já é lembrada.
- `ListaDeItens` mostra 100 itens por vez, com um botão para os próximos. Quem filtra a lista passa `filtro`, para ela recomeçar quando ele mudar; `acao` põe algo ao lado de cada item, como um botão que não o abre.
- `obterBarra().mostrar(Componente, { id })` abre um conteúdo na barra lateral, que continua aberta ao trocar de tela. Passe ids, não dados, e consulte o item dentro do componente. O que ele mostra pode ser de outro lugar que não a tela atual: deixe isso claro, como faz `DetalhesDoMarcador`.
- `consultarItem(barra, link)` (`src/interface/abrir-resumo.ts`) mostra o resumo de um item por cima do que está na barra. `link` é o elemento clicado, com o id do item em `data-link`: ao voltar, a rolagem e o foco retornam a ele. `barra.base` é de onde partiu tudo; `mostrar` recomeça.

As cores são variáveis em `estilos.css`, uma lista por tema. A exceção é o que fica sobre a imagem de um Mapa, igual nos dois temas. Sem Campanha aberta, só Início e Biblioteca ficam disponíveis no menu.

`npm run check` falha se `src/regras/` importar algo de fora da própria pasta ou usar o DOM ou o Node.

## Dados em disco

| Onde | Arquivo | Conteúdo |
| --- | --- | --- |
| Pasta da Campanha | `campanha.json` | Dados da Campanha |
| Pasta da Campanha | `notas.json` | Todas as Notas, também as da Lixeira; só existe depois da primeira |
| Pasta da Campanha | `personagens.json` | Todos os Personagens, também os da Lixeira; só existe depois do primeiro |
| Pasta da Campanha | `mapas.json` | Todos os Mapas, também os da Lixeira, cada um com os seus Marcadores; só existe depois do primeiro |
| Pasta da Campanha | `encontros.json` | Todos os Encontros, também os da Lixeira; só existe depois do primeiro |
| Pasta da Campanha | `combate.json` | O Combate em andamento, com `combate: null` se nenhum; só existe depois do primeiro |
| Pasta da Campanha | `inventario-do-grupo.json` | O Inventário do grupo; só existe depois da primeira mudança nele |
| Pasta da Campanha | `imagens/<id>.<extensão>` | Cópias das imagens escolhidas pelo Mestre |
| Pasta da Campanha | `pedacos/<id da imagem>/` | Imagens dos Mapas divididas para a tela; derivadas, podem ser apagadas |
| Pasta da Campanha | `copias/<número>.json` | Cópias de segurança; o número maior é o da última |
| Pasta da Campanha | `copias/restauracao.json` | Só existe enquanto uma restauração não termina |
| Pasta da Campanha | `copias/anterior-<número>/` | Arquivos que não abriam quando o Mestre restaurou uma cópia; o app nunca os apaga |
| `%APPDATA%\local.campaign-organizer\dados` | `recentes.json` | Campanhas abertas neste computador |
| `%APPDATA%\local.campaign-organizer\dados` | `itens-recentes.json` | Os últimos itens abertos ou alterados em cada Campanha, para a tela Início |
| `%APPDATA%\local.campaign-organizer\dados` | `preferencias.json` | Tema escolhido |
| `%APPDATA%\local.campaign-organizer\dados` | `conteudo-proprio-<sistema>.json` | O Conteúdo próprio de um Sistema, de todas as Campanhas |
| `%APPDATA%\local.campaign-organizer\dados` | `pacote-<id do Pacote>.json` | Cada Pacote importado, com o texto original |
| `%APPDATA%\local.campaign-organizer` | `pastas-autorizadas.json` | Pastas que o Mestre escolheu; só a camada nativa lê e grava |

- Todo JSON tem `versaoDoFormato`. Um campo que a versão atual não conhece se perde na próxima gravação; por isso, ao acrescentar campos a um arquivo, aumente a versão dele e trate a anterior.
- Um arquivo por tipo de item da Campanha: um `Formato` (como `src/regras/nota.ts`) diz como ele é guardado, e `Colecao` (`src/regras/colecao.ts`) cuida da lista, da Lixeira, da gravação e da imagem. Um tipo novo entra também em `src/regras/arquivos-da-campanha.ts`, que serve a criar, abrir, copiar e restaurar, e na troca de Campanha, em `src/regras/campanha-aberta.ts`.
- Ao subir a versão de um `Formato`, `migrar` passa cada item, também os da Lixeira, da versão em que o arquivo foi gravado para a atual: confira o número da versão, porque nem toda versão mudou os itens. O arquivo só é regravado na próxima mudança.
- Arquivos da pasta de dados usam `ArquivoDeDados` (`src/regras/arquivo-de-dados.ts`): um arquivo danificado vira `<nome>-danificado.json` antes de ser substituído, e um que não pôde ser lido nunca é substituído. Com `insubstituivel`, para o que o Mestre não teria como refazer, cada arquivo danificado é guardado com um nome novo e, se nem isso der, nada é gravado (`impedimento`).
- Toda mudança passa pelo `Gravador` (`src/regras/gravador.ts`): um arquivo por vez, só o conteúdo mais recente de cada um, e o que falha fica pendente para nova tentativa. Se dois arquivos mudam juntos, `ordenar` diz qual vai antes; idas e vindas entre os mesmos dois, ainda por gravar, guardam também o conteúdo anterior de um deles, porque nenhuma ordem serviria só com o último. As exceções gravam direto: restaurar uma cópia de segurança ou substituir a Campanha por uma importada, com o `Gravador` segurado naquela pasta, importar um Pacote, que só vale depois de estar em disco, e criar ou importar uma Campanha em uma pasta nova.
- `gravar_texto` escreve em `<arquivo>.<processo>.tmp`, na mesma pasta, e depois substitui o original. Uma sobra de `.tmp` após queda de energia pode ser ignorada.
- Ao abrir a Campanha, um arquivo dela danificado ou de versão mais nova impede a abertura e fica como estava. Criar uma Campanha é recusado se a pasta já tiver algum deles ou algo em `copias`.
- A tela só alcança a pasta de dados e as pastas escolhidas no diálogo do sistema. Ela não tem permissão para os plugins de diálogo ou de arquivos, só para os comandos de `src-tauri/src/main.rs`.
- A janela nasce escondida e a interface a mostra com o tema já aplicado; se ela não o fizer em 5 segundos, a camada nativa mostra.
- Fechar a janela espera as gravações; se algo falhar, o app pergunta antes de sair.

## Texto formatado e links

- Um `TextoFormatado` (`src/regras/texto-formatado.ts`) é uma lista de blocos (parágrafo, título ou linha de lista), cada um com trechos de texto ou links. Não há marcação dentro do texto: nenhum caractere precisa de escape.
- Um link guarda só o identificador do item, da Campanha ou da Biblioteca. O que ele mostra vem de `consultas.nomeDoLink(id)`, que é "item excluído" se o item está na Lixeira ou foi apagado de vez; `consultas.item(id)` diz qual abrir, e `consultas.avisoDoLink(id)`, por que não abre. Sem o item, o link continua no texto e volta a funcionar se o item voltar.
- `consultas.citacoes(id)` é derivada dos links e não inclui o próprio item. Cada Marcador com um link é uma citação, uma só mesmo que o link esteja nas anotações e na lista dele: o item é o Mapa, e `marcador` diz qual. Um Marcador não é um item, por isso não aparece nas sugestões do `@`.
- O link para um item da Biblioteca é `<tipo>:<chave>`, nunca o Pacote: leva à versão que estiver valendo. Cada arquivo de itens tem a lista `citados`, com `id`, `nome` e `pacote` (`id` e `nome`; ausente em Conteúdo próprio) de cada item da Biblioteca que os seus links citam, também na Lixeira. É dela que sai o que mostrar de um item ausente, como "Goblin (ausente: Pacote “Livro dos Monstros”)", e serve à lista de Pacotes necessários de uma Campanha. Sem registro, aparece a chave.
- `ItensCitados` (`src/regras/itens-citados.ts`) mantém `citados`: `Colecao`, `Combates` e `InventarioDoGrupo` a refazem a cada gravação e, se algo mudou, ao abrir a Campanha e quando a Biblioteca muda. O que se sabe de um item ausente é preservado. Quem gerar uma Campanha fora do app precisa preenchê-la, com `[]` se não houver links para a Biblioteca.
- `sugestoesDeLink` traz até 8 itens: primeiro os da Campanha, mas com 3 lugares garantidos à Biblioteca se a busca achar itens nela. Sem nada digitado, a Biblioteca só preenche o que sobrar. A busca nela aceita o nome em inglês e compara nomes já simplificados: os números com 3 mil itens estão nos comentários da issue 19.
- Para um tipo novo de item entrar nas sugestões e nas citações: acrescente-o a `TipoDeItem`, dê `tipo`, `linksDe` (os links, separados pelo lugar em que estão) e `resumir` ao `Formato` dele, acrescente a coleção a `fontes`, em `src/regras/index.ts`, que serve também à Lixeira, e preencha `src/interface/tipos-de-item.ts`. Com isso, ele também pode ser ligado a um Marcador, sem mudar nada nele.
- `resumir` é o único lugar que diz o que a barra mostra de um tipo: `dados` (rótulo e valor, como "CA" e "15"), `imagem`, `texto` e, se houver, `descricao`, `secoes`, `tituloDoTexto` e `rodape`. `ResumoDoItem.svelte` só apresenta e serve a todos. O da Biblioteca vem de `Biblioteca.resumo`: um tipo dela mostra os `dados` e as `secoes` da própria tela ou, se forem demais para a barra, o que disser em `destacar` (`tipos-da-biblioteca.ts`).
- `EditorDeTexto` é o único editor: recebe `rotulo`, `texto`, `aoMudar` e, se um link não deve abrir a tela do item, `aoAbrirLink`; e se ajusta à largura de onde estiver; `--altura-minima-do-texto` reduz a altura, e `semLinks` serve aos textos da Biblioteca, que não podem citar itens de uma Campanha. Guarde o texto recebido como está; um objeto diferente conta como mudança de fora e recomeça a edição. `TextoParaLer` mostra o mesmo texto sem edição. `CitadoEm` mostra as citações de qualquer item.
- O editor não deixa o navegador alterar o texto: cada tecla vira uma chamada a `EdicaoDeTexto`, que também cuida do desfazer e do `@`, e `TextoNoDom` redesenha os blocos que mudaram. Só a composição de caracteres (acentos no Ubuntu, por exemplo) passa pelo navegador, e é refeita ao terminar.
- Colar de fora aproveita só o texto puro. Entre textos da mesma Campanha, a cópia leva formatação e links.

## Biblioteca e Pacotes

- A Biblioteca é do Sistema, não da Campanha: funciona sem nenhuma aberta. `acoes.iniciar` lê os Pacotes de `pacotesDoAplicativo` e os importados. Um Pacote com qualquer problema é recusado inteiro, com o lugar do problema na mensagem, e não impede os outros.
- Um Pacote é um JSON com `versaoDoFormato`, `id`, `nome`, `versao`, `sistema`, `livro`, `publicadoEm`, `atribuicao` (opcional) e `itens`. Cada item tem `chave`, `tipo`, `nome`, `nomeOriginal`, `referencia` (a página), `texto` e `dados`, que é o que muda de um tipo para outro. O formato está em `src/regras/pacote.ts` e no arquivo de cada tipo: `inimigo.ts`, `magia.ts`, `raca.ts` (com a sub-raça), `classe.ts` (com a subclasse), `caracteristica-opcional.ts`, `antecedente.ts`, `talento.ts`, `equipamento.ts` e `item-magico.ts`. Um campo desconhecido é erro.
- `src/regras/pacotes.ts` cuida dos Pacotes: `acoes.importarPacotes(origens)` traz os arquivos escolhidos, e um recusado não impede os outros. Para cada um, confere o arquivo, guarda o texto dele em `pacote-<id>.json` e só então muda a Biblioteca. Reimportar é trocar o Pacote de mesmo `id`, de qualquer `versao`. Ao abrir, um guardado que não serve é avisado, fica como está e não impede os outros.
- O mesmo item em mais de um Pacote: vale o de `publicadoEm` mais recente e, com a mesma data, o de `id` menor em ordem alfabética. Os do aplicativo (SRD) vêm sempre por último, seja qual for a data deles. A escolha é refeita a partir de todos os Pacotes a cada importação; por isso, um item preterido volta a valer se o mais recente deixar de trazê-lo.
- Um Pacote com o `id` do que vem no aplicativo, ou com `nome` ou `livro` começado pelo livro dele, é recusado. Também o são os de mais de 60 níveis aninhados. Nenhum item pode ter `chave` começada com `proprio-`, que é do Conteúdo próprio. A camada nativa só lê arquivos escolhidos no diálogo do sistema, de até 32 MB.
- A `chave` é o nome em inglês (`fire-bolt`) e identifica o mesmo item em Pacotes diferentes. O identificador é `<tipo>:<chave>`, como `magia:fire-bolt`: não depende do Pacote e não se confunde com o de um item da Campanha.
- `dados` guarda escolhas, não contas: o grau de cada perícia, e não o bônus dela. `bonus` só entra quando o livro traz um valor diferente do calculado. Distâncias ficam em metros.
- Em uma característica, o texto diz tudo. `ataque`, `salvaguarda` e `danos` repetem o que as rolagens vão usar e precisam concordar com ele.
- Um tipo novo entra em `DadosPorTipo` e em `tipos` (`src/regras/tipos-da-biblioteca.ts`), com a regra que confere os dados (`src/regras/esquema.ts`), os campos do formulário e o que mostrar deles. Um campo que cita outro item entra também em `camposQueCitam`, ou a exportação deixa de levar o citado. Os filtros próprios do tipo também ficam em `tipos`. As telas da Biblioteca servem a todos os tipos sem mudança.
- Um item cita outro pela chave, como a arma em uma proficiência, e a tela mostra o nome dele. Se ele não estiver na Biblioteca, aparece a chave: não é erro, porque pode vir de outro Pacote.
- Um Pacote nunca muda um item de outro ([ADR 0001](adr/0001-um-pacote-nunca-muda-um-item-de-outro.md)). O que um livro acrescenta à classe de outro é um item do tipo `caracteristica-opcional`, que diz de quais `classes` e `subclasses` é. Com `escolha`, é mais uma opção na escolha delas que tem essa chave, e só nelas. Sem `escolha`, o Mestre a liga em um Personagem, a partir do `nivel` da classe, e as características citadas pelo nome em `substitui` saem. Um pré-requisito fica no texto: o app não o confere.
- Os Efeitos (`src/regras/efeitos.ts`) são uma lista fechada: `bonus`, `formula-de-ca`, `proficiencia`, `especializacao`, `resistencia`, `vulnerabilidade`, `imunidade`, `magia`, `lista-de-magias`, `recurso` e `escolha`. Um tipo desconhecido recusa o Pacote. O que não couber neles fica no texto; não crie um Efeito para uma classe só.
- Um Efeito fica na característica de onde vem ou, se não vier de uma, em `dados.efeitos`. Sem `nivel`, vale desde que o Personagem tem a característica ou o item. O nível é o da classe em classes, subclasses e características opcionais, e o do Personagem nos outros tipos. Uma quantidade é um número ou `{ de, vezes?, mais?, minimo? }`: multiplica o que acompanha (nível, bônus de proficiência ou modificador), soma `mais` e só então aplica o mínimo.
- Bônus se somam. Um `recurso` de mesma `chave` em um nível maior substitui o anterior. A `chave` de uma `escolha` não se repete no item, porque a Ficha guarda por ela o que foi escolhido; em uma característica com `tambemEm`, a mesma escolha é feita de novo em cada nível. Uma opção só se repete, no mesmo nível ou em outro, com `repetir`, como nos aumentos de atributo. Um talento só se repete no Personagem com `dados.repetivel`.
- As opções de uma `escolha` com `de: "escolha"` são as de outra: uma do próprio item ou de outro que o Personagem tem ou, com `classe` ou `subclasse`, a desse item, mesmo que não seja a do Personagem. É como um talento dá um estilo de luta a quem não é guerreiro.
- Em `classe.ts`, as listas de `conjuracao` têm 20 posições, uma por nível. A subclasse que conjura tem a sua própria `conjuracao`.
- A lista de magias de uma classe junta as magias que a citam em `dados.classes` e as que ela cita com o Efeito `lista-de-magias`, para a que usa magias de outros livros. As de uma classe valem na Biblioteca inteira (`comAsListasDasClasses`, `src/regras/biblioteca.ts`); as de qualquer outro item, só na Ficha em que ele vale.
- O Conteúdo base é congelado ao ser lido: tentar mudar o que uma consulta devolve lança um erro.
- O Conteúdo próprio (`src/regras/conteudo-proprio.ts`) tem o formato e a conferência dos itens de Pacote, mais a origem de cada um: `referencia`, com `livro` e `pagina` opcionais, e `atribuicao`, que a cópia herda. A chave é `proprio-<id>`: nunca coincide com a de um Pacote e não muda com o nome. Um item que não serve fica fora da Biblioteca, com aviso, e continua no arquivo.
- Os formulários são dados: cada tipo descreve os seus com `Campo` (`src/regras/formulario.ts`), e `CamposDoFormulario.svelte` desenha qualquer um. O que o Mestre preenche é um `Rascunho`, com a forma de `dados` e os campos em branco presentes; as regras tiram o que está em branco ou escondido antes de conferir. Um campo novo na regra de um tipo precisa entrar também no formulário dele. Se for opcional, não sobe a versão do arquivo: uma versão anterior do app recusa só aquele item e o mantém no arquivo.
- Na tela, um rascunho é trocado inteiro a cada mudança e fica em `$state.raw` (`RascunhoNaTela`): em um `$state` comum, o `EditorDeTexto` recomeçaria a cada tecla. O de um item novo só vai para o disco em Cadastrar; a edição de um já cadastrado é salva a cada mudança válida.
- Um campo pode ter variantes: vários `Campo` de mesma `chave`, com `quando` que nunca valem juntos; em `quando.valores`, `null` é o outro campo em branco. Por isso a tela muda um valor só por `mudarCampo`, que começa em branco a variante que aparece se o valor anterior não servir a ela. `item` e `itens` citam itens da Biblioteca por busca (`consultas.sugestoesParaCitar`); `resumir`, em uma lista, a faz abrir recolhida; `chave` nunca é mostrado.
- O campo dos Efeitos é um só (`campoDosEfeitos`, `src/regras/formulario-dos-efeitos.ts`), usado no item, nas características e dentro das opções de uma escolha. Ele não tem a forma exata dos dados: `abrirEfeitos` e `fecharEfeitos` convertem as quantidades, os usos e os recursos que tomam o lugar de outro (nos dados, a mesma chave; no formulário, `substitui`). Um tipo de Efeito novo precisa entrar nele e nos testes, que abrem e salvam todos os itens do SRD e exigem dados idênticos.
- O Mestre nunca vê a chave de um recurso, de uma escolha ou de uma opção: `acoes.completarRascunho` a cria (`proprio-<id>`), e mudar o nome ou a ordem não a troca, porque as Fichas guardam por ela as escolhas e os Valores fixados. Um formulário aberto deve chamá-la a cada mudança. Duplicar um item próprio dá chaves novas; a cópia de um item de Pacote mantém as dele. Uma chave dessas que perdeu o dono (`ehChaveGerada`) não pode aparecer em uma mensagem.
- `consultas.formularioDaBiblioteca(tipo, rascunho)` depende do rascunho: um Efeito pode citar outro do mesmo item ou dos donos dele (`camposDosDonos`, `src/regras/biblioteca.ts`), como a classe de uma subclasse. Talento, antecedente e item mágico podem usar as opções de uma escolha de qualquer item. Um campo que cita algo dos donos fora dos Efeitos, como `substitui`, recebe as opções em `dosDonos`.
- Os Pacotes dos livros são feitos em lotes, fora do app: o fluxo inteiro está em [Conversão dos livros](conversao-dos-livros.md). `problemasDoPacote` faz a mesma conferência de `lerPacote`, mas devolve todos os problemas, cada um com o seu item. A campanha pronta para usar também é gerada fora do app: veja [Campanha Curse of Strahd](campanha-strahd.md).
- `pacotes/srd-5.1.json` é o recorte do SRD 5.1, com tradução própria. A `atribuicao` é exigida pela CC-BY-4.0 e aparece na Biblioteca e em cada item: não a retire. `testes/regras/srd.test.ts` confere os números com os publicados.

## Fichas

- Um `Personagem` guarda `tipoDeFicha`, a que ele usa enquanto é NPC, `fichaSimples`, `fichaCompleta` e o `inventario`, um só para as duas. A Ficha de um PC é sempre a completa. `consultas.ficha(id)` devolve a que está em uso, pronta para a tela.
- A Ficha simples (`src/regras/ficha-simples.ts`) nunca se perde: se o NPC vira PC ou passa à completa, ela fica guardada (`simplesGuardada`) e volta como estava. Por isso, `escolherFicha` recusa trocá-la pela cópia de um Inimigo.
- Ela tem os `dados` e o `texto` de um Inimigo, com a mesma regra, o mesmo formulário e o mesmo cálculo (`src/regras/inimigo.ts`). A que nasce de um Inimigo é uma cópia, sem guardar de qual; leva só a `atribuicao` que a licença exige. A do zero começa com os números do Plebeu do SRD, sem o ataque.
- Uma mudança na regra do Inimigo que recuse o que antes valia impediria abrir Campanhas antigas: suba também a versão de `personagens.json` e migre as Fichas.
- O que muda em jogo é o `EstadoAtual` (`src/regras/estado-atual.ts`): PV atuais, PV temporários, condições e nível de exaustão, à parte dos dados e sem conhecer o tipo de Ficha. Só `alterarEstado`, `receberDano`, `receberCura` e `descansar` o mudam; editar a Ficha, não. `pvAtuais` é `null` com todos os PV, para acompanhar o máximo, e um número anotado não se perde se o máximo diminuir: vale o menor dos dois.
- `receberDano(id, dano)` tira dos PV temporários e, do que sobrar, dos atuais, até 0; `receberCura(id, cura)` soma aos atuais, até o máximo. O dano já vem com resistências e metades. Sem saber os PV atuais, são recusados, salvo se os temporários absorverem tudo.
- O texto de cada condição está em `src/regras/condicoes.ts`, traduzido do SRD 5.1, e vem em `consultas.condicoes()`. Quem o mostrar deve dizer de onde ele vem: a licença está na tela da Biblioteca. Uma condição é só marcada, menos a exaustão, que tem nível: fica em `exaustao`, de 0 a 6, e nunca na lista gravada de `condicoes`. Na descrição, "exausto" entra nela quando há exaustão; marcá-lo por `alterarEstado` dá o 1º nível, e desmarcá-lo volta a 0. Os efeitos de cada nível não entram nas contas.
- Da Ficha completa (`src/regras/ficha-completa.ts`), o arquivo guarda só as escolhas (raça, sub-raça, classe, subclasses, `caracteristicasOpcionais`, antecedente, nível, `pvDigitados`, atributos como foram digitados, antes de qualquer aumento, `decisoes` e `magias`), os `equipamentosRecebidos`, os Valores fixados (`fixados`) e o `EstadoAtual`. Nenhum valor calculado é gravado: `calcularFicha` (`src/regras/calculo-da-ficha.ts`) refaz tudo a cada consulta. Uma escolha nova sobe a versão de `personagens.json`. O Inventário fica fora dela (`FichaGuardada`); para as contas, `Personagens` o junta à Ficha (`FichaCompleta`).
- Cada `ValorDaFicha` tem uma `chave` única (como `pericia:atletismo`), as `parcelas`, que somam o valor, o que falta para calculá-lo (`faltam`; então `valor` é `null`, nunca zero) e as `ressalvas`: o que pode mudá-lo e ainda não entrou na conta. Com alguma ressalva, a tela o mostra como "parcial".
- Um Valor fixado fica em `fixados`, pela `chave` do valor, e muda por `acoes.alterarFichaCompleta(id, { fixados: { ca: 17 } })`; `null` volta ao cálculo. `calcularFicha` o põe no lugar do calculado dentro de `somar`, por onde todo valor passa: quem depende dele já recebe o fixado, e a parcela diz "alterado à mão". No `ValorDaFicha`, `calculado` é `null` ou traz a conta de agora, com parcelas, o que falta e ressalvas; o fixado em si não tem ressalvas.
- Um valor novo na Ficha precisa passar por `somar`, entrar em `listarValores` e ter a chave em `src/regras/valor-fixado.ts`, que diz o que ela aceita. Uma chave desconhecida torna o arquivo danificado: ao acrescentar, retirar ou renomear uma, suba a versão de `personagens.json` e, nos dois últimos casos, migre os `fixados`.
- Só se fixa um valor que a Ficha tem. O de um deslocamento, de um recurso, de uma arma ou da conjuração (CD, ataque, espaços e limites) que o Personagem deixou de ter ou de usar continua guardado, aparece em `fixadosSemUso`, de onde pode ser retirado, e volta a valer se o valor voltar.
- `reunirEfeitos` (`src/regras/efeitos-da-ficha.ts`) percorre raça, sub-raça, classe, subclasse, antecedente, características opcionais ligadas, talentos escolhidos e, por último, os itens mágicos do inventário, e devolve os Efeitos que valem no nível atual, as escolhas pedidas e os textos. `calcularFicha` só recebe os Efeitos: nenhum dos dois conhece uma classe pelo nome. Uma fonte nova de Efeitos entra nesse percurso.
- O que o Mestre escolhe por um Efeito `escolha` fica em `decisoes`: `origem` (o item), `chave`, `nivel` em que é feita, `vez` (a ordem, se o mesmo talento vier duas vezes no mesmo nível), `linha` (só a de um item do inventário) e `opcoes`. A que um item em uso deixou de pedir, por ter mudado, fica em `decisoesSemUso` até o Mestre retirá-la. Mudam por `acoes.alterarFichaCompleta(id, { decisoes })`, que troca só as de mesmo alvo e aceita, na mesma mudança, o nível novo e as escolhas dele.
- As características opcionais que o Mestre ligou ficam em `caracteristicasOpcionais`, pelo identificador (`src/regras/opcionais-da-ficha.ts`). Mudam por `alterarFichaCompleta(id, { caracteristicasOpcionais: { "caracteristica-opcional:keen": true } })`, com `false` para desligar. A Ficha descrita traz em `caracteristicasOpcionais` as que ele pode ligar agora e nunca as põe entre as pendências; só as escolhas de uma ligada entram nelas. A que é uma opção de escolha não passa por aí: vai em `decisoes`, como as outras opções. Uma ligada que deixou de valer, pela classe ou pelo nível, continua guardada e volta com eles.
- As `decisoes` e as `subclasses` (uma por classe) que o Personagem deixou de ter não contam, mas continuam guardadas e voltam a valer com o nível, a classe ou o item. Uma escolha pendente, repetida, ausente ou que deixou de existir é apontada e nunca impede de usar a Ficha.
- O que depende de uma situação que a Ficha não conhece não entra em um número: fica em `caracteristicas`, como texto. Um bônus que depende da armadura entra quando a condição é verdadeira e, quando não é, aparece em `situacionais` do valor. Só o bônus em atributo que depende de outro atributo fica em `foraDoCalculo`, para não haver conta circular; `valoresQueMuda` diz quais valores ele deixa parciais.
- O Inventário (`src/regras/inventario.ts`) é do Personagem e não conhece a Ficha: tem as `moedas` e os `itens`, uma lista de linhas. Cada uma tem um `id` próprio e um `item` da Biblioteca (equipamento ou item mágico) ou só um `nome`, e o que é do Personagem: `quantidade`, `equipado`, `sintonizado`, `base` (qual arma ou armadura é um item mágico que não o diz) e `peso` anotado. Muda por `acrescentarAoInventario`, `alterarNoInventario`, `retirarDoInventario` e `alterarMoedas`, com qualquer das duas Fichas em uso, e aparece em `inventario` de `consultas.ficha(id)`; `consultas.basesDoInventario(id)` diz o que oferecer em `base`. Equipar e sintonizar só contam na Ficha completa, e só ela traz `sintonizacao` e os avisos das regras. Retirar a linha apaga as `decisoes` e os `fixados` dela, também com a Ficha completa fora de uso. Duas armas iguais em uso são duas linhas: a quantidade não conta como outra arma. O item pode mudar na Biblioteca depois: uma `base` que não serve mais é ignorada, e o que deixou de pedir sintonização não ocupa lugar.
- O Inventário do grupo (`src/regras/inventario-do-grupo.ts`) é da Campanha, em `inventario-do-grupo.json`, e usa as mesmas funções. As ações de Inventário e as consultas `basesDoInventario`, `precosDeVenda`, `precosNaBiblioteca` e `tudoParaTransferir` recebem `INVENTARIO_DO_GRUPO` no lugar do `id` do Personagem, e `consultas.inventarioDoGrupo()` diz o que mostrar. Nada nele pode ser equipado nem sintonizado. Ele não é um item: não tem Lixeira, nenhum link leva a ele e nenhuma lista nem busca o mostra. Como cita os itens que tem, entra em `consultas.citacoes`, com `tipo` e `id` iguais a `INVENTARIO_DO_GRUPO`. Na tela, `Inventario.svelte` serve aos dois: sem `ficha`, é o do grupo.
- `Inventarios` (`src/regras/inventarios.ts`) faz as ações de Inventário, iguais para os Personagens e para o grupo. Cada um é um `GuardaDeInventarios`: localiza o Inventário e o substitui pelo mudado, no arquivo dele. Substituir o de um Personagem também apaga o que a Ficha completa guardava das linhas que saíram e, ao desfazer, devolve o das que voltam.
- Uma linha está À venda se tem `venda` (`preco` definido pelo Mestre, na menor moeda e inteiro, ou `null`; e `semLimite`). Muda por `alterarNoInventario`, com `aVenda`, `preco` (uma `Quantia`, em uma moeda só, que pode ser 0,5 po) e `semLimite`; deixar de estar À venda tira os outros dois. O campo fica ausente no que não se vende: por isso o arquivo do grupo, que não vende nada, não mudou de versão. `consultas.precosDeVenda(id)` (`src/regras/precos-de-venda.ts`) diz o preço de cada uma: o do Mestre ou, sem ele, o da Biblioteca com o `ajusteDePrecos` do Personagem, arredondado para a peça de cobre mais próxima, com a metade para cima, e nunca de graça, salvo com -100%. O de uma arma mágica não é o da arma que ela é. O que é sem limite não entra na carga, e a `quantidade` dele fica guardada.
- Quanto as moedas valem entre si e como se escreve um valor fica só em `src/regras/valor-em-moedas.ts`, com o pagamento e o troco.
- `moedas: null` é o dinheiro não controlado, que só um NPC pode ter e com que ele começa; `controlaDinheiro` o diz à tela. `alterarMoedas` com qualquer moeda, ou com `{}`, passa a controlá-lo a partir de zero, e com `null` deixa de controlar. As moedas do equipamento inicial também passam a controlá-lo. Se o NPC vira PC, vira zero.
- `acoes.transferir({ de, para, linhas, moedas })` é a Transferência (`src/regras/transferencia.ts`), com a quantidade de cada linha pelo `id` dela. Vale inteira ou não vale. A linha que chega é montada campo por campo, só com o que passa: o que for acrescentado a `LinhaDoInventario` fica para trás, a menos que `linhaQueChega` o leve, e `saoIguais` e `ehSimples` dizem quando as quantidades se somam. As moedas passam por tipo, sem conversão. Do que é sem limite e do dinheiro não controlado nada é descontado, e o que chega a este não é somado; por isso `consultas.tudoParaTransferir`, que é o “Tudo” da tela, deixa os dois de fora. Entre um Personagem e o grupo mudam dois arquivos, e o do destino é gravado antes, por `Gravador.ordenar`: uma queda entre os dois deixa o que passou nos dois Inventários, o que se vê e se corrige, e nunca em nenhum.
- `acoes.comprar({ de, para, linhas, valorFinal })` é uma Transferência de itens À venda, com pagamento (`src/regras/compra.ts`): os itens passam por `transferir`, e o dinheiro, por `pagar`, de `valor-em-moedas.ts`. Sem `valorFinal`, uma `Quantia`, vale a soma dos preços; com um item sem preço, ele é obrigatório, e pode ser zero. `consultas.previaDaCompra`, com a mesma escolha, vem do mesmo cálculo (`prepararCompra`): total, valor, quanto falta, moedas entregues, troco e por que seria recusada. Quem paga entrega as moedas que dão o valor exato ou, se não há, o mínimo a mais, e recebe o troco em po, pp e pc; quem recebe e não tem as do troco troca uma maior das dele. O dinheiro de cada um muda exatamente o valor pago. Entre um Personagem e o grupo, quem recebe os itens é gravado antes, mesmo que o outro receba o dinheiro: uma queda deixa os itens nos dois, e nunca em nenhum. O dinheiro já pago pode faltar a quem vendeu, e o Mestre o acerta.
- `acoes.vender({ de, para, linhas, valorFinal })`, com `consultas.previaDaVenda`, é o mesmo cálculo com outros valores (`src/regras/venda.ts`) e outras condições: `de` é um PC ou o grupo, `para` é um NPC, Lojista ou não, e vale qualquer item, esteja ou não À venda. O valor sugerido é o que manda o Livro do Jogador, página 146: metade do preço da Biblioteca, sem o ajuste nem o preço do Mestre, sobre o preço vezes a quantidade de cada linha, arredondada para baixo na peça de cobre. A metade de 1 pc é zero, e não falta de preço. A Biblioteca não distingue o que o livro manda pagar inteiro (gemas, joias, obras de arte e bens comerciais): `consultas.regraDaVenda()`, que a tela mostra, avisa disso. `consultas.compradoresDaVenda()` dá os NPCs, com os Lojistas antes; `consultas.ehLojista(id)`, se um deles o é, pela mesma definição; e `consultas.precosNaBiblioteca(id)`, o preço de cada item. Na tela, `PagamentoPorItens.svelte` é o diálogo dos dois, e `ComprarDoInventario.svelte` e `VenderDoInventario.svelte` dizem o que muda. `CompraDeLojista.svelte` traz a compra para fora do Inventário, no resumo da barra lateral e na lista de Personagens: o diálogo abre por cima da tela, que continua como estava, e `DesfazerTransferencia.svelte`, o mesmo do Inventário, fica ali. O resumo de um Participante do Combate não a tem.
- `acoes.dividirDinheiro(pcs)` divide todo o dinheiro do grupo por igual entre os PCs dados, cada moeda por si (`src/regras/divisao-do-dinheiro.ts`): por não trocar uma por outra, não precisa saber quanto elas valem. A sobra fica com o grupo. `consultas.previaDaDivisao(pcs)`, com o mesmo cálculo, diz quanto cada um recebe e quanto sobra, ou por que seria recusada. Os PCs são gravados antes do grupo: uma queda deixa o dinheiro nos dois lados, e nunca em nenhum. Na tela, é `DividirDinheiro.svelte`.
- `acoes.desfazerTransferencia()` devolve os Inventários da última Transferência, inclusive uma compra, uma venda ou a divisão do dinheiro do grupo, ao que eram, e `consultas.transferenciaADesfazer()` diz entre quem foi (`de` e `para` ou, na divisão, `de` e `entre`, com os PCs), ou `null` se já não dá. `Inventarios` guarda o registro só na memória: como era e como ficou cada Inventário que mudou, sem supor que são dois, e o que a Ficha completa guardava das linhas que saíram (`voltam`). Nada mais da Ficha é guardado nem volta. Ele é conferido a cada consulta, e não apagado quando algo muda: só vale se cada Inventário está igual ao que ficou, se nenhuma linha que vai sair ganhou uma escolha ou um Valor fixado e se `abertura` é a mesma. Por isso, um Personagem que volta da Lixeira como estava ainda permite desfazer. Uma ação nova que mude Inventários em um só passo e deva ser desfeita chama `#registrar`, com quem dá antes de quem recebe: ele guarda o registro e grava quem recebe antes, e ao desfazer a ordem se inverte.
- `montarFicha` (`src/regras/ficha-completa.ts`) junta os Efeitos e o que está em uso (`EmUso`, `src/regras/equipados.ts`) antes das contas. De duas armaduras ou dois escudos equipados vale só o que dá a maior CA; o outro fica fora com os seus Efeitos e é avisado. Um item mágico dá Efeitos equipado e, se pedir, sintonizado; sem isso, a armadura ou arma que ele é continua valendo. As escolhas de um item fora de uso não tomam a opção das outras nem deixam valores parciais.
- A CA é a da armadura em uso ou, sem ela, a melhor das fórmulas, que não se somam; o escudo soma às que o aceitam. Falta de proficiência, de Força ou de mão livre, mais itens sintonizados que o limite (3, mais os bônus em `sintonizacao`; é só um número, que não se fixa) e cópias iguais são avisos em `inventario`: nada disso é impedido nem muda a conta, salvo o bônus de proficiência no ataque.
- Os ataques (`src/regras/ataques.ts`) são um por arma equipada, com a chave `ataque:<linha>`, `dano:<linha>` e `dano-duas-maos:<linha>`, e o `desarmado`, que todos têm. O valor de um dano é só o que se soma ao `dado`; `escrito` traz os dois. Um bônus em ataque ou dano que não entrou em nenhum deles continua em `listas`.
- Uma `Incerteza` diz em `muda` quais valores pode mudar. Com "/", só em uma situação ou com certas armas, como `ca/com-armadura` e `dano/armas-a-distancia`.
- O peso é somado em gramas, com 100 moedas por quilograma, e não traz penalidade.
- A conjuração (`src/regras/conjuracao.ts`) sai do campo `conjuracao` da classe ou da subclasse, que toma o lugar do da classe a partir do nível em que começa. Enquanto a subclasse falta ou está ausente, espaços e limites são parciais. CD e ataque são um por atributo, porque uma magia concedida pode ter outro; `espacos` é um por nível de magia, só com o total; `limites` são os de truques, conhecidas (ou do grimório) e preparadas. Nada disso olha o nome da classe.
- As magias escolhidas ficam em `magias`, uma lista só, com o identificador e se está `preparada`. Mudam por `alterarFichaCompleta(id, { magias: { "magia:bless": { preparada: true }, "magia:light": null } })`: `null` retira. Trocar de classe ou de nível não tira nenhuma. Uma nova entra já preparada, menos em um grimório (`conhecidas` e `preparadas` na mesma classe), cujo limite tem chave própria, `magias-no-grimorio`. Passar de um limite, estar fora da lista da classe ou acima dos espaços só gera aviso (`src/regras/descricao-das-magias.ts`).
- As que vêm de Efeitos não são gravadas: estão em `magiasConcedidas`, à parte, e não contam nos limites. Não há Efeito de bônus na CD de magia: um item que a aumente fica no texto, e o Mestre fixa o valor.
- O que foi gasto de espaços e de recursos fica em `estado.gastos` da Ficha completa (`src/regras/usos.ts`), pela `chave` do valor que diz o total, como `espacos:1` ou `recurso:second-wind`. Muda por `alterarEstado(id, { gastos: { "espacos:1": 2 } })`, com quantos já foram, e não quantos a mais. O total nunca é gravado: `FichaCompletaDescrita.usos` traz total, gastos, disponíveis e quando voltam.
- Os dados de vida gastos também ficam em `estado.gastos`, em `dados-de-vida`. O total é o nível, e o tipo do dado, o da classe atual: não há multiclasse.
- Um descanso (`src/regras/descanso.ts`) é um `PedidoDeDescanso`: o tipo, quem descansa e, no curto, o que deu cada dado de vida gasto, sem o modificador de Constituição. `consultas.descanso(pedido)` diz o que mudaria e `acoes.descansar(pedido)` aplica o mesmo cálculo a todos de uma vez. O app rola o dado antes, com `acoes.rolar({ formula })`, e a tela põe o resultado no pedido: a prévia já mostra o número final. `descanso`, em cada um dos `usos`, é o menor descanso em que ele volta.
- Como em `pvAtuais`, os gastos passam do total se ele diminuir, e vale então o total. Os do que o Personagem deixou de ter continuam guardados. Os usos de uma magia concedida por um Efeito não têm conta: aparecem só no texto dela.
- Os PV são o dado inteiro no 1º nível e, nos seguintes, a média ou o valor digitado ao subir (`pvDigitados`, um por classe e nível, sem a Constituição, que volta a valer com a classe e o nível), com o modificador de Constituição em todos e o mínimo de 1 PV por nível depois do 1º. Sem os PV máximos, `EstadoDescrito.pvMaximos` é `null`, e os PV atuais aceitam qualquer número a partir de 0.
- A criação guiada não tem estado próprio: é outra vista das mesmas escolhas. `FichaCompletaDescrita.passos` (`src/regras/criacao.ts`) traz os sete passos na ordem, cada um com `situacao`, `pendencias`, `aviso` e `decisoes`, e `pendencias` da Ficha é a soma das deles. Algo novo por escolher entra nessa lista com o seu `passo`. As perícias e magias ficam no passo delas, venham de onde vierem; as outras `decisoes`, no de quem as deu (`dono`), mesmo que por um talento.
- A subida de nível (`src/regras/subida-de-nivel.ts`) segue o modelo do descanso: `consultas.subidaDeNivel(id, escolhas)` diz o que o próximo nível pede e o que mudaria, e `acoes.subirDeNivel(id, escolhas)` aplica o mesmo cálculo. As `escolhas` são do novo nível só; o que ele não pede, ou deixou de pedir por outra escolha, é ignorado sem erro. O que faltar não impede: fica nas pendências da Ficha. `caracteristicasOpcionais` traz só as que passam a poder ser ligadas nele. `mudancas` compara todos os valores de `listarValores`; um valor novo na Ficha entra nela sozinho. `avisos` traz os Valores fixados cujo cálculo mudou. Os PV atuais de quem está ferido não mudam.
- Na tela, `abrirSubidaDeNivel(navegacao)` (`src/interface/subida-de-nivel.ts`) abre a do Personagem aberto, no lugar do resto da tela dele. As escolhas ficam lembradas até confirmar ou cancelar. Confira antes, por `consultas.subidaDeNivel`, se ele pode subir.
- O XP (`src/regras/xp.ts`) fica em `Personagem.xp`, fora da Ficha: é o total, ou `null` se nunca foi registrado. Só existe para um PC de uma Campanha por XP. Nos outros casos, `consultas.xp(id)` é `null`, as ações o recusam e o que está guardado não se perde. Sem registro, a conta parte do mínimo do nível em que o PC está. O nível nunca muda sozinho: `podeSubirAte` e `aviso` só dizem que ele pode subir.
- `acoes.darXp({ [pc]: valor })` aceita um valor por PC, vale para todos ou nenhum e, com um valor negativo, retira até zero; `acoes.definirXp` troca o total. `dividirXp(total, entre)` é a conta pura, arredondada para baixo, e `consultas.divisaoDeXp(total, pcs)` diz o que ela daria a cada um, com os `valores` prontos para `darXp`.
- Os atributos podem ser digitados (`alterarFichaCompleta`) ou postos por `acoes.distribuirAtributo`, com o conjunto padrão ou a compra de pontos (`src/regras/metodos-de-atributos.ts`). O método não é guardado: `consultas.distribuicaoDeAtributos(id, metodo)` vê por ele os valores que já estão na Ficha e aponta os que não cabem, sem mudá-los.
- O equipamento inicial da classe e do antecedente fica pendente até o Mestre o receber ou dispensar (`src/regras/equipamento-recebido.ts`). A Ficha guarda em `equipamentosRecebidos` só a `origem` e os textos do que foi recebido; os itens passam a ser linhas comuns do inventário, e reabrir não os tira. O que o texto deixa à escolha, ou não está na Biblioteca, vai como uma linha de texto se a opção não trouxer todos os itens.
- Na tela, `abrirCriacaoGuiada(navegacao, passo)` (`src/interface/guia-da-criacao.ts`) abre a criação guiada do Personagem aberto, no lugar do resto da tela dele.
- Raça, sub-raça, classe, subclasses, características opcionais, antecedente, os talentos e magias escolhidos, também os da lista `magias`, e os itens do inventário entram em `citados`. Uma ausente da Biblioteca continua escolhida, e o nome diz qual Pacote falta: a da lista `magias` aparece em um grupo próprio dela, a do inventário na linha dela, e as outras em `ausentes`.
- No resumo da barra, `secoes` traz grupos de características, como as ações.

## Rolagens

- Uma rolagem não é guardada: `acoes.rolar(alvo, { modo, digitados })` (`src/regras/rolagens.ts`) só devolve o resultado, com cada dado, o bônus e o total. O alvo é `{ de, chave }`, com o id de um Personagem ou de um Inimigo, ou `{ formula: "2d6+3" }`, a rolagem livre.
- As duas origens seguem o mesmo caminho. Sem `digitados`, os dados vêm da porta `acaso`; com eles, um número por campo de `consultas.rolagemPreparada(alvo, modo).campos`: a soma de cada tipo de dado ou, com vantagem ou desvantagem, os dois d20. Nos testes, `montarApp` recebe a lista do que os dados darão.
- Vantagem e desvantagem valem só para uma fórmula com um só d20, também com outros dados somados. As regras recusam as outras; a tela rola um dano sem o modo escolhido e diz isso.
- Na Ficha completa, a chave é a do `ValorDaFicha` (`pericia:atletismo`, `ataque:<linha>`, `dano:<linha>`), e o bônus é o dele, com Efeitos e Valor fixado (`rolagens-da-ficha.ts`). As ressalvas e os `situacionais` vão em `avisos`: nada disso escolhe vantagem sozinho.
- No Inimigo e na Ficha simples (`rolagens-do-inimigo.ts`), `rolagens` do conteúdo traz todas as salvaguardas e perícias, e `rolagens` de cada característica, o ataque e os danos dela, também no resumo da barra. A chave usa a posição dela na lista: consulte de novo se a Ficha mudar, não a guarde. Um dano sem dados, como "1", não tem rolagem.
- O dano nunca fica abaixo de 0. O acerto crítico não dobra os dados: para isso, há a rolagem livre.
- Na tela, `BotaoDeRolagem` serve a qualquer lugar e fala com o `Rolador` (`rolador.svelte.ts`), que `Estrutura.svelte` fornece. O resultado aparece na bandeja, embaixo da área central, e não na barra lateral, que pode ser de onde o Mestre rolou. Fechar a bandeja volta ao modo normal.

## Encontros

- Um `Encontro` (`src/regras/encontro.ts`) é só o preparo: nome, anotações, `inimigos` (com `quantidade`, de 1 a 100), `npcs` (com `aliado`) e `pcsDeFora`. Nada do que acontece na luta entra nele. São guardados os PCs que não participam, e não os que participam: um PC novo participa.
- Inimigos e NPCs são links do Encontro, para "Citado em" e `citados`; os PCs, não. Quem deixou de existir continua na lista e volta a valer se voltar.
- `consultas.encontroDescrito(id)` traz tudo pronto, refeito a cada consulta: quem está nele, os PCs, a `dificuldade` e `foraDaConta`, com o motivo de cada um que não entrou (Inimigo ausente, NPC excluído, aliado, que virou PC ou de Ficha completa, que não tem XP, e PC participante sem nível). Quem está fora também não conta no tamanho do grupo nem no multiplicador.
- A conta está em `src/regras/dificuldade.ts`, com os números das Basic Rules de 2014. A tradução do Guia do Mestre em `livros/` traz dois diferentes (dificuldade média no 11º nível e mortal no 15º), que não foram seguidos. `xpAjustado` só mede a dificuldade; o XP que os adversários valem é `xp`.
- Todos contam no multiplicador até o Mestre dizer que não (`contaNoMultiplicador`), e o XP de quem não conta ainda é somado. A regra manda não contar quem tem ND bem abaixo da média dos outros, salvo se pesar na luta, sem dar um número: o aplicativo só aponta (`sugestao`) quem tem menos da metade da média ou não soma XP.
- `CampoDeItens.svelte` é a busca que acrescenta um item, a mesma no Marcador, no Encontro, no inventário e nos campos `item` e `itens` de um formulário. `sugestoes` de `Links` aceita `serve`, para oferecer só alguns itens.

## Combate

- Há no máximo um em andamento por Campanha, em `combate.json`. Ele não é um item: não tem Lixeira, links nem lugar na busca. `src/regras/combate.ts` tem o que é guardado e a conta; `combates.ts`, as ações; `descricao-do-combate.ts`, o que a tela mostra.
- O arquivo guarda `inicio` (os Participantes) e `acoes`, em sequência. A ordem, a rodada, o turno e o estado de cada exemplar nunca são gravados: `estadoDo` refaz tudo das ações. Uma ação guarda resultados, como o total de uma iniciativa, e nunca o que sortear ou consultar, para refazê-la dar sempre no mesmo. O que não muda nada não vira ação.
- Um tipo novo de ação entra em `AcaoDoCombate` e em `tiposDeAcao`, com os `campos` a conferir na leitura e o `aplicar`, e em `descricoes` (`descricao-do-combate.ts`), que diz ao Mestre o que ele vai desfazer. Suba a versão de `combate.json`, para uma versão anterior do app não o dar como danificado.
- Toda ação passa por `Combates.#registrar`, e por isso todas são desfeitas por `acoes.desfazerNoCombate()`, sem nada próprio de cada tipo: ele tira a última de `acoes`, uma por vez, até o início do Combate. O histórico não tem limite, porque cada ação guarda só o que mudou: um turno ocupa menos de 100 bytes no arquivo. Não guarde nela o estado inteiro.
- Uma ação que muda Fichas diz em `fichas` o que mudou no `EstadoAtual` de cada Personagem, só com os campos que mudaram, `antes` e `depois`, como estão gravados (`pvAtuais: null` é com todos os PV). Quem a cria só preenche isso: `#registrar` leva as Fichas ao `depois`, e desfazer, ao `antes`. Não chame `receberDano` nem `alterarEstado` a partir de uma ação do Combate. Os `gastos` ainda não entram nisso. Para calcular a mudança sem gravar, use `Personagens.preverMudanca(id, mudar)`.
- O dano e a cura têm dois passos. `consultas.sugestaoNoCombate(pedido)` não muda nada: dá o valor de cada alvo, com `motivos` e `avisos`. `acoes.aplicarNoCombate({ tipo, alvos })` aplica os valores que o Mestre confirmou, a todos ou a nenhum. Um `valor` 0 fica fora da ação.
- A conta está em `src/regras/dano.ts`, por tipo de dano: metade, resistência (uma vez só) e vulnerabilidade, sempre arredondando para baixo; a imunidade zera. As `Defesa` vêm do Inimigo, da Ficha simples, dos Efeitos da completa (`FichaCompletaDescrita.defesas`) e da condição petrificado. Uma com `condicao`, como “de ataques não mágicos”, nunca é aplicada: vira um aviso, com o total que daria.
- A ação `dano` guarda, de cada alvo, o `valor` confirmado e o `excedente`, o que sobrou com os PV em 0; entra nela também quem já estava em 0. `critico` e `fatal` só aparecem se valem: `fatal` é o excedente que chegou aos PV máximos do Personagem, que as ações não guardam e podem mudar depois. A `cura` guarda só quem recuperou PV.
- As condições de um exemplar ficam no `EstadoAtual` dele; as de um Personagem, na Ficha. A duração fica só no Combate, em `ParticipanteNaLuta.prazos`: é a rodada em que a condição acaba, no fim do turno de quem a sofre ou, se ele perder a vez, no fim da rodada. `acabaNaRodada` faz essa conta ao marcar, e `agiuAte`, a última rodada em que ele terminou um turno, diz se ela já passou, seja qual for a ordem. Um prazo só aparece se a condição ainda estiver marcada.
- A concentração está em `src/regras/concentracao.ts`. Cada `valor` de uma ação `dano` em quem se concentra vira um teste à espera, e ficar com 0 PV ou incapacitado marca a perda, que uma cura não apaga. Os PV e as condições mudados direto na Ficha contam enquanto estiverem assim.
- Os testes contra a morte estão em `src/regras/testes-contra-a-morte.ts` e só existem no Combate, em `ParticipanteNaLuta.morte`: a Ficha guarda só os 0 PV, e a confirmação de `EncerrarCombate.svelte` lista quem está caído, estável ou morto. Eles só valem com 0 PV. Um PC os faz sempre; um NPC, depois de `acoes.usarTestesContraAMorte(id)`; um Inimigo, nunca. `acoes.rolar` com a `rolagem` de `MorteDescrita` não registra nada: `consultas.testeContraAMorte(rolagem)` diz o resultado, e quem o registra é `registrarTesteContraAMorte`.
- `ParticipanteNaLuta.turnos` conta os turnos que ele já começou, seja por `avancar` ou por `sair` de quem agia, e "Turno anterior" o diminui. O que volta ou é pedido no começo do turno sai dele, sem uma ação própria: `gastoDe` compara com ele a reação e as ações lendárias usadas, e `testesQueFaltam`, o último teste feito. Fora da luta, cada rodada conta como um turno, sem pedir testes.
- A quantidade e as opções das ações lendárias vêm do Inimigo ou da Ficha simples a cada consulta; o Combate guarda só o total usado, que pode passar do limite. A Resistência Lendária não é contada.
- `CombateDescrito.lembretes` é o que o Mestre precisa resolver: condição que acabou, teste contra a morte, teste de concentração e fim dela. Nada é bloqueado nem muda sozinho: cada lembrete se refaz do estado e some com a ação que o resolve. Um tipo novo entra em `LembreteDoCombate` (`lembretes-do-combate.ts`) e, na tela, em `LembretesDoCombate.svelte`.
- O texto das condições é o de `condicoes.ts`, que acompanha o app e não depende de nenhum Pacote.
- `consultas.danosNoCombate(id)` lista os danos que um Participante pode rolar, com o tipo de cada um; `Rolagem` não o traz.
- Desfazer nunca apaga o que mudou na Ficha fora do Combate: um campo que já não está como a ação deixou fica como está, os outros voltam, e o `aviso` do resultado diz qual ficou. O mesmo vale para um Personagem excluído ou que passou a usar outra Ficha.
- Um exemplar de Inimigo só existe no Combate: tem `id`, nome distinto, `pvMaximos` copiados ao entrar e um `EstadoAtual`, o mesmo tipo das Fichas. Os PV e as condições de um Personagem são os da Ficha, em `personagens.json`. O `id` dele como Participante é o do Personagem, que entra uma vez só.
- Um item excluído ou ausente da Biblioteca não tira ninguém do Combate: valem o nome guardado e um `aviso`.
- `consultas.preparoDoCombate(encontro?)` dá de onde partir, e `acoes.iniciarCombate(novo)` começa a luta com o que o Mestre tiver mudado; o Encontro fica como está. Do Marcador, parte-se de um dos `consultas.encontrosDoMarcador(id)`.
- A iniciativa é o total. Quem a recebe entra antes do primeiro com uma menor e, no empate, depois de quem já a tinha; o Mestre decide com `moverNoCombate`, que não muda o número. Mudar a ordem não tira o turno de quem está agindo.
- Durante a luta, `acoes.entrarNoCombate(reforcos)` acrescenta Personagens e Inimigos, com `iniciativas` pelo id do Personagem ou do Inimigo; `tirarDoCombate(id)` tira um, e `trazerDeVolta(id)` o põe de novo. Quem entra ou volta segue a regra da iniciativa, sem mudar de quem é o turno. Tirar quem está agindo passa ao próximo, como em `avancarTurno`, sem uma ação `avancar`: o que depender do fim ou do começo de um turno precisa olhar também a `sair`. O único que resta não sai.
- Quem saiu vai para `EstadoDoCombate.sairam`, como estava. `acharNaLuta` só acha quem está na luta, e por isso ele não recebe dano; `acharNoCombate` e `todosDoCombate` incluem os dois. Os Participantes de todas as épocas, no arquivo, são os de `participantesDe(combate)`, não só os de `inicio`.
- `consultas.resumoNoCombate(id)` é o resumo de um Participante para a barra lateral: os PV do exemplar no lugar dos do Inimigo, e as rolagens com o `id` dele em `AlvoDaRolagem`, que saem em seu nome. Na Ficha completa, os ataques vêm como `secoes`. As salvaguardas e perícias vêm em `rolagens`, que só este resumo tem.
- Na tela, `resumo-do-turno.ts` decide quando a barra mostra quem está no turno. `ResumoDoParticipante` com `participante: null` acompanha o turno sozinho. A barra abre nele ao começar a 1ª rodada, ou ao retomar um Combate sem nada consultado; nunca troca o que o Mestre abriu, nem reabre depois que ele a fecha.
- A chave `iniciativa` de `acoes.rolar` serve a Personagens, Inimigos e Participantes, e o resultado traz o nome do exemplar. Na tela, `BotaoDeRolagem` recebe `aoRolar`, que leva o total a `definirIniciativa`.
- `consultas.xpDoCombate(ajustes?)` dá a sugestão de XP, sem mudar nada, e é `null` em uma Campanha por marco. A conta está em `src/regras/xp-do-combate.ts`: a soma do XP dos adversários com 0 PV, sem o multiplicador, dividida entre os PCs que participaram e os NPCs aliados. Quem saiu da luta também entra, com `saiu`. O XP vem do Inimigo ou da Ficha simples, como nos Encontros. Em `ajustes`, `marcados` diz quem conta ou recebe, e `valores`, o que dar a um PC no lugar da parte dele. Quem não entra está em `foraDaConta`, com o motivo, e `avisos` diz por que não há XP a dar.
- `acoes.encerrarCombate(xp?)` descarta o Combate e, com os `valores` da sugestão, dá o XP. Se um PC não puder recebê-lo, nada muda. As Fichas já estão atualizadas e não são tocadas.
- Ao encerrar com XP, `combate.json` é gravado antes de `personagens.json`, por `Gravador.ordenar`: enquanto o primeiro não estiver em disco, mesmo por falha, o segundo espera. Uma queda entre os dois deixa o Combate encerrado sem o XP, que o Mestre dá em "Dividir XP"; nunca o Combate aberto com o XP já dado, que seria dado em dobro.

## Tela Início

- Sem Campanha aberta, `TelaInicial.svelte`: abrir, criar e importar. Com uma, `TelaDaCampanha.svelte`: o Combate em andamento (`CombateNoInicio`), os itens recentes (`ItensRecentes`) e os dados dela.
- `consultas.itensRecentes()` (`src/regras/itens-recentes.ts`) dá os 10 últimos itens abertos ou alterados, da Campanha ou da Biblioteca. São guardados 30 por Campanha, das 10 Campanhas em que se mexeu por último, só com o `id` e a hora: quem está na Lixeira ou não existe é pulado ao mostrar.
- Ficam na pasta de dados, pelo `id` da Campanha, e não na pasta dela. Assim, consultar um item não a muda nem pede cópia de segurança, eles não vão na exportação, e um problema no arquivo é só um aviso ao abrir o app.
- Abrir é ir à página do item: `Estrutura.svelte` chama `acoes.marcarComoAberto` ao mudar de lugar. Um resumo na barra lateral não conta. Criar e alterar são percebidos por `Colecao` (`acrescentar` e `trocar`), também para um tipo novo de item. O que muda em um item só como consequência de outra coisa, como o dano do Combate na Ficha, usa `trocarSemAvisar`.
- Mexer de novo no que já é o primeiro da lista só a grava depois de um minuto: cada tecla em um texto é uma alteração.

## Busca geral
- `consultas.buscaGeral(busca)` (`src/regras/busca.ts`) procura pelo nome tudo o que há na Campanha aberta, também os Marcadores, e na Biblioteca, em português ou em inglês. Devolve até 50 `achados` e o `total`. Sem nada digitado, nenhum; sem Campanha aberta, só a Biblioteca.
- A ordem: nome igual, começo do nome, começo de outra palavra (também depois de hífen ou parêntese) e meio de uma palavra. Entre iguais nisso, a Campanha antes da Biblioteca e, em cada uma, a ordem alfabética. A proximidade vem de `acharPelosNomes` (`src/regras/texto.ts`), a mesma das sugestões de links.
- Um achado tem a forma de um `ItemOuMarcador` (se for um Marcador, o item é o Mapa) ou de um `ItemDaBiblioteca`, mais a `distincao`: o que o separa de outro de mesmo nome. Se dois ainda parecerem iguais, entram a descrição e o começo do texto e, por fim, "1 de 2".
- Cada fonte dá a lista `procuraveis()`, com os nomes já simplificados. `Colecao` a refaz na primeira busca depois de uma mudança, e a Biblioteca, quando ela muda. Uma fonte precisa devolver outra lista se algo mudou e a mesma se nada mudou: é assim que o índice se atualiza.
- Um tipo novo de item da Campanha entra na busca por estar em `fontes`; só precisa dizer `distinguir` no `Formato` dele, sem contas demoradas. O que ele tiver dentro de si, como os Marcadores, entra por `marcadoresDe`.
- `BuscaGeral.svelte` é o diálogo, uma vez em `Estrutura.svelte`. `Ctrl+K` é tratado na janela antes de qualquer campo, e o padrão do WebView é sempre evitado. Com outro diálogo aberto, a busca não abre: a pergunta precisa ser respondida antes.
- Escolher um resultado troca de tela como o menu. Por isso, o que o Mestre digitou e ainda não vale (um cadastro, uma edição recusada, uma etiqueta por acrescentar) deve ficar em `navegacao.lembrar`, e não em um `$state` do componente. Um nome ou número recusado continua no campo enquanto a busca está aberta (`foiParaUmDialogo`); ao sair da tela, vale o que está salvo, como em qualquer outra saída. O texto de um campo que só procura não é lembrado.
- Os números de desempenho estão nos comentários da issue 41.

## Lixeira

- Cada arquivo de itens tem duas listas: a do tipo (`notas`, por exemplo) e `lixeira`, com `{ excluidoEm, item }`. Excluir e restaurar passam o item de uma para a outra em uma única gravação: se ela falhar ou o app cair, o item continua em uma das duas, nunca em ambas nem em nenhuma. Um arquivo com o mesmo identificador nas duas é dado como danificado.
- `acoes.excluir`, `restaurar` e `apagarDeVez` servem a itens de qualquer tipo. O que está na Lixeira não existe para as outras consultas: não aparece em listas, sugestões nem etiquetas, e os links que partem dele não contam como citação.
- `apagarDeVez` primeiro grava o que faltar na pasta, depois o arquivo sem o item, e só então apaga a imagem, se nenhum item de nenhum tipo, na Lixeira ou fora dela, a usar. Uma falha ou queda no meio deixa, no máximo, uma imagem sem uso. Se a imagem não puder ser apagada, a ação dá certo com um `aviso`.
- De um Mapa, saem também os pedaços. Excluí-lo cancela a preparação em andamento, e `apagar_pedacos` espera ela parar.
- Só uma referência com a forma das que o app cria (`imagens/<nome>.<extensão>`, com letras sem acento, números, `-` e `_`) pode levar a apagar um arquivo. A camada nativa confere de novo e recusa se `imagens` ou `pedacos` for um atalho para outro lugar.
- Na tela, `ExcluirItem` é o botão com o aviso, para qualquer tipo. Ele também tira o item do caminho de volta (`navegacao.esquecer`) e da barra (`barra.esvaziar`). `Confirmacao` é o diálogo de qualquer ação que peça confirmação.

## Cópias de segurança

- Tudo está em `src/regras/copias-de-seguranca.ts`. Uma cópia é um só arquivo, com `feitaEm` e o texto exato de cada JSON da Campanha, também os de formato antigo. Como `gravar_copia` grava o arquivo inteiro ou nada, não existe cópia pela metade. Imagens e pedaços ficam de fora: uma imagem apagada não volta.
- A cópia é feita ao abrir, antes de qualquer mudança, se o texto de algum arquivo for diferente do da última cópia boa. Se falhar, a Campanha abre, e o motivo fica em `consultas.avisoDaAbertura()`.
- Ficam 3 (`LIMITE_DE_COPIAS`). As excedentes saem só depois que a nova está completa: primeiro as danificadas, depois as de número menor. A ordem é a do número, e não a da data, porque o relógio do computador pode voltar.
- `acoes.listarCopias(pasta)` e `acoes.restaurarCopia(pasta, id)` servem também a uma Campanha que não abre. `CopiasDeSeguranca.svelte` as mostra nos dois casos.
- Restaurar grava primeiro `restauracao.json`, com o estado da cópia e o atual. Depois, guarda o estado atual como cópia, repete a restaurada com o número maior (para que não seja a primeira a sair), substitui os arquivos, apaga os que a cópia não tem e, por fim, apaga o registro. Repetir os passos dá no mesmo: se o registro existir ao abrir, a restauração é concluída antes de ler a Campanha. Se as cópias não couberem no disco, ela é desfeita, porque os arquivos ainda não mudaram.
- Um estado que não abre não vira cópia: os arquivos vão, byte a byte, para `copias/anterior-<número>/`.
- Uma cópia com um arquivo que esta versão não conhece é tratada como de uma versão mais nova.
- A exportação deve ignorar a pasta `copias` inteira e só pode ler a Campanha depois de aberta, quando nenhuma restauração está pendente.

## Exportar e importar

- Uma Campanha exportada é um `.zip` com estes arquivos e nenhum outro (só a entrada da pasta `imagens/` também é aceita):
  - `exportacao.json`: `versaoDoFormato` (2; sobe também quando a Campanha ganha um arquivo, para uma versão anterior do app pedir para ser atualizada em vez de o estranhar), `exportadaEm` (ISO 8601), `pacotes` (os necessários, como `{ id, nome }`, nunca o conteúdo deles) e `conteudoProprio` (os itens usados, como em `conteudo-proprio-<sistema>.json`).
  - Os JSON da pasta da Campanha, iguais aos dela. Só `campanha.json` é obrigatório.
  - `imagens/<nome>.<extensão>`: só as que algum item usa, também na Lixeira. Os nomes não podem se repetir nem mudando só as maiúsculas ou a extensão, porque os pedaços dos Mapas usam o nome sem ela.
- Vai como usado o que qualquer texto dos JSON cita, também na Lixeira, e o que o Conteúdo próprio usado cita. Os Pacotes vêm também de `citados`: quem gera um `.zip` por fora deve preenchê-lo, para o app dizer o nome do que falta. `copias/`, `pedacos/` e temporários ficam de fora.
- `src/regras/exportador.ts` espera tudo estar salvo e lê os textos do disco. O `.zip` nasce em um temporário e só no fim substitui o destino.
- `src/regras/leitor-do-exportado.ts` confere o `.zip`, que pode ter sido feito por qualquer programa: caminhos, nomes repetidos, atalhos, arquivos inesperados, até 20.000 entradas, 64 MB por JSON, 20.000 MB no total e compressão de até 200 vezes no que passa de 1 MB. Versão mais nova é recusada; mais antiga é migrada ao abrir. `src-tauri/src/exportacao.rs` repete o que depende dos bytes: entradas sobrepostas, tamanho real, soma de verificação e conteúdo das imagens. As imagens passam aos poucos, sem ficar inteiras na memória.
- `acoes.examinarExportado(origem, pasta?)` não muda nada e devolve o que a tela precisa perguntar. `acoes.importarCampanha(origem, escolhas)` (`src/regras/importador.ts`) confere tudo de novo, extrai as imagens em uma pasta provisória, guarda o Conteúdo próprio e grava os JSON, com `campanha.json` por último. Se algo falhar, o que foi feito é desfeito.
- A Campanha já existe se o `id` dela for o da aberta, de uma recente (só há 10) ou da que está na pasta escolhida. Fora disso, o app não tem como saber. "Substituir" usa o mesmo caminho de restaurar uma cópia: o estado atual fica entre as cópias, e nenhuma imagem é apagada nem sobrescrita. "Criar uma cópia" dá outro `id` e "(cópia)" ao nome.
- Conteúdo próprio de mesmo identificador e dados iguais não é perguntado. Para o diferente, uma só escolha vale para todos os listados (`src/regras/conteudo-recebido.ts`). "Ficar com os dois" dá chaves novas ao que veio e ao que o cita, e troca os links só na Campanha importada.
- Se o app for encerrado à força enquanto importa para uma pasta nova, ela pode ficar com arquivos sem `campanha.json`. Ela não abre como Campanha e precisa ser apagada pelo Mestre. O Conteúdo próprio, gravado antes da Campanha, pode já ter mudado.

## Imagens

- `copiarParaCampanha` (`src/regras/imagens.ts`) copia a imagem escolhida e devolve a referência a guardar no item, como `imagens/<id>.png`. O nome original não é usado, e cada cópia é um arquivo novo.
- A cópia demora: a ação que a usa entra na fila (`naFila`) e lê o item de novo depois dela, porque o Mestre pode tê-lo editado.
- A camada nativa só copia imagens escolhidas no diálogo do sistema desde que o app abriu e confere pelo conteúdo que são PNG, JPEG, WebP ou GIF. A lista está em `extensoesDeImagem` e em `tipo_da_imagem` (`src-tauri/src/imagens.rs`).
- Trocar ou retirar a imagem de um item não apaga o arquivo copiado, que fica sem uso em `imagens/`; só `apagarDeVez` apaga imagens. Dois itens podem usar o mesmo arquivo, como um Personagem e o seu duplicado.
- O protocolo `imagem` entrega à tela só imagens, e só de pastas autorizadas. A CSP o libera em `img-src` e, para ler com `fetch`, em `connect-src`; a resposta só autoriza a origem da página do app (`origem_da_pagina`, em `main.rs`), que muda em desenvolvimento.
- Nos componentes, `CampoDeImagem` escolhe, troca e retira, e `Imagem` mostra, com aviso no lugar se o arquivo sumiu. O JSON mantém a referência: se o arquivo voltar, a imagem volta.

## Mapas

- Um Mapa aceita só PNG e JPEG, de até 16000 px de lado. `criarMapa` lê as dimensões do cabeçalho antes de copiar a imagem; o JSON guarda a referência ao original e as dimensões, já na orientação em que a imagem é vista.
- A tela nunca carrega o original. A camada nativa (`src-tauri/src/pedacos.rs`) o divide em pedaços JPEG de 1024 px, `pedacos/<id da imagem>/<nível>-<coluna>-<linha>.jpg`: o nível 0 tem o tamanho original, e cada nível seguinte, a metade do anterior, até caber em um pedaço. O que era transparente fica branco.
- Os pedaços são derivados e ficam fora das cópias de segurança e devem ficar fora da exportação: ignore a pasta `pedacos` inteira. Eles são refeitos quando faltam, ao abrir o Mapa.
- Gerar os pedaços demora, por isso corre fora da fila de ações. `acoes.prepararMapa(id)` confere se estão completos e, se faltar algum, refaz todos; com `{ refazer: true }`, refaz sem conferir, porque um pedaço pode existir e não abrir; `consultas.preparoDoMapa(id)` diz o andamento. Sair da Campanha ou excluir o Mapa cancela a geração. Corre uma por vez, porque a de um Mapa de 16000 px ocupa mais de 800 MB.
- Os pedaços nascem em `pedacos/<id da imagem>.<processo>.tmp`, e a pasta só recebe o nome definitivo quando está completa. A sobra de uma geração interrompida é apagada na próxima.
- `Enquadramento` (`src/regras/enquadramento.ts`) é o único lugar que converte entre pontos da tela (`posicaoEm`) e posições relativas à imagem (`pontoDe`). O que se guarda é a `Vista`: a posição no meio da tela e o zoom, ou o ajuste à tela.
- `AreaDoMapa.svelte` recebe a roda na área toda, mas o arraste só começa no canvas: um elemento posto por cima dele recebe os próprios cliques. `PintorDoMapa` (`src/interface/pintor-do-mapa.ts`) desenha uma vez por quadro e guarda até 40 pedaços decodificados.
- Os Marcadores (`src/regras/marcador.ts`) ficam dentro do Mapa e guardam a posição relativa, de 0 a 1. `consultas.marcador(id)` acha um em qualquer Mapa. Ícones, cores e Tipos de marcador são listas fechadas: um valor novo entra ali e em `aparencia-do-marcador.ts` (o ícone, também em `Icone.svelte`), e um retirado exige migração.
- `Marcador.links` são os itens ligados fora do texto, na ordem em que foram ligados, sem repetição e sem o próprio Mapa; só `ligarMarcador` e `desligarMarcador` os mudam. Um item que não existe continua na lista. Na barra, tanto eles quanto os links das anotações abrem o resumo.
- Excluir um Marcador é definitivo, com confirmação na tela: ele não vai para a Lixeira.
- `CamadaDeMarcadores.svelte` fica por cima do canvas, fora da escala. No arraste, só a camada muda; no zoom, cada Marcador recebe `Enquadramento.deslocamentoDe`. Se a barra lateral, ao abrir, esconder o Marcador aberto, o Mapa anda o mínimo para ele aparecer. A tecla Tab para em um só Marcador, e as setas passam pelos outros.
- `consultas.marcadores(mapa, { tipos, aberto })` aplica o filtro por Tipo de marcador: sem nenhum Tipo, todos aparecem, e o `aberto` aparece sempre. `CamadaDeMarcadores` mostra só o que a consulta devolve; o que precisar de todos os Marcadores usa `mapa.marcadores`.
- O filtro e os nomes são preferência de vista (`exibicaoDosMarcadores`, em `abrir-marcador.ts`): não vão para o disco e, como o zoom, são lembrados por Mapa até a Campanha fechar. O Marcador na barra lateral continua no Mapa mesmo com o Tipo escondido, e a barra avisa que ele sai ao fechá-la.
- Criar e mover acontecem em um modo (`posicionando`, em `TelaDoMapa.svelte`), em que um clique sem arrastar escolhe o ponto. Fora dele, nenhum gesto cria ou move um Marcador.
- Para mostrar um Marcador a partir de outra tela, use `abrirMarcador` (`src/interface/abrir-marcador.ts`).
- Para conferir a fluidez, os números de referência estão nos comentários das issues 04, 08, 09 e 10.

## Instalador

O instalador serve ao Windows 10 e 11 de 64 bits, instala só para o usuário atual, sem pedir administrador, e não usa a internet: leva o instalador completo do WebView2, que é da Microsoft. É por isso que tem perto de 290 MB.

### Gerar

1. Aumente `version` em `package.json` (`0.1.0` para `0.2.0`, por exemplo). É por ela que o instalador sabe se está atualizando.
2. Rode `npm run build:instalador`.
3. O arquivo sai em `src-tauri/target/release/bundle/nsis/Campaign Organizer_<versão>_x64-setup.exe`. Copie-o de lá para onde for guardar ou para um pendrive. A pasta `target` fica fora do Git.

Gerar precisa de internet. O Tauri consulta o endereço do WebView2 a cada vez e baixa o que faltar em `src-tauri/target/.tauri`: o NSIS e um plugin dele (de `github.com/tauri-apps`) e o WebView2 (de `go.microsoft.com`, perto de 280 MB).

### Instalar

Abra o arquivo e siga as telas. A pasta padrão é `%LOCALAPPDATA%\Campaign Organizer`. Se o computador não tiver o WebView2, ele é instalado antes do app; se essa parte falhar, nada mais é instalado.

O instalador não tem assinatura digital. Se ele chegou por download, o Windows pode mostrar "O Windows protegeu o computador" (SmartScreen): clique em "Mais informações" e em "Executar assim mesmo". Só faça isso com um arquivo que você mesmo gerou.

### Atualizar

Abra o instalador da versão nova por cima da antiga. Tanto "Desinstalar antes de instalar" quanto "Não desinstalar" servem: as Campanhas, o Conteúdo próprio, os Pacotes e as preferências ficam. Se o app estiver aberto, o instalador pede que ele feche, e ele salva o que falta. Se algo não puder ser salvo, o app continua aberto e a instalação para sem mudar nada.

### Desinstalar

Use "Aplicativos e recursos" do Windows. Saem o programa e os atalhos. As Campanhas ficam nas pastas delas, e a Biblioteca, em `%APPDATA%\local.campaign-organizer`; ao instalar de novo, tudo volta a aparecer. Para apagar também esses dados, apague essa pasta e `%LOCALAPPDATA%\local.campaign-organizer` à mão.

### Como é feito

- A configuração está em `bundle`, em `src-tauri/tauri.conf.json`. `active` é `false` para `npm run build` não gerar instalador; `build:instalador` o pede com `--bundles nsis`.
- O NSIS não comprime (`compression`): o WebView2 já vem comprimido, e comprimir de novo economizaria 2 MB e faria toda instalação descompactar 290 MB, mesmo com o WebView2 já presente.
- `src-tauri/instalador.nsh` muda duas coisas do modelo do Tauri: tira do desinstalador a opção de apagar os dados do app, que também apareceria ao atualizar, e fecha o app pela janela em vez de encerrá-lo à força. Ele depende de nomes internos do modelo (`$DeleteAppDataCheckboxState`, `$PassiveMode`, `MUI_UNPAGE_CONFIRM`, a classe de janela `Tauri Window`): ao atualizar o `@tauri-apps/cli` ou o `tauri`, confira de novo o que está em "Atualizar" e "Desinstalar". O script gerado fica em `src-tauri/target/release/nsis/x64/`.

## Sem rede

A CSP em `src-tauri/tauri.conf.json` bloqueia qualquer recurso remoto. Fontes, ícones e imagens precisam acompanhar o app: as fontes vêm dos pacotes `@fontsource-variable`, e os ícones são desenhos próprios em `Icone.svelte`. Em `npm run dev`, o Vite envia a `devCsp` do mesmo arquivo, que só acrescenta o necessário para a recarga automática.

O WebView2 é da Microsoft e, havendo rede, abre conexões próprias com ela (vistas na porta 443), que o app não pede e das quais não depende.
