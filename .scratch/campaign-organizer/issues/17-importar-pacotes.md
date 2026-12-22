# 17: Importar Pacotes e usar a versão mais recente

Status: done
Blocked by: 16

Spec: `.scratch/campaign-organizer/spec.md` (histórias 75-77)

## O que construir

O Mestre importa um Pacote de um arquivo. Quando vários livros trazem o mesmo item, só o mais recente aparece.

## Bloqueada por

- 16: Cadastrar e duplicar Conteúdo próprio

## Critérios de aceite

- [x] Pacote inválido é recusado inteiro, com mensagem que aponta o problema
- [x] O item do livro mais recente prevalece em qualquer ordem de importação, e o SRD é sempre o último na prioridade
- [x] Reimportar substitui só os itens daquele Pacote
- [x] Conteúdo próprio nunca é alterado por uma importação
- [x] Testes pela interface pública cobrem cada regra acima com Pacotes pequenos
