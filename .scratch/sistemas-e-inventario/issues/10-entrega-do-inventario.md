# 10: Conferência e entrega do Inventário

Status: done
Blocked by: 07, 08, 09

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 1-33)

## O que construir

A etapa do Inventário está pronta para uso na mesa.

## Bloqueada por

- 07: Vender a um Lojista
- 08: Dividir o dinheiro do grupo
- 09: Abrir a venda por Marcadores, Notas e lista

## Critérios de aceite

- [x] As histórias 1 a 33 foram percorridas no aplicativo rodando no Windows, a 1024 px e nos dois temas
- [x] Uma cópia da campanha de Strahd da versão anterior abre sem perda de itens e moedas
- [x] O README explica o que for novo para quem usa o aplicativo
- [x] Testes e verificações passam, e o instalador é gerado com a nova versão

## Comments

A versão 0.3.0 fecha a etapa do Inventário. Conferida no app rodando no Windows, com a camada nativa de verdade, os 12 Pacotes e uma cópia da Campanha de Strahd, em uma compilação com outro identificador, para não tocar nos dados de quem usa o app. O instalador foi gerado, mas não instalado.

**Da 0.2.0 para a 0.3.0.** O arquivo de Personagens está no formato da 0.2.0 e recebeu, pelo código daquela versão, PCs e NPCs com itens e moedas. Depois de migrar, fechar e abrir de novo, os 129 Personagens, 57 linhas de itens (186 unidades), 708 moedas, 3 escolhas e 3 Valores fixados eram os mesmos. Abrir faz uma cópia de segurança e só grava o formato novo na primeira mudança. Restaurar essa cópia devolve o arquivo antigo igual, e migrar de novo dá o mesmo resultado. A 0.2.0 recusa a Campanha já usada, com a mensagem de versão mais nova.

| Histórias | Conferido a 1024 px, no tema claro e no escuro | Resultado |
| --- | --- | --- |
| 1 a 10 | Itens e moedas de PC e NPC, simples ou completa, CA, carga e "Citado em" | Passou |
| 11 a 15 | Inventário do grupo e divisão do dinheiro | Passou |
| 16 a 22 | À venda, preços, ajuste, sem limite e dinheiro controlado | Passou |
| 23 | Marcador em Mapa com imagem, Nota e lista | Passou |
| 24 a 28 | Comprar e vender, com troco, falta de dinheiro, valor zero e dezenas de itens | Passou |
| 29 a 33 | Dar, saquear, passar parte e desfazer | Passou |

- Também passaram, nos dois temas: criação guiada com equipamento, duplicar Personagem, busca, resumo no Combate e os diálogos de comprar, vender, transferir e dividir só pelo teclado. Em um tema só: exportar, importar como cópia, restaurar com itens À venda e criar Campanha.
- Entre um Personagem e o grupo são dois arquivos, e quem recebe é gravado primeiro. Ao encerrar o app à força entre os dois, em uma Transferência, o que passava ficou nos dois lados. Em uma compra do grupo, o item ficou nos dois, e o dinheiro saiu do grupo sem chegar ao Lojista, como já dizia a issue 06: nenhum item some, mas o Mestre acerta as moedas à mão. A queda na venda não foi provocada. Sobra um arquivo `.tmp` na pasta da Campanha, que não atrapalha a abertura.
- Corrigido: o preço de um item podia quebrar no meio, entre duas linhas, nos diálogos de comprar e vender.
- A code-review não achou erro no código. No README, corrigiu termos fora do glossário, o alcance do ajuste geral, o que "Tudo" deixa de fora e a explicação de "Vender…".
- O executável continua a se dizer 0.1.0 nas propriedades do Windows, como nas versões anteriores, porque esse número vem do `Cargo.toml`. O instalador diz 0.3.0.

Não conferido: um leitor de tela, o instalador em uso e importar por cima de uma Campanha existente ("Substituir").
