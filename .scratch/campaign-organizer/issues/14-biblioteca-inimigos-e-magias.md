# 14: Biblioteca: consultar Inimigos e magias

Status: done
Blocked by: 02, 03

Spec: `.scratch/campaign-organizer/spec.md` (histórias 66-68, 73)

## O que construir

O Mestre consulta na Biblioteca alguns Inimigos e magias do SRD em português. O ticket define o formato do Pacote e o valida com um recorte pequeno.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha
- 03: Menu, barra lateral e temas

## Critérios de aceite

- [x] O Pacote tem identificação, versão, livro, data de publicação e itens; cada item tem chave comum, nome em português e em inglês, texto e Referência
- [x] O recorte tem pelo menos 6 Inimigos variados (um conjurador, um com ações lendárias) e 10 magias de níveis diferentes
- [x] A busca acha pelo nome em português ou em inglês, ignorando acentos
- [x] Há filtro por tipo, livro, nível da magia e nível de desafio
- [x] O Conteúdo base não pode ser alterado
- [x] A atribuição do SRD (CC-BY-4.0) aparece no app
- [x] Testes pela interface pública cobrem validação do Pacote, busca e filtros

## Comments

- O SRD não tem descrição para a maioria dos Inimigos. Neles, o campo `texto` fica vazio e o texto do item está nos traços e nas ações; um item sem nenhum texto é recusado. Magias precisam sempre de `texto`.
- Os valores e as páginas foram conferidos com o texto do SRD 5.1 publicado sob CC-BY-4.0 em 27/01/2023, que é a data em `publicadoEm`. Ela é posterior à dos livros de 2014: a issue 17 não pode depender da data para deixar o SRD por último.
- Se dois Pacotes trouxerem o mesmo item, fica o do primeiro Pacote lido, até a issue 17 definir a regra.
- O Manual dos Monstros em português tem erros de conversão (no Dragão Vermelho Adulto, por exemplo, o dano de fogo da mordida e o bônus da cauda diferem do SRD). O recorte segue o SRD.
