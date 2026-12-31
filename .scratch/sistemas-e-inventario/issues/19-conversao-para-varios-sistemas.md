# 19: Ferramenta de conversão para vários Sistemas

Status: ready-for-agent
Blocked by: 12

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 76-78)

## O que construir

A ferramenta que transforma livros em Pacotes passa a aceitar livros de qualquer Sistema.

## Bloqueada por

- 12: Biblioteca, Pacotes e Conteúdo próprio por Sistema

## Critérios de aceite

- [ ] Cada livro declara o Sistema, e o Pacote gerado o traz
- [ ] Cada Sistema tem o próprio glossário; o do D&D 5e continua valendo
- [ ] Os livros de `livros/Novos Livros` estão cadastrados, com idioma, data de publicação e deslocamento de página conferido
- [ ] O texto de cada livro foi extraído e a qualidade foi avaliada por amostra: acentos, ordem das colunas e tabelas
- [ ] A prévia do Gamemastery Guide foi comparada com o livro, e a decisão de excluí-la ou não está registrada
- [ ] Converter de novo um livro do D&D 5e dá o mesmo Pacote
- [ ] O guia de conversão foi atualizado, e nada extraído dos livros foi para o Git
