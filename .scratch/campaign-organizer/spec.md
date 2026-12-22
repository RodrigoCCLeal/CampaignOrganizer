# Spec: Campaign Organizer

Status: ready-for-agent

Os termos com inicial maiúscula (Campanha, Ficha, Marcador, Pacote etc.) estão definidos no `CONTEXT.md`.

## Problem Statement

O Mestre conduz campanhas de D&D 5e (2014) com o material espalhado: livros em PDF, fichas, imagens de mapas e anotações soltas. Durante a sessão, achar a CA de um guarda, o que há em uma sala do mapa ou as regras de uma magia exige trocar de arquivo e interromper a mesa. Preparar personagens e lutas pede contas repetitivas, e parte dos livros está em inglês.

Ele quer reunir tudo em um só lugar, no próprio computador, sem internet, sem servidor e sem login, em português, e continuar rolando dados físicos na frente dos jogadores.

## Solution

Um aplicativo de desktop para Windows (e, se possível, Ubuntu), usado só pelo Mestre, em que cada Campanha reúne Personagens, Mapas, Notas e Encontros.

- As Fichas se calculam sozinhas, mas qualquer valor pode ser fixado à mão.
- Os Mapas têm Marcadores que abrem uma barra lateral com anotações e resumos do que está ligado a eles.
- A Biblioteca traz as regras dos livros do Mestre em português e aceita Conteúdo próprio.
- O Combate é conduzido por turnos, e toda rolagem pode ser digitada ou feita no aplicativo.
- A campanha Curse of Strahd, que o Mestre conduz atualmente, vem pronta para importar.

## User Stories

### Campanhas

1. Como Mestre, quero criar uma Campanha com nome, Sistema e local da pasta, para começar uma mesa nova.
2. Como Mestre, quero escolher o Sistema em uma lista (no início, só D&D 5e de 2014), para que as regras certas sejam usadas.
3. Como Mestre, quero abrir uma Campanha existente a partir da pasta dela, para continuar de onde parei.
4. Como Mestre, quero ver as Campanhas abertas recentemente, para voltar a elas com um clique.
5. Como Mestre, quero definir se a Campanha evolui por XP ou por marco, para seguir a regra da mesa.
6. Como Mestre, quero que cada mudança seja salva sozinha, para não perder trabalho por esquecer de salvar.
7. Como Mestre, quero que o aplicativo guarde as 3 cópias de segurança mais recentes de cada Campanha, para voltar atrás se algo der errado.
8. Como Mestre, quero restaurar uma cópia de segurança, para recuperar um estado anterior.
9. Como Mestre, quero que uma queda de energia durante a gravação não corrompa a Campanha, para confiar no aplicativo.
10. Como Mestre, quero exportar a Campanha em um único arquivo `.zip` com imagens e o Conteúdo próprio que ela usa, para levá-la a outro computador.
11. Como Mestre, quero importar um arquivo de Campanha, para continuar a mesa em outro computador.
12. Como Mestre, quero ser avisado de quais Pacotes faltam ao importar uma Campanha, para saber o que instalar.
13. Como Mestre, quero uma tela Início com itens recentes e o Combate em andamento, para retomar a sessão rapidamente.

### Personagens

14. Como Mestre, quero criar um Personagem como PC ou NPC, para separar os jogadores do resto do mundo.
15. Como Mestre, quero dar a cada Personagem nome, imagem e anotações, para reconhecê-lo e lembrar do que importa.
16. Como Mestre, quero filtrar a lista de Personagens por PC, NPC e nome, para achar alguém depressa.
17. Como Mestre, quero escolher Ficha completa ou Ficha simples ao criar um NPC, para não preencher classe e nível de um taverneiro.
18. Como Mestre, quero criar um NPC a partir de um Inimigo, para transformar um Goblin no chefe Grak.
19. Como Mestre, quero que alterar esse NPC não altere o Inimigo de origem, nem o contrário, para personalizar sem medo.
20. Como Mestre, quero duplicar um Personagem, para criar variações.

### Ficha completa

