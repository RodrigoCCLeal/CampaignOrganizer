# 70: Strahd: campanha pronta para importar

Status: done
Blocked by: 42, 50, 51, 52, 66, 67, 68, 69

Spec: `.scratch/campaign-organizer/spec.md` (histórias 118-121)

## O que construir

As partes são reunidas em um único arquivo, que o Mestre importa e completa com seus PCs e o andamento da mesa.

## Bloqueada por

- 42: Exportar e importar Campanha
- 50: Conteúdo: Manual dos Monstros (parte 1)
- 51: Conteúdo: Manual dos Monstros (parte 2)
- 52: Conteúdo: Manual dos Monstros (parte 3)
- 66: Strahd: Baróvia e Vallaki (capítulos 1 a 3 e 5)
- 67: Strahd: Castelo Ravenloft (capítulo 4)
- 68: Strahd: capítulos 6 a 11
- 69: Strahd: capítulos 12 a 15, epílogo e apêndices

## Critérios de aceite

- [x] O arquivo é importado no app com todos os Mapas, Marcadores, NPCs, Notas e Encontros
- [x] Com os Pacotes necessários instalados, nenhum link aparece como ausente ou excluído
- [x] É possível cadastrar PCs e iniciar um Combate por um Marcador
- [x] O arquivo fica em `livros/`, fora do Git

## Comments

Conferido no app compilado, com disco real, em uma versão de teste com outro identificador e outra pasta de dados. O app instalado e os dados dele não foram abertos nem mudados.

Pacotes necessários: são cinco, e não três. Além de Curse of Strahd, Manual dos Monstros e Van Richten, os textos citam magias e equipamentos do Livro do Jogador e itens mágicos do Guia do Mestre. Só com os três, 145 itens aparecem como ausentes. A lista e o passo a passo estão em `docs/campanha-strahd.md`, e `conferir.mjs` agora prova que os cinco bastam e que nenhum sobra.

Importação, pelo próprio app:

- 67 Mapas, 860 Marcadores, 101 Notas, 197 Encontros e 124 NPCs. Os JSON em disco têm os mesmos dados do `.zip`, e as 119 imagens são iguais byte a byte.
- Importar leva cerca de 2 s nesta máquina. Importar de novo oferece substituir ou criar uma cópia; a cópia também foi conferida.

Links, em uma varredura da tela que abriu cada Personagem, Nota, Encontro e Marcador:

- sem Pacotes, só com o SRD: a importação lista os cinco que faltam, cada link diz "ausente" e o Pacote de onde vem, e um Inimigo ausente fica fora da dificuldade e do Combate, com o motivo;
- com os cinco: nenhum ausente nem excluído;
- com os quinze Pacotes prontos: idem.

PCs e Combate: quatro PCs foram cadastrados pela criação guiada, e a dificuldade foi vista em quatro Encontros. O Combate de W9, com 29 Participantes, começou pelo Marcador: iniciativas, dano com vulnerabilidade, cura, desfazer e uma rodada inteira. Depois de fechar e reabrir o app, PV, ordem, rodada e desfazer continuavam lá. O Combate foi encerrado, e uma Nota de sessão, criada. Nada do que veio na Campanha mudou com isso.

Mapas, com a imagem preparada pelo código nativo, do clique até a imagem desenhada:

| Mapa | 1ª vez | 2ª vez |
| --- | --- | --- |
| Abadia, térreo (o maior) | 303 ms | 51 ms |
| Castelo, mapa 12 (78 Marcadores) | 123 ms | 51 ms |
| Os 67: mediana e pior | 118 e 218 ms | 51 e 68 ms |

Nenhum erro no console. Não foi testado em um computador fraco nem no Ubuntu. Nenhum código do app mudou.
