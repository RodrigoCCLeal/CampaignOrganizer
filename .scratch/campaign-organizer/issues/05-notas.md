# 05: Notas com imagem e etiquetas

Status: ready-for-agent
Blocked by: 02, 03

Spec: `.scratch/campaign-organizer/spec.md` (histórias 59, 60)

## O que construir

O Mestre cria, edita e lista Notas com título, texto simples, imagem e etiquetas.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha
- 03: Menu, barra lateral e temas

## Critérios de aceite

- [ ] Notas podem ser criadas, editadas e reabertas com o mesmo conteúdo
- [ ] A lista filtra por etiqueta
- [ ] A imagem escolhida é copiada para a pasta da Campanha, e o JSON guarda só a referência relativa, com `/` e nome válido em Windows e Ubuntu
- [ ] Uma imagem que sumiu da pasta é indicada sem impedir a abertura da Nota
- [ ] Testes pela interface pública cobrem criação, edição, filtro e referência de imagem