21. Como Mestre, quero criar uma Ficha completa em passos guiados (raça, classe, atributos, antecedente, perícias, equipamento e magias), para não esquecer nenhuma escolha.
22. Como Mestre, quero pular etapas da criação e completá-las depois, para registrar um Personagem às pressas.
23. Como Mestre, quero criar um Personagem direto em qualquer nível, para cadastrar um grupo que já está jogando.
24. Como Mestre, quero digitar atributos rolados, usar o conjunto padrão ou a compra de pontos, para seguir o combinado da mesa.
25. Como Mestre, quero que modificadores, bônus de proficiência, perícias, salvaguardas, CA, PV, iniciativa, ataques e CD de magia sejam calculados, para não fazer contas.
26. Como Mestre, quero que os Efeitos de raça, classe, subclasse, antecedente, talentos e itens entrem no cálculo, para que a Ficha reflita tudo o que o Personagem tem.
27. Como Mestre, quero ver de onde vem cada valor calculado, para conferir a conta.
28. Como Mestre, quero digitar um valor no lugar do calculado, para seguir uma decisão minha.
29. Como Mestre, quero que um Valor fixado apareça marcado como "alterado à mão", para saber que ele não é automático.
30. Como Mestre, quero que um Valor fixado permaneça ao subir de nível, para não perder minha decisão.
31. Como Mestre, quero voltar um Valor fixado ao cálculo com um botão, para desfazer a mudança.
32. Como Mestre, quero subir um Personagem de nível respondendo só às escolhas daquele nível, para evoluir o grupo rapidamente.
33. Como Mestre, quero usar a média ou digitar o valor rolado para os PV do novo nível, para seguir a regra da mesa.
34. Como Mestre, quero ver as características que não são cálculo como texto na Ficha, para lembrar das habilidades situacionais.
35. Como Mestre, quero ver escolhas pendentes de uma Ficha, para completá-la depois.
36. Como Mestre, quero registrar PV atuais e temporários, espaços de magia, recursos usados e condições, para acompanhar o estado do Personagem.
37. Como Mestre, quero gerenciar magias conhecidas e preparadas, para saber o que o Personagem pode conjurar.
38. Como Mestre, quero registrar XP e ser avisado quando um PC pode subir de nível, para não controlar isso à parte.

### Inventário

39. Como Mestre, quero adicionar itens da Biblioteca ao inventário com quantidade, para registrar o que o Personagem carrega.
40. Como Mestre, quero marcar itens como equipados, para que armaduras e armas alterem a CA e os ataques.
41. Como Mestre, quero marcar itens mágicos sintonizados e ver o limite de sintonização, para respeitar a regra.
42. Como Mestre, quero registrar as moedas do Personagem, para controlar o dinheiro.
43. Como Mestre, quero ver o peso total carregado, sem penalidade automática, para decidir eu mesmo o que ele causa.

### Descansos

44. Como Mestre, quero aplicar descanso curto ou longo a um PC ou ao grupo todo, para recuperar PV, dados de vida, magias e recursos de uma vez.
45. Como Mestre, quero informar quantos dados de vida foram gastos e o resultado deles, para usar dados físicos também no descanso.

### Mapas e Marcadores

46. Como Mestre, quero criar um Mapa a partir de uma imagem do computador, para usar os mapas que já tenho.
47. Como Mestre, quero aproximar, afastar e arrastar o Mapa, para ver detalhes de mapas grandes.
48. Como Mestre, quero criar um Marcador clicando em um ponto do Mapa, para registrar o que há ali.
49. Como Mestre, quero mover, editar e excluir Marcadores, para corrigir o Mapa.
50. Como Mestre, quero que os Marcadores fiquem no mesmo ponto da imagem em qualquer zoom, para confiar na posição.
51. Como Mestre, quero dar a cada Marcador título, ícone, cor e Tipo de marcador, para distingui-los de relance.
52. Como Mestre, quero clicar em um Marcador e ver suas anotações em uma barra lateral, para consultar sem sair do Mapa.
53. Como Mestre, quero ligar um Marcador a vários Personagens, Notas, Inimigos, Encontros e outros Mapas, para reunir tudo o que acontece ali.
54. Como Mestre, quero que um link do Marcador abra um resumo na própria barra lateral, para ver a CA do guarda sem perder o Mapa.
55. Como Mestre, quero abrir a tela completa a partir do resumo e voltar ao Mapa na mesma posição e zoom, para não me perder.
56. Como Mestre, quero ir de um Mapa a outro por um Marcador, para descer do reino à cidade e à masmorra.
57. Como Mestre, quero filtrar os Marcadores por Tipo de marcador, para limpar um Mapa cheio.
58. Como Mestre, quero ligar e desligar os nomes dos Marcadores, para enxergar melhor a imagem.

