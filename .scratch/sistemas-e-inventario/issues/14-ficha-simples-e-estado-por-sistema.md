# 14: Ficha simples, estado, condições e descanso por Sistema

Status: done
Blocked by: 11

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35)

## O que construir

O formato do Inimigo, a Ficha simples, os PV, as condições e os descansos passam a pertencer ao D&D 5e.

## Bloqueada por

- 11: Divisão entre o comum e o Sistema

## Critérios de aceite

- [x] Criar NPC a partir de Inimigo continua igual
- [x] Dano, cura, condições e descansos continuam iguais nas duas Fichas
- [x] Personagens já gravados abrem sem mudança
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

A Ficha simples, o Inimigo, o estado, o dano, os usos, as condições, os descansos, a concentração e os testes contra a morte estão em `src/regras/sistemas/dnd5e/`. O Personagem guarda a Ficha simples como um `object` e usa só `DefinicaoDeSistema.fichaSimples`: conferir, migrar, dizer os links, resumir, dar uma do zero e copiar um Inimigo. A versão de `personagens.json` continua 18.

- `AcoesDoDnd5e` e `ConsultasDoDnd5e` agora juntam três partes (`acoes-e-consultas.ts`), cumpridas por `FichasCompletas`, `FichasSimples` e `FichasEmUso`. A última tem o que vale nas duas Fichas: estado, dano, cura, condições, descansos e `consultas.ficha`.
- Em uma pasta sem `campanha.json` legível, o conteúdo da Ficha simples também não é conferido, como já era com a completa desde a 13. Só a mensagem muda; a Campanha não abre e nada é alterado.
- `deslocamento.ts` foi junto, porque só o Inimigo, a raça e a Ficha do D&D 5e o usam.
- Para a issue 16: o Combate importa direto do D&D 5e o estado, o dano, a concentração, os testes contra a morte e os tipos de `fichas-em-uso.ts`, e recebe a Ficha simples de um NPC por `fichaSimplesDe`. `Personagens.rolagem` e `danos` ainda usam as Fichas do D&D 5e.
- Para a issue 18: os nomes de condições, descansos e tipos de dano ainda estão em `dnd5e.ts`, e `index.ts` importa as três classes.
- Nenhum teste existente mudou. A separação foi conferida com um segundo Sistema em um teste temporário, apagado antes do commit: criar, copiar, resumir, links, migrar, Lixeira, duplicar e recusar as ações do D&D 5e.

Comparado com a versão anterior, com os Pacotes dos livros: NPCs de todos os Inimigos, alterar, duplicar e trocar de Ficha, 60 Personagens com cada condição e nível de exaustão, 2400 mudanças de estado sorteadas, descansos, 12 Combates com desfazer e reabertura, arquivos das versões 1 a 18, também danificados, e a campanha de Strahd. Tudo igual, também o texto gravado, menos a mensagem citada acima. No navegador, com a camada nativa simulada e a 1024 px, 31 telas de Ficha, criação de NPC, descanso, Encontro, Combate e barra lateral são idênticas nos dois temas. Não conferido: o app no Windows com a camada nativa de verdade e um laptop com Celeron.
