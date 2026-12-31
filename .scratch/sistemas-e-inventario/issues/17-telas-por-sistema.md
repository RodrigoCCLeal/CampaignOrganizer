# 17: Telas conforme o Sistema da Campanha

Status: done
Blocked by: 12, 13, 14, 15, 16

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 38, 39)

## O que construir

O aplicativo escolhe as telas de Ficha, criação, cadastro e Combate, e os nomes que aparecem nelas, pelo Sistema da Campanha.

## Bloqueada por

- 12: Biblioteca, Pacotes e Conteúdo próprio por Sistema
- 13: Ficha completa, criação e evolução por Sistema
- 14: Ficha simples, estado, condições e descanso por Sistema
- 15: Moedas, carga e preços por Sistema
- 16: Encontros, Combate e rolagens por Sistema

## Critérios de aceite

- [x] As telas próprias do D&D 5e estão separadas das peças comuns
- [x] Campos, rolagens, resumos e barra lateral podem ser usados por qualquer Sistema
- [x] Os rótulos que mudam de um Sistema para outro vêm dele
- [x] As telas do D&D 5e foram percorridas no aplicativo, sem diferença

## Comments

As telas do D&D 5e estão em `src/interface/sistemas/dnd5e/`. `sistemas.ts`, na interface, diz quais são as de cada Sistema; `Estrutura.svelte` as escolhe pelo da Campanha aberta, e as peças comuns as recebem por `obterTelas()` (`telas-do-sistema.ts`). Os nomes que mudam vêm da `DefinicaoDeSistema`, por consultas, com as mesmas palavras no D&D 5e.

- O cadastro da Biblioteca não ganhou telas: os formulários já vinham do Sistema.
- "Evolução dos PCs" só aparece se o Sistema tiver mais de uma. No D&D 5e, tem duas.
- Ao trocar de uma Campanha para outra sem fechar, os observadores agora são avisados uma vez, com tudo já trocado. Resolve o caso anotado na issue 16, com teste.
- Para a issue 18: `aceitaVantagem` continua com esse nome em `RolagemPreparada` (mudá-lo mudaria dois testes), e `contaNoMultiplicador` continua no arquivo comum dos Encontros.
- Para as issues dos Sistemas:
  - Cada um acrescenta `sistemas/<sistema>/telas.ts` e uma linha em `sistemas.ts`. O que ele não tem é `null` e não aparece.
  - Continuam fixos "Moeda do valor final", "Cada tipo de moeda…" ao dividir e "Quem vende não pode guardar tantas moedas."; confira com um Sistema de moeda única. A mensagem que recusa uma evolução ainda diz "por XP ou por marco".
- Testes existentes: nenhum mudou. Há cinco novos, em `testes/regras/telas-por-sistema.test.ts`.
- As telas comuns foram abertas no navegador com um segundo Sistema temporário, sem carga, modos de rolar, dificuldade, XP nem ordem rolada: nada quebrou, e nenhuma palavra do D&D 5e veio do comum.

Conferido no aplicativo compilado para Windows, com a camada nativa de verdade e um identificador próprio, separado do instalado: criação guiada, subida de nível, Fichas, descansos, Inventário e Lojista, Encontros, Combate, cadastro, e uma cópia da campanha de Strahd com os Pacotes dos livros, gravando, fechando e reabrindo. A 1024 px e nos dois temas, 662 telas e 154 arquivos gravados são idênticos aos da versão anterior, compilada do mesmo modo. No navegador, com a camada nativa simulada, 277 telas por tema também. O pacote da interface tem o mesmo tamanho (930 kB), e o aplicativo abre no mesmo tempo.

Não conferido: os diálogos de arquivo do Windows, que esta issue não toca, e um laptop com Celeron.