### Notas e textos

59. Como Mestre, quero criar Notas com título, texto, imagem e etiquetas, para registrar locais, facções, missões e sessões.
60. Como Mestre, quero filtrar Notas por etiqueta, para achar todas as missões, por exemplo.
61. Como Mestre, quero escrever com títulos, listas e negrito nas Notas e nas anotações de Personagens e Marcadores, para organizar o texto.
62. Como Mestre, quero digitar `@` e escolher um item para criar um link no texto, para conectar informações.
63. Como Mestre, quero que o link continue funcionando quando o item mudar de nome, para não precisar corrigir textos.
64. Como Mestre, quero ver em cada item onde ele é citado, para descobrir suas ligações.

### Biblioteca

65. Como Mestre, quero consultar Inimigos, raças e sub-raças, classes, subclasses, antecedentes, talentos, magias, equipamentos e itens mágicos, para não abrir os livros.
66. Como Mestre, quero buscar pelo nome em português ou em inglês, para achar o item como eu lembrar dele.
67. Como Mestre, quero filtrar por tipo, livro e dados próprios do tipo (nível da magia, nível de desafio), para encontrar opções.
68. Como Mestre, quero ver a Referência de cada item (livro e página), para consultar o livro se precisar.
69. Como Mestre, quero cadastrar Conteúdo próprio de qualquer um desses tipos, para usar material que não veio no aplicativo.
70. Como Mestre, quero escolher Efeitos em uma lista e o nível em que valem, para que minha subclasse entre no cálculo da Ficha.
71. Como Mestre, quero escrever como texto o que não couber em um Efeito, para não perder nenhuma regra.
72. Como Mestre, quero duplicar um item e editar a cópia, para partir de algo parecido.
73. Como Mestre, quero que o Conteúdo base não possa ser alterado, para sempre ter o original.
74. Como Mestre, quero que o Conteúdo próprio apareça em todas as minhas Campanhas do mesmo Sistema, para cadastrar uma vez só.
75. Como Mestre, quero importar um Pacote de um arquivo, para carregar o conteúdo dos meus livros em outro computador.
76. Como Mestre, quero que atualizar um Pacote não apague meu Conteúdo próprio, para atualizar sem medo.
77. Como Mestre, quero ver só a versão mais recente de um item publicado em vários livros, para usar as regras mais atuais.

### Encontros e Combate

