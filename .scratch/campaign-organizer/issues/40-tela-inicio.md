# 40: Tela Início

Status: done
Blocked by: 34

Spec: `.scratch/campaign-organizer/spec.md` (histórias 13)

## O que construir

Ao abrir a Campanha, o Mestre vê os itens recentes e o Combate em andamento.

## Bloqueada por

- 34: Desfazer e retomar o Combate

## Critérios de aceite

- [x] Mostra os últimos itens abertos ou alterados, de todos os tipos
- [x] Um Combate em andamento aparece em destaque e é retomado com um clique
- [x] Itens na Lixeira não aparecem
- [x] Testes pela interface pública usam relógio fixo

## Comments

- **Todos os tipos**: Personagens, Mapas, Notas, Encontros e itens da Biblioteca abertos, cadastrados, duplicados ou alterados com a Campanha aberta. Um Marcador não aparece sozinho: mexer nele conta como alterar o Mapa em que está.
- **Aberto** é ir à página do item. O resumo na barra lateral não conta: no Combate, ele acompanha o turno e encheria a lista. Preparar um Combate a partir de um Encontro conta como abrir o Encontro.
- **Onde fica**: em `itens-recentes.json`, na pasta de dados do aplicativo, pelo identificador da Campanha. Nenhum arquivo da Campanha mudou de formato, abrir um item não a altera nem gera cópia de segurança, e a lista não vai na exportação. Uma Campanha importada em outro computador, ou como cópia, começa sem recentes; mover a pasta dela não os perde. Restaurar uma cópia de segurança mantém a lista, sem os itens que a cópia não tem.
- **Limites**: aparecem 10 e são guardados 30 por Campanha, para haver outros no lugar dos que forem à Lixeira, das 10 Campanhas mexidas por último. Mexer de novo no primeiro da lista só a grava depois de um minuto; por isso a hora mostrada pode estar até um minuto atrasada.
- **Arquivo ausente, danificado, ilegível ou de versão mais nova**: a lista começa vazia, com um aviso ao abrir o app (menos se ausente), e a Campanha abre normalmente.
- **Lixeira**: o restaurado volta ao lugar que tinha, porque restaurar não conta como alterar.
- **Combate**: dano, cura, condições e desfazer não contam como alteração da Ficha; a cada golpe, os PCs empurrariam para fora o que o Mestre preparou. O XP dado ao encerrar conta, como em "Dividir XP".
- **Campanha de antes desta issue**: a lista começa vazia e se enche com o uso, porque os itens não têm data gravada.
- No alto da tela, o nome da Campanha era espremido a uma letra por linha com o painel Resumo aberto a 1024 px. Agora os botões descem.
