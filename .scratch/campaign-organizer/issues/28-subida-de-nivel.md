# 28: Subida de nível

Status: done
Blocked by: 22, 27

Spec: `.scratch/campaign-organizer/spec.md` (histórias 30, 32, 33)

## O que construir

O Mestre sobe um Personagem de nível respondendo só às escolhas daquele nível.

## Bloqueada por

- 22: Valor fixado
- 27: Criação guiada de Ficha completa

## Critérios de aceite

- [x] Só aparecem as escolhas do novo nível
- [x] Os PV usam a média ou um valor digitado
- [x] Valores fixados permanecem
- [x] O que mudou é mostrado antes de confirmar
- [x] Testes pela interface pública cobrem níveis com e sem escolhas e a permanência do Valor fixado

## Comments

Decisões da implementação:

- **Onde fica**: o botão "Subir de nível", na Ficha completa, abre uma tela no lugar dela, e não um diálogo, para dar para consultar subclasses e magias na barra lateral. Nada vai para a Ficha até confirmar.
- **PV**: a média ou o que o dado deu, digitado ou rolado no app, sem a Constituição. O valor é guardado por classe e nível em `pvDigitados`, e `personagens.json` passou à versão 14; as Fichas existentes continuam na média. Para corrigir um valor já confirmado, volte o Nível na Ficha e suba de novo.
- **Quem está ferido (decisão nossa, que o usuário pode rever)**: só os PV máximos aumentam; os atuais ficam como estavam.
- **Só as do nível**: o que já faltava antes continua pendente na Ficha e é só lembrado. O que faltar do novo nível, também por não haver opção na Biblioteca, vira pendência.
- **Magias**: são pedidas só as que o nível acrescenta aos limites, da lista da classe e já com o círculo novo. Trocar uma conhecida, preparar ou pegar de outra lista se faz na Ficha.
- **Valores fixados**: permanecem, e a prévia diz o que o cálculo passaria a dar.
- **Campo Nível da Ficha**: continua mudando o nível direto, com a média ou o que já estava guardado.
