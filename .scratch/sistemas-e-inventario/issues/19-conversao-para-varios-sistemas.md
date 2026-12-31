# 19: Ferramenta de conversão para vários Sistemas

Status: done
Blocked by: 12

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 76-78)

## O que construir

A ferramenta que transforma livros em Pacotes passa a aceitar livros de qualquer Sistema.

## Bloqueada por

- 12: Biblioteca, Pacotes e Conteúdo próprio por Sistema

## Critérios de aceite

- [x] Cada livro declara o Sistema, e o Pacote gerado o traz
- [x] Cada Sistema tem o próprio glossário; o do D&D 5e continua valendo
- [x] Os livros de `livros/Novos Livros` estão cadastrados, com idioma, data de publicação e deslocamento de página conferido
- [x] O texto de cada livro foi extraído e a qualidade foi avaliada por amostra: acentos, ordem das colunas e tabelas
- [x] A prévia do Gamemastery Guide foi comparada com o livro, e a decisão de excluí-la ou não está registrada
- [x] Converter de novo um livro do D&D 5e dá o mesmo Pacote
- [x] O guia de conversão foi atualizado, e nada extraído dos livros foi para o Git

## Comments

- **Ids dos Sistemas**, em `ferramentas/conversao/sistemas.ts`: `tormenta-20`, `call-of-cthulhu-7e`, `cyberpunk-red` e `pathfinder-2e`. As issues 20, 36, 52 e 67 devem usar os mesmos no app: é o que libera `conferir`, `juntar` e `relatorio`.
- **Público para a ferramenta**: `itensCitadosNosDados(sistema, dados)` passou a ser comum e usa `camposQueCitam`, que a definição já tinha. `modificador` e `proficienciaPorDesafio` seguem do D&D 5e e só são usados em `suspeitas-do-dnd5e.ts`. As contas de outro Sistema entram em `contasDoSistema`, em `suspeitas.ts`.
- **Glossários novos** criados vazios em `livros/conversao/`; as issues 29, 46, 61 e 79 os preenchem.
- **Livros**: data e fonte, deslocamento, qualidade e problemas de cada um estão em `docs/conversao-dos-livros.md`, "Os outros Sistemas". Nos repetidos, o Keeper Rulebook vence o Investigator's Handbook, e a segunda impressão do Core Rulebook vence os outros de Pathfinder, menos o Bestiary 3.
- **Prévia do Gamemastery Guide**: fora. O livro tem tudo o que ela traz, e vale nas diferenças, listadas no guia.
- **Errata do Cyberpunk Red**: já aplicada no PDF do livro; cadastrada só como apoio.
- **Extração**: `quadrosNaMargem` separa os quadros da margem e tira as orelhas de capítulo. Só os livros que o declaram mudam.
- **D&D 5e**: os 12 Pacotes e os 15 textos refeitos saíram iguais, byte a byte.
- **Para as próximas**: a validação cria uma Campanha do Sistema em memória com a primeira evolução que ele oferece; um Sistema sem nenhuma pede um ajuste em `validacao.ts`.
- **Não conferido**: os Sistemas novos de ponta a ponta, porque ainda não estão no app; as páginas fora da amostra; os erros da ficha de cyberware que a errata cita sem descrever. A separação dos quadros não tem teste automático: foi conferida nas imagens.