78. Como Mestre, quero preparar um Encontro com Inimigos, quantidades e NPCs, para chegar pronto à sessão.
79. Como Mestre, quero ver a dificuldade do Encontro para os PCs da Campanha, para calibrar a luta.
80. Como Mestre, quero iniciar um Combate a partir de um Encontro, inclusive por um Marcador, para começar a luta rapidamente.
81. Como Mestre, quero iniciar um Combate sem Encontro preparado, para lidar com o improviso.
82. Como Mestre, quero escolher quais PCs participam, para quando alguém faltar.
83. Como Mestre, quero digitar a iniciativa de cada Participante ou rolá-la no aplicativo, para usar dados físicos se quiser.
84. Como Mestre, quero reordenar os turnos, para resolver empates e exceções.
85. Como Mestre, quero avançar e voltar turnos e ver a rodada atual, para conduzir a luta.
86. Como Mestre, quero adicionar e remover Participantes durante o Combate, para reforços e fugas.
87. Como Mestre, quero que cada exemplar de Inimigo tenha PV próprio e nome distinto, para saber qual goblin foi ferido.
88. Como Mestre, quero ver a Ficha ou o Inimigo do Participante atual na barra lateral, para saber o que ele pode fazer.
89. Como Mestre, quero digitar o resultado de qualquer rolagem, inclusive de Inimigos e NPCs, para rolar dados físicos na frente dos jogadores.
90. Como Mestre, quero rolar no aplicativo com um clique em ataques, perícias e salvaguardas, para ganhar tempo quando preferir.
91. Como Mestre, quero uma rolagem livre como `2d6+3`, para qualquer situação.
92. Como Mestre, quero rolar com vantagem ou desvantagem, para seguir a regra.
93. Como Mestre, quero aplicar dano ou cura a um ou vários alvos, com opção de metade para cada um, para resolver uma bola de fogo de uma vez.
94. Como Mestre, quero que o aplicativo sugira o dano considerando resistências, imunidades e vulnerabilidades, para não esquecê-las.
95. Como Mestre, quero confirmar ou corrigir o valor antes de ele ser aplicado, para ter a palavra final.
96. Como Mestre, quero marcar condições com duração em rodadas e ser avisado quando acabarem, para não controlar de cabeça.
97. Como Mestre, quero ler o texto da condição, para lembrar do que ela faz.
98. Como Mestre, quero ver a CD do teste de concentração quando um conjurador concentrado sofre dano, para pedir o teste na hora.
99. Como Mestre, quero registrar testes contra a morte, para acompanhar PCs caídos.
100. Como Mestre, quero marcar reações e ações lendárias usadas, para respeitar os limites.
101. Como Mestre, quero desfazer a última ação do Combate, para corrigir enganos.
102. Como Mestre, quero que um Combate interrompido volte de onde parou, para continuar em outra sessão.
103. Como Mestre, quero que PV, recursos e condições de PCs e NPCs fiquem salvos na Ficha ao fim do Combate, para não copiar nada.
104. Como Mestre, quero que os exemplares de Inimigo sumam ao fim do Combate, para não encher a Campanha.
105. Como Mestre, quero receber a sugestão de divisão de XP ao fim do Combate, quando a Campanha usa XP, e confirmá-la, para premiar o grupo sem contas.

### Exclusão

106. Como Mestre, quero ser avisado de onde um item é usado antes de excluí-lo, para não quebrar ligações sem perceber.
107. Como Mestre, quero que itens excluídos vão para a Lixeira da Campanha, para poder me arrepender.
108. Como Mestre, quero que links para um item excluído apareçam como "item excluído", para entender o que falta.
109. Como Mestre, quero que restaurar um item reative seus links, para voltar tudo ao normal.
110. Como Mestre, quero apagar itens de vez a partir da Lixeira, com confirmação, para liberar espaço.

### Navegação e aparência

111. Como Mestre, quero um menu fixo à esquerda (Início, Personagens, Mapas, Notas, Encontros e Biblioteca), para trocar de tela sem procurar.
112. Como Mestre, quero uma busca geral com `Ctrl+K`, para achar qualquer item da Campanha ou da Biblioteca.
113. Como Mestre, quero alternar entre tema escuro e claro e que a escolha seja lembrada, para jogar em qualquer ambiente.
114. Como Mestre, quero que tudo esteja em português, para ler com rapidez na mesa.
115. Como Mestre, quero usar o aplicativo inteiro sem internet, para jogar em qualquer lugar.
116. Como Mestre, quero mensagens de erro claras quando um arquivo faltar ou estiver danificado, para saber o que fazer.

### Conteúdo pronto

117. Como Mestre, quero todos os meus livros de regras em português na Biblioteca, para consultar tudo em um lugar.
118. Como Mestre, quero a campanha Curse of Strahd pronta para importar, para usá-la na mesa atual.
119. Como Mestre, quero os mapas de Strahd com um Marcador por área numerada, para achar a descrição de cada sala.
120. Como Mestre, quero os NPCs de Strahd com Ficha, as Notas por local e os Encontros montados, para não preparar tudo do zero.
121. Como Mestre, quero cadastrar meus PCs e o andamento da mesa sobre essa campanha, para continuar a partir do ponto em que estamos.

