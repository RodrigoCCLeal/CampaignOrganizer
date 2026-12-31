# 12: Biblioteca, Pacotes e Conteúdo próprio por Sistema

Status: done
Blocked by: 11

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35, 36)

## O que construir

A Biblioteca deixa de conhecer só o D&D 5e: tipos de item, validação, cadastro e Efeitos vêm do Sistema.

## Bloqueada por

- 11: Divisão entre o comum e o Sistema

## Critérios de aceite

- [x] Cada Campanha mostra só a Biblioteca e o Conteúdo próprio do seu Sistema
- [x] Um Pacote é validado pelas regras do Sistema que declara, e um de Sistema desconhecido é recusado com uma mensagem que diz isso
- [x] Pacotes e Conteúdo próprio já gravados continuam valendo, com os mesmos identificadores
- [x] Testes pela interface pública cobrem o Pacote de Sistema desconhecido
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

Cada Sistema diz os seus tipos de item, a validação, o cadastro e o que mostrar em `DefinicaoDeSistema.biblioteca`. `Bibliotecas` tem uma Biblioteca por Sistema e dá a da Campanha aberta. Nenhum arquivo, formato ou identificador mudou.

- Sem Campanha aberta, a tela mostra a Biblioteca do primeiro Sistema da lista, o D&D 5e, como antes.
- Um Pacote com o `id` de um de outro Sistema é recusado: os dois teriam o mesmo arquivo, e um apagaria o outro. Vale também se o que está em disco não pôde ser carregado.
- `chaveNaBiblioteca`, exportada para a tela, olha só a forma `tipo:chave`: de um tipo que não existe, dá a chave, e não mais `null`. A tela só a usa com itens da Biblioteca.
- A separação entre Sistemas (listas, busca, links, filtros, Conteúdo próprio, nomes de ausentes, colisões, exportar e importar) foi conferida com um Sistema e testes temporários, apagados antes do commit. Os testes permanentes disso entram com o Tormenta 20. Os que ficaram cobrem o Pacote de Sistema desconhecido.
- Para as issues 13 a 16: os módulos de Ficha, Encontro, Combate e Inventário recebem os itens de `bibliotecaDasFichas` (`sistemas/dnd5e/biblioteca-da-ficha.ts`), vazia em outro Sistema, e usam `ItemDoDnd5e`. `index.ts` ainda a importa direto. `classe`, `magia`, `equipamento`, `inimigo`, `efeitos` e os módulos de características continuam em `src/regras/`, porque essas issues os usam.
- Para a issue 17: `TelaDaBiblioteca` começa o cadastro em "Inimigo", que pode não existir em outro Sistema.
- Para a issue 18: `sistemas.ts` importa também o tipo `TipoDoDnd5e`, e `index.ts`, `bibliotecaDasFichas` e `itensCitadosNosDados`.
- Para a issue 19: `itensCitadosNosDados`, usada pela conversão, ainda é só do D&D 5e.
- Para o segundo Sistema: ao abrir, o app carrega os Pacotes de todos. A mensagem de um Pacote importado não diz que ele é de um Sistema diferente do da Campanha aberta, nem a do Conteúdo próprio danificado diz de qual é.
- A code-review achou dois erros, corrigidos com testes: a Ficha completa aceitava identificadores de tipos que não existem, e um Pacote de outro Sistema que não pôde ser lido ainda podia ser substituído.

Comparado com a versão anterior, com os 12 Pacotes dos livros (2291 itens): resultados iguais, fora `chaveNaBiblioteca`, e o mesmo tempo de abertura, cerca de 118 ms. No navegador, com a camada nativa simulada, a 1024 px e nos dois temas, 32 telas idênticas; só muda a mensagem do Sistema desconhecido. Não conferido: o app no Windows com a camada nativa de verdade, e um laptop com Celeron.
