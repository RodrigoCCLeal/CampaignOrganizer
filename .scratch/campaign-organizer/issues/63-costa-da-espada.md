# 63: Conteúdo: Costa da Espada, com OCR

Status: ready-for-agent
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As opções de personagem e magias do Guia da Costa da Espada entram na Biblioteca. O livro é só imagem e precisa de OCR.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [ ] O OCR roda neste computador, sem enviar as páginas a serviços externos
- [ ] O texto reconhecido foi revisado antes da conversão
- [ ] O Pacote passa na validação do app e é importado sem erros
- [ ] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [ ] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [ ] A lista de itens foi comparada com o índice do livro, sem faltas
- [ ] Nada extraído do livro foi para o Git
