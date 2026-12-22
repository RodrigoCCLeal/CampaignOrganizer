# 13: Cópias de segurança

Status: done
Blocked by: 02

Spec: `.scratch/campaign-organizer/spec.md` (histórias 7, 8)

## O que construir

O app guarda as 3 cópias mais recentes de cada Campanha, e o Mestre pode restaurar uma delas.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha

## Critérios de aceite

- [x] A cópia é feita ao abrir a Campanha, só se houve mudança desde a última
- [x] A quarta cópia elimina a mais antiga
- [x] Restaurar pede confirmação e antes guarda o estado atual, para que seja possível voltar
- [x] Testes pela interface pública usam relógio fixo e cobrem os casos acima

## Comments

- As cópias levam só os JSON, sem `imagens/` nem `pedacos/`: três cópias das imagens poderiam ocupar vários GB. Uma imagem apagada de vez não volta com a cópia, e a tela diz isso.
- Restaurar com três cópias guardadas deixa a restaurada, o estado de antes e a mais recente das outras. A restaurada volta ao começo da lista; a última da lista é a primeira a sair.
- Abrir a Campanha depois de uma mudança já faz uma cópia, e a quarta elimina a mais antiga antes de o Mestre ver a lista. É o que a regra da spec pede.
- Um estado que não abre não vira cópia: os arquivos vão para `copias/anterior-<número>/`, que o app nunca apaga.
- Medido com 6,2 MB de JSON, do clique até a Campanha aparecer: cerca de 225 ms sem mudança, 325 ms na primeira cópia e 435 ms com três cópias e mudança. Restaurar leva cerca de 1,2 s.
