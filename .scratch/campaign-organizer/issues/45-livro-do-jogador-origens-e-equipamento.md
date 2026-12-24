# 45: Conteúdo: Livro do Jogador, origens e equipamento

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Raças, sub-raças, antecedentes, talentos e equipamentos do Livro do Jogador entram na Biblioteca, com Efeitos.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 298 itens: 9 raças, 6 sub-raças, 18 antecedentes, 42 talentos e 223 equipamentos. O Pacote do Livro do Jogador tem agora 315.
- Amostra: 30 itens conferidos campo a campo com a imagem da página, sem erro. As tabelas de armas, armaduras, equipamento, ferramentas e montarias também foram comparadas inteiras com a imagem.
- Lista: raças comparadas com o sumário; antecedentes e talentos, que o sumário não detalha, com os títulos dos capítulos; equipamento, com a contagem das linhas de cada tabela.

Convenções para as próximas issues de conteúdo:

- **Variantes são itens próprios e completos.** O humano variante é uma raça, e não uma sub-raça, porque os traços dele substituem os do humano. A variante de um antecedente repete o que não muda do original.
- **Chave:** o nome em inglês do original, mesmo onde a tradução confunde. Onde o SRD do app já tem o item, vale a chave dele.
- **Efeitos:** só o que vale sempre. O que depende da situação fica só no texto, como o bônus na CA com duas armas. Idioma e valor passivo também, porque não há Efeito para eles.
- **Talento que depende da classe escolhida:** uma escolha de classe, e dentro de cada opção a escolha das magias dela, com o atributo certo.
- **Ferramentas:** cada uma é um equipamento da categoria `ferramenta`, mesmo os dois tipos de veículo, para as proficiências terem o que citar.
- **Tabelas de rolagem** (traços, ideais): um título como `d8: Nome` e uma lista numerada.
- **O que o formato não tem vai no texto:** deslocamento e carga de montarias, velocidade de barcos, capacidade de recipientes.
- **Fora do app:** estilo de vida, comida, serviços, mercadorias e bugigangas, que não são equipamento de um Personagem.
- **Erro do livro** só é corrigido em `correcoes.json`, com o motivo, quando o SRD 5.1 ou o próprio livro mostra que é engano de tradução ou de conversão de medida. São 27 correções desta issue. O Kit de Refeição não está na tabela do livro: ficou sem preço e sem peso.
- **Citações pendentes:** três magias de raças e as classes conjuradoras citadas por talentos só existirão com as issues 46 a 49. Até lá, essas escolhas têm poucas opções ou nenhuma.

Scripts, em `livros/conversao/` (fora do Git):

- `comum.py`: ler o livro já corrigido, separar seções e traços, juntar linhas, montar itens e Efeitos, acrescentar esperados e gravar nos lotes sem apagar os outros. Exemplos de uso: `livro-do-jogador/origens.py` e `equipamento.py`.
- `python ver.py <livro> <de> [ate]`: mostra o texto das páginas. `python mostrar.py <livro> <tipos> [chaves]`: mostra os itens escritos, para reler.
- `python lotes_todos.py <livro> conferir|concluir`: passa por todos os lotes.
- `node livros/conversao/importar.mjs [livro]`, na raiz: importa os Pacotes prontos pelo código do app, em memória, e põe cada raça, antecedente, talento e equipamento em uma Ficha.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 9 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Alerta (167): vale para qualquer atacante que você não veja (E).
- Adepto Marcial (167): o dado ganho é sempre um d6 (E).
- Especialista em Besta (169): a errata tirou “carregada” (E).
- Especialista em Briga (169): falta a proficiência com armas improvisadas (E).
- Explorador de Cavernas (169): último benefício trocado pela errata (E).
- Imobilizador (169): a vantagem é contra quem você agarrou (T).
- Maestria em Arma de Haste (170): a errata incluiu a lança (E).
- Maestria em Arma de Haste (170): a errata incluiu a lança (E).
- Mestre de Escudo (171): só vale para efeitos que tenham apenas você como alvo (T).
