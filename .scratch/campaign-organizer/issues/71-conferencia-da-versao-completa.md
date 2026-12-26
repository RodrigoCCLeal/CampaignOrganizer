# 71: Conferência da versão completa

Status: done
Blocked by: 10, 12, 13, 26, 30, 35, 37, 38, 39, 40, 41, 43, 45, 46, 47, 48, 49, 53, 54, 55, 56, 57, 60, 61, 62, 63, 64, 70

Spec: `.scratch/campaign-organizer/spec.md` (histórias 117)

## O que construir

A primeira versão, com programa e conteúdo, é conferida inteira no Windows, em uma instalação limpa e sem internet.

## Bloqueada por

- 10: Filtrar Marcadores e mostrar nomes
- 12: Exclusão com aviso e Lixeira
- 13: Cópias de segurança
- 26: Descanso curto e longo
- 30: Efeitos no Conteúdo próprio
- 35: Reforços, fugas e resumo do Participante
- 37: Condições e concentração no Combate
- 38: Testes contra a morte, reações e ações lendárias
- 39: Encerrar o Combate e dividir XP
- 40: Tela Início
- 41: Busca geral com Ctrl+K
- 43: Instalador para Windows
- 45: Conteúdo: Livro do Jogador, origens e equipamento
- 46: Conteúdo: Livro do Jogador, classes (parte 1)
- 47: Conteúdo: Livro do Jogador, classes (parte 2)
- 48: Conteúdo: Livro do Jogador, magias de nível 0 a 3
- 49: Conteúdo: Livro do Jogador, magias de nível 4 a 9
- 53: Conteúdo: Guia do Mestre
- 54: Conteúdo: Xanathar, subclasses e talentos
- 55: Conteúdo: Xanathar, magias e itens
- 56: Conteúdo: Tasha, artífice, subclasses e talentos
- 57: Conteúdo: Tasha, magias e itens
- 60: Conteúdo: Guia do Volo, o que não foi republicado
- 61: Conteúdo: Mordenkainen, o que não foi republicado
- 62: Conteúdo: Van Richten
- 63: Conteúdo: Costa da Espada, com OCR
- 64: Conteúdo: material dracônico
- 70: Strahd: campanha pronta para importar

## Critérios de aceite

- [x] O app é instalado pelo instalador, com todos os Pacotes e a campanha de Strahd importados
- [x] Uma sessão simulada passa por Mapa, Marcador, Encontro, Combate, descanso e subida de nível sem erros
- [x] As telas continuam rápidas com a Biblioteca completa
- [x] Exportar e importar a Campanha em outra pasta mantém tudo
- [x] Todos os testes e a verificação de tipos passam
- [x] Os problemas encontrados viraram issues novas ou foram corrigidos

## Comments

Conferido em 2026-12-26, no Windows 10, com uma versão de teste do app: outro nome, outro identificador e outra pasta de dados, gerada do mesmo código. O app instalado e os dados do Mestre não foram abertos nem mudados.

"Instalação limpa" foi uma pasta de dados nova. Não havia um Windows zerado para testar: o WebView2 já estava instalado, e a instalação dele pelo instalador não foi exercitada. A rede ficou ligada.

Instalador: em modo silencioso, instalou (cerca de 2 s), abriu, foi atualizado por cima com o app aberto e desinstalou. Os dados ficaram nas duas vezes. Pelo app entraram os 15 Pacotes (2.291 itens, com o SRD) e a campanha de Strahd, sem nenhum link ausente em 5.067.

Sem internet: a CSP barrou os dois pedidos externos feitos de propósito, o código não tem nenhum, e o processo do app não abriu conexão. O WebView2, da Microsoft, abriu as dele, na porta 443, como `docs/desenvolvimento.md` já diz.

Sessão simulada, na tela: quatro PCs com a Ficha completa; Mapa, Marcador K20, Encontro e Combate, com iniciativa, ataque, dano com resistência, condição com prazo, concentração, morte instantânea desfeita, teste contra a morte, cura, reforço, ação lendária e saída; app fechado e reaberto no meio; fim com XP e outro com marco; descansos curto e longo; 4º nível com talento, atributos e magias; busca, Nota com link, Lixeira e cópia de segurança restaurada, ida e volta. Nenhum erro no console. Treze telas a 1024 px, nos dois temas.

Exportar e importar em outra pasta, com um Combate em andamento: os JSON e as 119 imagens são iguais byte a byte. Só `campanha.json` muda, no `id` e no "(cópia)" do nome.

Velocidade com a Biblioteca completa, em ms: mediana de 5. As colunas ÷4 e ÷6 limitam o processador da tela pelo protocolo do Chrome: só uma aproximação de um Celeron, que não limita o disco nem a camada nativa.

| O quê | Normal | ÷4 | ÷6 |
| --- | --- | --- | --- |
| Abrir a Biblioteca | 50 | 178 | 297 |
| Buscar nela | 36 | 374 | 693 |
| Filtrar por tipo | 50 | 116 | 235 |
| Buscar com Ctrl+K | 50 | 84 | 129 |
| Abrir uma Ficha completa | 113 | 749 | 1472 |
| Abrir o Mapa com 78 Marcadores, até eles | 48 | 149 | 282 |
| Abrir o Combate | 50 | 115 | 226 |
| Próximo turno | 50 | 103 | 211 |

O app abre em 0,8 a 2 s, e a Campanha, em 0,6 s. A memória privada ficou entre 166 e 194 MB, com pico de 367 MB na medição, e não cresceu ao repetir as telas. A spec não tem metas, e um Celeron não é critério: a Ficha é a tela que mais pesaria nele.

Problemas encontrados, os dois corrigidos aqui; nenhum virou issue nova:

- A Especialização do ladino em uma perícia sem proficiência não contava e não avisava, porque nela as perícias são opções. Agora avisa, como a do bardo.
- Em Mapas, a 1024 px e com a barra lateral aberta, o botão de criar saía da tela.

Engano do teste, e não do app: uma exportação foi gravada por cima de `livros/campanha-strahd/pronta/Curse of Strahd.zip`. Ele foi refeito pelo código de `gerar.mjs`, com o mesmo tamanho do original e a pasta irmã idêntica, e `conferir.mjs` passou sem falhas.