## Implementation Decisions

### Arquitetura

- Stack: Tauri 2, Svelte e TypeScript. Não há servidor HTTP, nem local.
- O alvo principal é o Windows 10 e 11, com um instalador que funciona sem internet, incluindo o WebView2 para o caso de ele faltar. O Ubuntu (pacote `.deb`) é desejável e não é critério de aceite: o código não deve depender de recursos exclusivos do Windows sem necessidade, mas nenhuma entrega espera pelo Ubuntu.
- São três partes:
  - **Módulo de regras**: TypeScript puro, sem dependência de Svelte, Tauri, DOM ou sistema de arquivos. Contém todas as regras de negócio: Campanhas, Personagens, cálculo de Ficha, Biblioteca, links, Lixeira, Encontros, Combate e rolagens.
  - **Interface**: componentes Svelte que mostram o estado e enviam ações ao módulo de regras. Não calculam nem decidem regras.
  - **Camada nativa**: fina, em Tauri/Rust. Lê e grava arquivos, abre diálogos, compacta e descompacta `.zip`.
- O módulo de regras tem uma única interface pública, com ações (o que o Mestre faz) e consultas (o que a tela mostra). A interface só o usa por ela.
- O módulo recebe de fora o que não é determinístico: armazenamento, gerador de números aleatórios, relógio e gerador de identificadores.
- O Sistema é um ponto de extensão: Campanha, Mapa, Nota, links e Lixeira não conhecem D&D. Cálculo de Ficha, criação, evolução, descansos e dificuldade pertencem ao D&D 5e. Só esse Sistema é implementado; nada é construído para Sistemas hipotéticos.

### Dados e gravação

- Persistência em JSON. Cada Campanha é uma pasta escolhida pelo Mestre, com os JSON e as imagens dentro. O JSON guarda só a referência relativa à imagem, sempre com `/` como separador e nomes de arquivo válidos nos dois sistemas, para que a Campanha possa passar de Windows para Ubuntu e vice-versa.
- A Biblioteca e as preferências ficam na pasta de dados do aplicativo, fora das Campanhas.
- Todo item tem identificador estável. Links, inclusive os de `@` no texto, apontam para o identificador, nunca para o nome.
- As citações ("onde é citado") são derivadas dos links, não gravadas à parte.
- Todo arquivo gravado traz a versão do formato, para permitir migração futura.
- A gravação é automática após cada mudança: escreve em arquivo temporário e depois substitui o original.
- São mantidas as 3 cópias de segurança mais recentes por Campanha. Uma cópia é feita ao abrir a Campanha, se houve mudança desde a última, e não a cada gravação; do contrário, as três cobririam só alguns segundos.
- Imagens importadas são copiadas para a pasta da Campanha. A posição do Marcador é relativa às dimensões da imagem.
- O arquivo exportado contém a pasta da Campanha, o Conteúdo próprio usado por ela e a lista de Pacotes necessários. O conteúdo dos Pacotes não vai junto.
- Ao importar uma Campanha que já existe no computador, o aplicativo pergunta entre substituir e criar uma cópia. Conteúdo próprio com o mesmo identificador e dados diferentes também é perguntado, nunca sobrescrito em silêncio.
- Item de Biblioteca ausente não impede abrir a Campanha: aparece como ausente, com o nome do Pacote que o contém.

### Biblioteca, Pacotes e Efeitos

