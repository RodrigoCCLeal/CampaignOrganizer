# 19: Links para Inimigos e outros itens da Biblioteca

Status: done
Blocked by: 11, 14

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O Mestre liga Marcadores e textos a Inimigos e outros itens da Biblioteca e lê o resumo deles na barra lateral.

## Bloqueada por

- 11: Links do Marcador com resumo na barra lateral
- 14: Biblioteca: consultar Inimigos e magias

## Critérios de aceite

- [x] `@` e os links do Marcador também encontram itens da Biblioteca
- [x] O resumo do Inimigo mostra CA, PV, deslocamento e ações
- [x] Um item ausente aparece como ausente, com o nome do Pacote que o contém, sem impedir a abertura da Campanha
- [x] Testes pela interface pública cobrem o link e o item ausente

## Comments

### Decisões

- Um link para a Biblioteca guarda só `<tipo>:<chave>`. O que se sabe do item (nome e Pacote que vale) fica na lista `citados` do mesmo arquivo, gravada junto com o link: `notas.json` passou à versão 4, `personagens.json` e `mapas.json` à 5.
- Um item ausente aparece como "Goblin (ausente: Pacote “Livro dos Monstros”)" ou, se era Conteúdo próprio, "Chefe (ausente: Conteúdo próprio)", com a explicação ao passar o mouse. Ele não é riscado, como o excluído, e volta a funcionar sozinho.
- `citados` é regravada quando a Biblioteca muda e ao abrir a Campanha, se o nome ou o Pacote for outro. Se a lista estiver malformada, o arquivo é dado como danificado, como qualquer outro campo.
- Nas sugestões, os itens da Campanha vêm primeiro, e a Biblioteca tem 3 dos 8 lugares garantidos quando a busca acha algo nela.
- Classes e subclasses mostram na barra só os nomes das características; o texto está na tela completa.
- Colar em outra Campanha continua levando só o texto, também dos links para a Biblioteca.

### Medição do `@`

No executável, com 60 Notas e um Pacote sintético de 3.001 itens, da tecla ao quadro seguinte: 4 a 6 ms digitando `@troll das c` e 2 a 4 ms em texto comum. Com o processador 6 vezes mais lento, simulado, 11 a 81 ms e 6 a 65 ms.
