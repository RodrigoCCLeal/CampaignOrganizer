# 02: Inventário do grupo

Status: done
Blocked by: 01

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 11, 12)

## O que construir

Cada Campanha tem um Inventário do grupo, junto dos Personagens, onde o Mestre registra o tesouro que ainda não é de ninguém.

## Bloqueada por

- 01: Inventário em todo Personagem

## Critérios de aceite

- [x] Itens da Biblioteca, itens só com nome e dinheiro podem ser acrescentados, alterados e retirados
- [x] Ele não aparece como Personagem em listas, Encontros ou Combate
- [x] Uma Campanha da versão atual abre com ele vazio
- [x] Ele entra nas cópias de segurança, na exportação, na importação e em "onde é citado"
- [x] Testes pela interface pública cobrem reabrir, exportar e importar

## Comments

O Inventário do grupo fica em `inventario-do-grupo.json`, na pasta da Campanha, e só passa a existir depois da primeira mudança. As ações de Inventário são as mesmas dos Personagens, com `INVENTARIO_DO_GRUPO` no lugar do `id`. Na tela, abre por um botão em Personagens ou por "Citado em".

- Nada nele pode ser equipado nem sintonizado: o módulo de regras recusa, e a tela não oferece.
- O arquivo exportado subiu para a versão 2. Sem isso, uma versão anterior do app diria que o `.zip` foi alterado por outro programa, em vez de pedir para ser atualizada. Os da versão 1 continuam sendo importados.
- A lista de cópias de segurança não conta o que o grupo tem, como já não conta o Combate.

Conferido na tela, no navegador, com a camada nativa simulada, a 1024 px e nos dois temas: acrescentar, escolher a arma de um item mágico, moedas, reabrir e "Citado em" de um item que está com o grupo. Não conferido: o app no Windows com a camada nativa de verdade; exportar, importar e restaurar cópias pela tela, que os testes cobrem.