- Conteúdo base e Conteúdo próprio usam o mesmo formato. O Conteúdo base não é editável; duplicar cria Conteúdo próprio independente.
- Cada item tem nome em português, nome original em inglês, texto, Referência e, quando couber, Efeitos com o nível em que passam a valer.
- Os Efeitos formam uma lista fechada de tipos: bônus em atributo, CA, PV, deslocamento, iniciativa, ataque, dano, perícia ou salvaguarda; fórmula alternativa de CA; proficiência e especialização; resistência, imunidade e vulnerabilidade; magia concedida; recurso com usos por descanso; e escolha entre opções. Não há fórmulas livres nem scripts.
- O conteúdo do SRD e dos livros usa os mesmos Efeitos disponíveis ao Mestre, sem tratamento especial por classe no código.
- Um Pacote é um arquivo com identificação, versão, livro de origem, data de publicação e itens. Um recorte pequeno do SRD acompanha o aplicativo; os livros são Pacotes importados e suprem todo o resto.
- O mesmo item em Pacotes diferentes é reconhecido por uma chave comum e só a versão do livro de publicação mais recente é usada, seja qual for a ordem de importação. O SRD é sempre o menos prioritário. Conteúdo próprio nunca é substituído. Só entram livros do D&D 5e de 2014.
- Reimportar um Pacote substitui apenas os itens dele.

### Ficha

- São gravadas as escolhas, os Valores fixados e o estado atual (PV, usos, condições). Os valores calculados são derivados a cada consulta.
- Um Valor fixado substitui o resultado do cálculo, e os valores que dependem dele passam a usá-lo.
- A consulta de um valor informa também a origem de cada parcela.
- Criação e evolução produzem uma lista de escolhas pendentes, que o passo a passo apresenta. Uma Ficha com pendências é válida e utilizável.
- A Ficha simples tem o formato de um Inimigo. Criar um NPC a partir de um Inimigo copia os dados.

### Combate

- O Combate é uma sequência de ações registradas, o que permite desfazer e retomar.
- Toda rolagem aceita duas origens: valor digitado ou rolado no aplicativo. O restante do fluxo é idêntico.
- O dano tem dois passos: sugestão (com metade, resistência, imunidade e vulnerabilidade) e confirmação. Nada altera PV sem confirmação.
- Condições, concentração, reações e ações lendárias são lembretes; o aplicativo não bloqueia ações.
- PV, recursos e condições de Personagens são os da própria Ficha. Exemplares de Inimigo existem só no Combate.
- Há no máximo um Combate em andamento por Campanha.
- Dificuldade (fácil, médio, difícil, mortal) e XP seguem as regras de 2014.

### Interface

- Desktop-first, a partir de 1024 px de largura, com CSS próprio e sem biblioteca de componentes. Tema escuro por padrão e claro como opção.
- Menu à esquerda, conteúdo no centro e barra lateral de resumos à direita, a mesma no Mapa e no Combate.
- Fontes e ícones acompanham o aplicativo. Nada é carregado da rede.
- Ser leve é desejável: sem animações pesadas nem texturas grandes, listas longas exibidas em partes e imagens de Mapa grandes tratadas com cuidado de memória. Rodar bem em um Celeron com 2 ou 4 GB não é critério de aceite.

### Produção do conteúdo

- Extrair e traduzir os livros é trabalho de desenvolvimento, feito por ferramentas fora do aplicativo. O aplicativo não lê PDFs.
- PDFs, material extraído, Pacotes dos livros e a campanha de Strahd ficam em `livros/`, fora do Git. O recorte do SRD pode ser versionado, com a atribuição exigida pela CC-BY-4.0, também visível no aplicativo.
- Entram todos os livros de `livros/Regras`. Situação de cada grupo:
  - Em português, com texto: Livro do Jogador, Guia do Mestre, Manual dos Monstros, Xanathar, Volo e Tasha. No Tasha, a extração embaralha acentos e exige limpeza.
  - Em inglês, a traduzir: Monsters of the Multiverse, Mordenkainen's Tome of Foes, Van Richten's Guide to Ravenloft e Deck of Many Things.
  - Tradução automática, a revisar: os quatro PDFs curtos com material dracônico (classes, raça, talentos, magias e itens mágicos).
  - Só imagem, exige OCR: Costa da Espada.
- Os termos traduzidos seguem o Livro do Jogador em português do Mestre. As medidas ficam em metros, como nele.
- A campanha de Strahd é produzida no mesmo formato de exportação de qualquer Campanha.

## Testing Decisions

