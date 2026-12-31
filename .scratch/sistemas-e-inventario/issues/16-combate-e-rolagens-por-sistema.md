# 16: Encontros, Combate e rolagens por Sistema

Status: done
Blocked by: 11

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35)

## O que construir

A condução do Combate, com turnos, participantes e desfazer, fica comum. Ordem dos turnos, dano, morte, dificuldade, recompensas e rolagens vêm do Sistema.

## Bloqueada por

- 11: Divisão entre o comum e o Sistema

## Critérios de aceite

- [x] Um Combate em andamento, gravado antes da mudança, é retomado
- [x] Rolagens digitadas e roladas continuam disponíveis em todos os pontos
- [x] Dificuldade e XP do D&D 5e continuam iguais
- [x] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela

## Comments

A condução do Combate, os Encontros e o ato de rolar usam só a `DefinicaoDeSistema`, em `rolagens`, `encontro` e `combate`. O que é do D&D 5e está em `sistemas/dnd5e/`: dano, condições, concentração, morte, lembretes, dificuldade, XP e as rolagens da Ficha e do Inimigo. Os formatos gravados não mudaram nem subiram de versão.

- De cada Participante, o Sistema tem uma `Luta`, que a condução guarda sem olhar. As ações dele ficam na mesma lista das comuns, e por isso o desfazer é um só.
- `CombateDoDnd5e` cumpre as ações do Combate que só o D&D 5e tem. Em uma Campanha de outro Sistema, recusa-as e não muda nada.
- `combate.json` é lido depois de conhecer o Sistema da Campanha. Em uma pasta sem `campanha.json` legível, as ações do Sistema não são conferidas, como as Fichas e o Inventário. Só a mensagem pode mudar; a Campanha não abre e nada é alterado.
- Para a issue 17: são do D&D 5e, mas ainda em nomes comuns ou fixos na tela, "Vantagem", "Desvantagem" e "Próximas rolagens de d20", `RolagemPreparada.aceitaVantagem`, a dificuldade em `TelaDoEncontro`, os PV, a reação, a concentração e a morte em `CombateEmAndamento`, e o XP em `EncerrarCombate`. "Rolar as que faltam, menos PCs" supõe que os PCs digitam e que a ordem é rolada. `contaNoMultiplicador` é da dificuldade do D&D 5e, mas está no arquivo comum dos Encontros.
- Para a issue 18: `index.ts` ainda importa as classes e os tipos do D&D 5e. `encerrarCombate(xp)` é uma ação comum que entrega o XP ao D&D 5e; em outro Sistema, com XP, é recusada, e sem XP, encerra.
- Para as issues dos Sistemas:
  - `EncontroNoSistema`, `ParticipanteNoSistema`, `LembreteNoSistema` e `ModoDaRolagem` viram a união dos tipos de cada um.
  - `ordem.vemAntes` compara só os números. Se o desempate depender de quem é, como no Pathfinder, falta dar-lhe o Participante. A escolha de outra perícia para a ordem também não existe.
  - Um dado que explode, no Cyberpunk, pode pedir um segundo campo ao digitar, e hoje os campos são conhecidos antes. O alvo do teste, para os graus de sucesso do Call of Cthulhu, não está em `RolagemPronta`.
  - Ao trocar de uma Campanha para outra de Sistema diferente, sem fechar, os observadores são avisados enquanto as coleções são trocadas uma a uma. Quem consultar o Combate nesse instante o verá com o Sistema novo e a luta antiga. A tela só consulta depois. Com um só Sistema não acontece; confira ao acrescentar o segundo.
- Testes existentes: nenhum mudou. Não há teste novo, porque nada se comporta de outra forma.
- A separação foi conferida com um segundo Sistema em um teste temporário, apagado antes do commit: rolagem de d100 com dado de bônus e um d10 que explode, ordem pela DES sem rolar, ferimentos próprios, sem dificuldade nem XP, com desfazer, reabrir, troca com uma Campanha de D&D 5e e recusa do Combate de um Sistema no outro.

Comparado com a versão anterior, com os Pacotes dos livros: todos os Inimigos em Encontros com grupos variados e mais 700 Encontros sorteados; 66 Combates do começo ao fim, com cerca de 8.500 operações, reabertos no meio; cerca de 470 mil preparos e rolagens de Inimigos e Fichas, roladas e digitadas; arquivos das versões 1 a 6, 200 danificados, exportar, importar e restaurar; e a campanha de Strahd, com os 197 Encontros postos em Combate. Tudo igual, também o texto gravado. No navegador, com a camada nativa simulada e a 1024 px, 44 telas são idênticas nos dois temas. Não conferido: o app no Windows com a camada nativa de verdade e um laptop com Celeron.
