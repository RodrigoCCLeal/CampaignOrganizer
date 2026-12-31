# 13: Ficha completa, criação e evolução por Sistema

Status: done
Blocked by: 11

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35)

## O que construir

Cálculo da Ficha completa, criação guiada, subida de nível e XP passam a pertencer ao D&D 5e, e não ao comum.

## Bloqueada por

- 11: Divisão entre o comum e o Sistema

## Critérios de aceite

- [x] O Personagem comum guarda a Ficha sem conhecer o conteúdo dela
- [x] Valor fixado e origem das parcelas continuam disponíveis a qualquer Sistema
- [x] Personagens já gravados abrem sem mudança
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

A Ficha completa, com classes, magias, criação guiada, subida de nível e XP, está em `src/regras/sistemas/dnd5e/`. O Personagem a guarda como um `object` e usa só `DefinicaoDeSistema.fichaCompleta`: conferir, migrar, dizer os links, resumir e tirar ou devolver o que ela guarda de uma linha do Inventário. A versão de `personagens.json` continua 18.

- As ações e consultas são de cada Sistema: `Acoes` e `Consultas` estendem `AcoesDoDnd5e` e `ConsultasDoDnd5e`, cumpridas por `FichasCompletas`. Em uma Campanha de outro Sistema, elas recusam ou não acham nada. Um segundo Sistema acrescenta as suas, com outros nomes onde os tipos forem diferentes.
- O Valor fixado e a soma das parcelas são comuns (`valor-fixado.ts` e `valor-da-ficha.ts`); quais valores existem, cada Sistema diz em `ValoresFixaveis`.
- `Personagem.xp` e o limite dele continuam no comum, porque são o que o arquivo guarda. O que o total quer dizer é do Sistema.
- Só um caso muda: em uma pasta sem `campanha.json` legível não se sabe o Sistema, e o conteúdo da Ficha completa não é conferido. Se ela também estiver inválida, a mensagem passa a ser a da Campanha que falta, e não a do arquivo danificado. Nos dois casos a Campanha não abre e nada é alterado.
- Para as issues 14 e 16: estado, descansos e rolagens da Ficha completa ainda estão em `personagens.ts`, que chega a ela por `FichasEmUso`.
- Para a issue 15: `valor-fixado.ts` ainda tem `DESARMADO`, do D&D 5e, porque `inventario.ts` recusa esse nome como `id` de uma linha.
- Para a issue 16: `descricao-do-encontro.ts` recebe o nível de cada PC por `nivelDe`.
- Para a issue 18: `index.ts` importa `FichasCompletas`, e `personagens.ts`, os tipos dela.
- Em quatro arquivos de teste mudou só o acesso à Ficha guardada, que agora é opaca (`fichaGuardadaDe`). Nenhum resultado esperado mudou.
- A separação entre Sistemas (abrir, migrar, links, resumo, linhas do Inventário, Lixeira, cópias, exportar e importar) foi conferida com um Sistema e um teste temporários, apagados antes do commit.

Comparado com a versão anterior, com os Pacotes dos livros: 84 Fichas de todas as classes em 6 níveis, 5748 ações, arquivos das versões 1 a 18 e a campanha de Strahd inteira, tudo igual, também o texto gravado. No navegador, com a camada nativa simulada e a 1024 px, as telas de Ficha, criação guiada, subida de nível, XP e Encontro são idênticas; a de Encontro só foi vista no tema escuro. Não conferido: o app no Windows com a camada nativa de verdade, um laptop com Celeron e, na tela, o resumo do Personagem na barra lateral, de que só os dados foram comparados.