- Um bom teste verifica o comportamento que o Mestre perceberia, não a implementação: executa ações e confere consultas, sem olhar estruturas internas nem chamadas entre funções.
- **Há uma única seam: a interface pública do módulo de regras.** Os testes usam ações e consultas, com armazenamento em memória, dados aleatórios predefinidos, relógio fixo e identificadores previsíveis. Não passam por Svelte, Tauri ou disco.
- Comportamentos cobertos por essa seam:
  - **Campanha**: criar, reabrir com o mesmo conteúdo, exportar e importar, cópias de segurança, Pacotes ausentes, falha de gravação.
  - **Ficha**: cálculo por classe e nível, Efeitos, Valor fixado antes e depois de subir de nível, volta ao cálculo, pendências, inventário e descansos.
  - **Biblioteca**: Conteúdo próprio com Efeitos, duplicação, proteção do Conteúdo base, item mais recente em qualquer ordem de importação, reimportação de Pacote.
  - **Links e Lixeira**: citações, exclusão, "item excluído", restauração e mudança de nome.
  - **Mapas**: Marcadores, posição relativa e filtro por Tipo de marcador.
  - **Combate**: iniciativa, turnos, dano com resistência e metade, confirmação, concentração, duração de condições, desfazer, retomar, encerrar e XP. Cada rolagem é testada com valor digitado e com valor rolado.
- Os resultados esperados das regras vêm de exemplos dos livros ou calculados à mão a partir deles, nunca copiados da saída do programa.
- Pacotes são validados pelo módulo de regras ao importar: estrutura, chaves e Efeitos conhecidos. O teste usa Pacotes pequenos, criados para isso. Os Pacotes reais passam pela mesma validação na produção do conteúdo, além de conferência por amostragem contra o livro, já que ficam fora do Git.
- A interface e a camada nativa ficam sem testes automatizados próprios. São conferidas à mão no aplicativo rodando, em especial zoom e arraste do Mapa, gravação real em disco, exportação e instalação, sempre no Windows. No Ubuntu, a conferência é feita quando houver um pacote para ele.
- Não há testes anteriores no repositório, que ainda não tem código; estes definem o padrão.

## Out of Scope

- Multiclasse.
- O SRD 5.1 completo: os livros do Mestre o suprem.
- Outros Sistemas além do D&D 5e de 2014, e as regras de 2024.
- Tela ou modo de exibição para jogadores, contas de usuário, sincronização e uso em rede.
- Peças no Mapa, grade de combate, camadas e névoa de guerra.
- Fórmulas livres ou scripts em Conteúdo próprio.
- Aplicação automática de habilidades situacionais, que aparecem como texto.
- Penalidade automática por peso.
- Abrir ou ler PDFs no aplicativo.
- Lost Mine of Phandelver, em qualquer idioma, inclusive suas criaturas e itens.
- Interface para celular e versão para macOS.
- Distribuição do aplicativo ou do conteúdo a terceiros.

## Further Notes

- A primeira versão é entregue completa. As issues devem separar **programa** e **conteúdo**, porque são mais de 2.000 páginas de regras e 258 de Strahd. Assim, o aplicativo pode ser usado enquanto os livros são convertidos.
- O formato dos Pacotes e a lista de Efeitos devem ser validados cedo, com um recorte pequeno e variado do SRD (uma classe conjuradora, uma marcial, alguns Inimigos e magias), antes de converter livros inteiros. Mudá-los depois obrigaria a refazer conteúdo.
- O maior risco técnico é o desempenho de um Mapa grande. Convém experimentá-lo logo no início no Windows e, quando possível, no Ubuntu, cujo motor de tela (WebKitGTK) é diferente e pode ser mais lento.
- O desenvolvimento e o uso principal acontecem no Windows. O `.deb`, se for feito, precisa ser gerado em Linux (outra máquina, WSL ou GitHub Actions).
- O `.gitignore` atual prevê Python e deve ser ajustado para Node, Rust e Tauri.
- Pontos definidos nesta spec sem discussão prévia, que o Mestre pode corrigir: o momento em que as cópias de segurança são feitas, o tratamento de conflitos ao importar, o limite de um Combate em andamento por Campanha, as medidas em metros e a ausência de testes automatizados na interface.
