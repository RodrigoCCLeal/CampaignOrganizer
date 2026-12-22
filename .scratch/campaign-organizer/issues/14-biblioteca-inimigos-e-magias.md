# 14: Biblioteca: consultar Inimigos e magias

Status: ready-for-agent
Blocked by: 02, 03

Spec: `.scratch/campaign-organizer/spec.md` (histórias 66-68, 73)

## O que construir

O Mestre consulta na Biblioteca alguns Inimigos e magias do SRD em português. O ticket define o formato do Pacote e o valida com um recorte pequeno.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha
- 03: Menu, barra lateral e temas

## Critérios de aceite

- [ ] O Pacote tem identificação, versão, livro, data de publicação e itens; cada item tem chave comum, nome em português e em inglês, texto e Referência
- [ ] O recorte tem pelo menos 6 Inimigos variados (um conjurador, um com ações lendárias) e 10 magias de níveis diferentes
- [ ] A busca acha pelo nome em português ou em inglês, ignorando acentos
- [ ] Há filtro por tipo, livro, nível da magia e nível de desafio
- [ ] O Conteúdo base não pode ser alterado
- [ ] A atribuição do SRD (CC-BY-4.0) aparece no app
- [ ] Testes pela interface pública cobrem validação do Pacote, busca e filtros
