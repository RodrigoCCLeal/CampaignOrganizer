# 18: Ficha simples e NPC criado a partir de Inimigo

Status: done
Blocked by: 06, 14

Spec: `.scratch/campaign-organizer/spec.md` (histórias 17-19)

## O que construir

O Mestre dá a um NPC uma Ficha simples, do zero ou copiada de um Inimigo, e acompanha PV e condições.

## Bloqueada por

- 06: Personagens: PC e NPC com imagem e anotações
- 14: Biblioteca: consultar Inimigos e magias

## Critérios de aceite

- [x] Ao criar um NPC, escolhe-se Ficha completa (ainda sem conteúdo) ou simples
- [x] Um NPC criado a partir de um Inimigo recebe uma cópia dos dados, sem ligação com o original
- [x] Todos os campos são editáveis, e modificadores e perícias saem do cálculo
- [x] PV atuais, PV temporários e condições são gravados na Ficha
- [x] O resumo na barra lateral mostra CA, PV e ações
- [x] Testes pela interface pública cobrem a independência entre NPC e Inimigo

## Comments

- Um NPC com Ficha simples que vira PC passa a usar a completa, porque a Ficha de um PC é sempre completa. A simples fica guardada, a tela avisa, e ela volta como estava se ele voltar a ser NPC. A spec não dizia o que fazer; esta é a opção que preserva tudo.
- Um NPC que já existia, ou que foi criado com a completa, pode passar à Ficha simples depois, do zero ou por um Inimigo. Sem isso, os NPCs de antes desta issue nunca teriam uma.
- A Ficha do zero começa com os números do Plebeu do SRD 5.1, sem o ataque, para já ser válida.
- PV atuais vão de 0 ao máximo. Receber dano com PV temporários é da issue 25. A condição “exausto” ainda não tem nível.
