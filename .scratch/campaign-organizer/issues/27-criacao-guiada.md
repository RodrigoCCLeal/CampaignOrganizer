# 27: Criação guiada de Ficha completa

Status: done
Blocked by: 23, 24

Spec: `.scratch/campaign-organizer/spec.md` (histórias 21-24, 35)

## O que construir

O Mestre cria uma Ficha completa passo a passo, em qualquer nível, podendo pular etapas.

## Bloqueada por

- 23: Inventário, equipamento e sintonização
- 24: Magias na Ficha

## Critérios de aceite

- [x] Os passos são raça, classe, atributos, antecedente, perícias, equipamento e magias
- [x] Atributos podem ser digitados, vir do conjunto padrão ou da compra de pontos
- [x] Criar em nível alto apresenta todas as escolhas até ele, inclusive talentos e subclasse
- [x] Etapas puladas ficam como escolhas pendentes, acessíveis pela Ficha
- [x] Testes pela interface pública cobrem criação no nível 1 e no 5, pendências e os três métodos de atributos

## Comments

Decisões da implementação:

- **Passos**: a criação guiada é outra vista das escolhas que a Ficha já guarda. Cada escolha vale na hora, e pular só a deixa pendente. A Ficha mostra as pendências por passo, com um botão que abre o passo certo. O nível é escolhido junto com a classe.
- **Onde fica cada escolha**: perícias e magias no passo delas, venham de onde vierem; o resto, inclusive subclasse, aumentos e talentos, no passo de quem dá a escolha, na ordem dos níveis.
- **Atributos**: o método não é guardado. Trocar de método não muda os valores; os que não cabem nele são apontados.
- **Equipamento inicial**: fica pendente até ser recebido ou dispensado. O recebido vira linhas comuns do inventário, sem equipar. O que o texto deixa à escolha, como "uma arma marcial", o Mestre acrescenta. Em nível alto, é o mesmo do 1º: as regras opcionais do Guia do Mestre para isso não foram incluídas.
- **Arquivo**: `personagens.json` passou à versão 12, com `equipamentosRecebidos`. Uma Ficha antiga que já tinha itens ou moedas não passa a dever o equipamento inicial.
