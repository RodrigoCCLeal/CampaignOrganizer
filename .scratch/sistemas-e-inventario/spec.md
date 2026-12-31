# Spec: novos Sistemas e Inventário

Status: ready-for-agent

Os termos com inicial maiúscula (Sistema, Inventário, Transferência, Ficha completa etc.) estão definidos no `CONTEXT.md`. Esta spec continua a de `.scratch/campaign-organizer/spec.md`, que segue valendo no que não for mudado aqui.

## Problem Statement

O aplicativo só serve a mesas de D&D 5e (2014). O Mestre também quer conduzir Tormenta 20, Call of Cthulhu 7e, Cyberpunk Red e Pathfinder 2e, e para essas mesas volta ao material espalhado que o aplicativo veio substituir: PDFs, a maioria em inglês, fichas soltas e contas à mão.

Mesmo no D&D, o controle de itens é incompleto. Só a Ficha completa tem inventário, de modo que um NPC de Ficha simples, como quase todo comerciante, não tem onde guardar o que vende. Uma compra exige mexer em duas Fichas e fazer o troco de cabeça. E o tesouro que ainda não é de ninguém não tem lugar.

## Solution

O aplicativo passa a ter cinco Sistemas, cada um completo: criação de personagem, evolução, Ficha calculada, Combate e Biblioteca com Efeitos, tudo em português. O Mestre escolhe o Sistema ao criar a Campanha, e as telas mostram as regras e os termos daquele Sistema.

Todo Personagem passa a ter Inventário, seja PC ou NPC, com Ficha completa ou simples, e a Campanha ganha um Inventário do grupo. Um Lojista é um NPC com itens À venda. Comprar, vender, dar e saquear são uma Transferência: o Mestre marca os itens, vê o total e confirma uma vez, e itens e dinheiro mudam de lugar juntos.

A entrega é em etapas, e o aplicativo continua utilizável ao fim de cada uma:

1. Inventário, no D&D 5e.
2. Separação entre o D&D 5e e o resto do aplicativo, sem mudança visível.
3. Tormenta 20.
4. Call of Cthulhu 7e.
5. Cyberpunk Red.
6. Pathfinder 2e.

## User Stories

### Inventário dos Personagens

1. Como Mestre, quero que todo Personagem tenha Inventário, inclusive um NPC de Ficha simples, para registrar o que qualquer um deles possui.
2. Como Mestre, quero que cada PC tenha o próprio Inventário, para saber quem carrega o quê.
3. Como Mestre, quero que o Inventário continue o mesmo quando um NPC troca de Ficha simples para completa, ou o contrário, para não perder itens.
4. Como Mestre, quero que os itens e moedas das Fichas que já tenho apareçam no novo Inventário, para não digitar nada de novo.
5. Como Mestre, quero acrescentar a qualquer Inventário itens da Biblioteca ou só com um nome, para registrar também o que não está nos livros.
6. Como Mestre, quero que equipar um item continue mudando a Ficha completa, para a CA e os ataques saírem certos.
7. Como Mestre, quero que os números de uma Ficha simples não mudem com o Inventário, para que continuem os do livro ou os que digitei.
8. Como Mestre, quero registrar o dinheiro de qualquer Personagem, na moeda do Sistema, para saber quanto cada um tem.
9. Como Mestre, quero ver a carga total conforme a regra do Sistema, sem penalidade automática, para decidir o que ela causa.
10. Como Mestre, quero que os itens de um Inventário apareçam em "onde é citado", para achar com quem está um item.

### Inventário do grupo

11. Como Mestre, quero um Inventário do grupo em cada Campanha, para guardar o que é de todos sem criar um NPC falso.
12. Como Mestre, quero acrescentar itens da Biblioteca e dinheiro ao Inventário do grupo, para registrar o tesouro encontrado após um Combate.
13. Como Mestre, quero passar itens do grupo para um PC e de volta, para repartir o tesouro.
14. Como Mestre, quero dividir o dinheiro do grupo por igual entre os PCs que eu marcar, para não fazer a conta à mão.
15. Como Mestre, quero que o que não dá para dividir fique com o grupo, para nenhuma moeda sumir.

### Lojistas

16. Como Mestre, quero marcar itens do Inventário de um NPC como À venda, para separar a mercadoria do que é de uso dele.
17. Como Mestre, quero que o preço venha da Biblioteca quando houver, para não consultar o livro.
18. Como Mestre, quero mudar o preço de um item À venda, para cobrar mais ou menos por ele.
19. Como Mestre, quero digitar o preço do que não tem um na Biblioteca, como os itens mágicos do D&D, para poder vendê-los.
20. Como Mestre, quero um ajuste geral de preços por Lojista, como +20%, para fazer um careiro ou um amigo do grupo sem editar item por item.
21. Como Mestre, quero dizer se um item À venda tem quantidade certa ou é sem limite, para tratar uma espada rara e um maço de flechas de formas diferentes.
22. Como Mestre, quero que o dinheiro do Lojista só seja controlado se eu o preencher, para não ter de inventar o caixa de cada um.
23. Como Mestre, quero abrir o que um Lojista vende a partir de um Marcador, de uma Nota ou da lista de Personagens, para atender os jogadores sem procurar.

### Transferências

24. Como Mestre, quero escolher o Lojista e quem compra, marcar vários itens com quantidades e ver o total antes de confirmar, para fechar a compra de uma vez.
25. Como Mestre, quero que o aplicativo desconte o dinheiro e faça o troco, para não converter moedas de cabeça.
26. Como Mestre, quero ser avisado quando o dinheiro não basta, sem que nada mude, para combinar outra coisa com o jogador.
27. Como Mestre, quero baixar o valor de uma compra antes de confirmar, até zero, para registrar pechinchas, fiado e presentes.
28. Como Mestre, quero que um PC venda itens a um Lojista com o valor sugerido pela regra do Sistema, para confirmar ou mudar o que o livro manda.
29. Como Mestre, quero dar itens ou dinheiro de um Personagem a outro sem cobrar, para registrar trocas entre jogadores.
30. Como Mestre, quero saquear um NPC derrotado, passando o que ele tem para um PC ou para o grupo, para não copiar item por item.
31. Como Mestre, quero que um item transferido chegue desequipado e sem sintonização, para que só valha na Ficha quando eu disser.
32. Como Mestre, quero transferir só parte de uma quantidade, para vender 5 de 20 flechas.
33. Como Mestre, quero desfazer a Transferência que acabei de confirmar, inteira, para corrigir um engano sem refazer as contas.

### Campanha e Sistemas

34. Como Mestre, quero escolher entre os cinco Sistemas ao criar uma Campanha, para usar as regras daquela mesa.
35. Como Mestre, quero que minhas Campanhas de D&D continuem abrindo e calculando igual, para não perder o que já fiz.
36. Como Mestre, quero que cada Campanha mostre só a Biblioteca do Sistema dela, para não misturar um goblin do D&D com o do Pathfinder.
37. Como Mestre, quero ser avisado, com o caminho para importar, quando um Sistema ainda não tem Pacotes, para entender por que a Biblioteca está vazia.
38. Como Mestre, quero que Mapas, Notas, Marcadores, links, busca, Lixeira e cópias de segurança funcionem igual em todos os Sistemas, para não reaprender o aplicativo.
39. Como Mestre, quero que as telas usem os termos do Sistema da Campanha, para ler "ocupação" no Cthulhu e "ancestralidade" no Pathfinder.
40. Como Mestre, quero exportar e importar Campanhas de qualquer Sistema, para levá-las a outro computador.

### Regras comuns a cada Sistema novo

41. Como Mestre, quero criar um Personagem passo a passo pelas regras do Sistema, para não esquecer nenhuma escolha.
42. Como Mestre, quero que a Ficha completa calcule os valores e mostre de onde vem cada parcela, para confiar no número.
43. Como Mestre, quero fixar qualquer valor calculado, para cobrir exceções da mesa.
44. Como Mestre, quero evoluir o Personagem como o livro manda, para que ele acompanhe a campanha.
45. Como Mestre, quero criar um NPC de Ficha simples a partir de um Inimigo do Sistema, para preparar adversários depressa.
46. Como Mestre, quero montar Encontros e conduzir o Combate na ordem de turnos e com as regras de dano do Sistema, para não fazer contas durante a luta.
47. Como Mestre, quero ver a dificuldade do Encontro e as recompensas quando o Sistema as define, para calibrar a sessão.
48. Como Mestre, quero digitar ou rolar no aplicativo qualquer rolagem do Sistema, para continuar usando dados físicos.
49. Como Mestre, quero aplicar o descanso ou a recuperação do Sistema, para recuperar tudo de uma vez.
50. Como Mestre, quero cadastrar Conteúdo próprio com Efeitos em qualquer Sistema, para incluir minhas criações em todas as mesas.
51. Como Mestre, quero consultar em texto as condições e os subsistemas que o aplicativo não conduz, para não abrir o PDF.

### Tormenta 20

52. Como Mestre, quero criar Personagens com raça, classe, origem, devoção e poderes, para usar as regras de construção do livro.
53. Como Mestre, quero controlar PV e pontos de mana, para saber o que cada um ainda pode usar.
54. Como Mestre, quero que perícias, defesa, resistências e ataques saiam calculados por nível, para não refazer a Ficha a cada um.
55. Como Mestre, quero registrar magias e os aprimoramentos delas, para consultar custo e efeito na hora.
56. Como Mestre, quero registrar dinheiro em Tibares, para as compras seguirem o livro.

### Call of Cthulhu 7e

57. Como Mestre, quero escolher a época ao criar a Campanha, anos 1920 ou atual, para que preços, dinheiro inicial e itens oferecidos sejam os certos.
58. Como Mestre, quero criar investigadores com características, ocupação e pontos de perícia, para seguir a criação do livro.
59. Como Mestre, quero que cada teste mostre os valores normal, difícil e extremo, com dados de bônus e de penalidade, para julgar o resultado na hora.
60. Como Mestre, quero controlar sanidade, sorte, pontos de magia e PV, com avisos de ferimento grave e insanidade, para não deixar passar um limite.
61. Como Mestre, quero marcar as perícias usadas com sucesso e fazer a fase de desenvolvimento, para evoluir investigadores sem nível nem XP.
62. Como Mestre, quero que dinheiro, bens e Nível de Gasto venham do Nível de Crédito, para não os calcular à mão.
63. Como Mestre, quero que uma compra dentro do Nível de Gasto não desconte nada, para seguir o livro.

### Cyberpunk Red

64. Como Mestre, quero criar Personagens com Papel, atributos, perícias e histórico de vida, para usar as regras de criação do livro.
65. Como Mestre, quero registrar o cyberware instalado e a perda de humanidade, para que Empatia e Ficha acompanhem.
66. Como Mestre, quero controlar PV, estado de ferimento, ferimentos críticos e a proteção que a armadura vai perdendo, para conduzir tiroteios.
67. Como Mestre, quero evoluir perícias e habilidade de Papel com pontos de melhoria, para seguir a evolução do livro.
68. Como Mestre, quero registrar dinheiro em eurodólares, para as compras seguirem o livro.

### Pathfinder 2e

69. Como Mestre, quero criar Personagens com ancestralidade, herança, biografia, classe e talentos, para usar as regras de criação do livro.
70. Como Mestre, quero que os graus de proficiência alimentem perícias, defesas, ataques e CDs, para que a Ficha acompanhe cada nível.
71. Como Mestre, quero que os talentos de arquétipo e de multiclasse entrem como os demais, para oferecer todas as opções dos livros.
72. Como Mestre, quero que o Combate mostre o grau de sucesso, a penalidade por ataques múltiplos e as condições com valor, para não as controlar à parte.
73. Como Mestre, quero registrar a carga em Volume, para seguir o livro.

### Conteúdo dos livros

74. Como Mestre, quero todos os itens de regras dos livros da pasta em português, para consultar tudo no aplicativo.
75. Como Mestre, quero ver o nome original em inglês e a Referência de cada item, para achá-lo no livro.
76. Como Mestre, quero que os termos sejam os mesmos em todos os livros de um Sistema, para não ver uma regra com dois nomes.
77. Como Mestre, quero medidas em metros e quilos, para usar as mesmas unidades em todas as mesas.
78. Como Mestre, quero importar os Pacotes de um Sistema de uma vez, para preparar o aplicativo depressa.

## Implementation Decisions

### Sistemas

- Cada Sistema é escrito no código, em um módulo próprio dentro do módulo de regras. Não há construtor de Sistemas nem fórmulas livres. Veja o ADR 0002.
- O que é comum não conhece nenhum Sistema: Campanha, Mapas, Marcadores, Notas, links, busca, Lixeira, cópias de segurança, exportação, gravação, Inventário e Transferência.
- Pertencem ao Sistema: tipos de item da Biblioteca e a validação deles, criação e evolução, cálculo da Ficha, formato da Ficha simples, Efeitos, condições, moedas, carga, preços sugeridos, rolagens, regras do Combate, descanso, dificuldade e recompensas.
- A separação é feita movendo o D&D 5e para trás dessa divisão antes de existir o segundo Sistema. Os testes atuais devem continuar passando sem mudar o que esperam. A divisão é ajustada com o Tormenta 20 e com o Cthulhu, que não tem classe nem nível; nada é previsto para Sistemas além dos cinco.
- Os identificadores de Biblioteca, os arquivos de Conteúdo próprio e os Pacotes são separados por Sistema. O Pacote já declara o dele. Um Pacote de Sistema desconhecido é recusado com uma mensagem que diga isso.
- O Sistema não muda depois de criada a Campanha. O mesmo vale para a época no Cthulhu, que é gravada na Campanha.
- A escolha entre XP e marco só aparece nos Sistemas em que faz sentido. O Cthulhu evolui pela fase de desenvolvimento.
- Multiclasse fica fora de todos os Sistemas, inclusive mais de um Papel no Cyberpunk. No Pathfinder, os talentos de multiclasse são talentos e entram.
- O aplicativo conduz criação, evolução, Combate, descanso ou recuperação, magia, sanidade e humanidade. Os demais subsistemas entram como texto consultável: perseguições, invasão de redes e regras opcionais do Gamemastery Guide, entre outros.

### Inventário

- O Inventário passa a ser do Personagem, e não da Ficha completa. Há um só por Personagem, qualquer que seja a Ficha em uso.
- A versão do formato dos Personagens sobe, com migração: itens e moedas da Ficha completa passam ao Inventário do Personagem com os mesmos identificadores de linha, porque escolhas e Valores fixados os citam.
- O Inventário do grupo é da Campanha, criado vazio, e entra em gravação, cópias de segurança, exportação e links como o resto dela.
- Uma linha do Inventário guarda, além do que já tem: se está À venda, o preço definido pelo Mestre, se houver, e se a quantidade é sem limite. O último só vale para o que está À venda.
- O Personagem guarda o ajuste geral de preços. O dinheiro dele distingue "não controlado", que é diferente de zero.
- O preço de venda é o definido pelo Mestre; sem ele, o da Biblioteca com o ajuste geral. Sem nenhum dos dois, o item pode estar À venda, mas exige um valor na hora da compra.
- Equipar e sintonizar só afetam a Ficha completa.
- Cada Sistema diz quais são as suas moedas, quanto valem entre si e como se escreve um valor. Um valor é guardado na menor unidade, em número inteiro, para o troco não ter arredondamento.

### Transferência

- É uma única ação do módulo de regras: origem, destino, linhas com quantidades e valor pago. Vale inteira ou não vale: uma recusa não muda nada.
- Origem e destino podem ser qualquer Personagem ou o grupo.
- O módulo oferece uma consulta que, para a mesma escolha, dá o total sugerido, o que falta e o troco, para a tela mostrar antes de confirmar.
- A linha que chega é nova, desequipada, sem sintonização e fora de venda. Se o destino já tem uma igual e simples, as quantidades se somam. As escolhas e os Valores fixados da linha que sai por inteiro são descartados, como já acontece ao retirar um item.
- De um item sem limite nada é descontado da origem.
- Quem tem dinheiro não controlado sempre pode pagar, e o que recebe não é somado.
- Só a última Transferência pode ser desfeita, e só enquanto nenhum dos dois Inventários tiver mudado depois dela. Não há histórico.
- Dividir o dinheiro do grupo é uma ação própria, com a mesma regra de desfazer.
- No Cthulhu, a compra até o Nível de Gasto do investigador não desconta nada.
- Exemplares de Inimigo no Combate não têm Inventário.

### Interface

- A tela do Personagem mostra o Inventário nas duas Fichas. A do grupo fica na Campanha, junto dos Personagens.
- A tela de compra mostra os itens À venda, quem compra, as quantidades, o total e um só botão de confirmar.
- As telas de Ficha, criação e cadastro são de cada Sistema. As peças comuns, como campos, rolagens e resumos, são compartilhadas.
- Valem as decisões anteriores: português, a partir de 1024 px, CSS próprio e nenhuma regra na interface.

### Produção do conteúdo

- Valem os PDFs de `livros/Novos Livros`, na edição em que estão: Pathfinder 2e anterior ao Remaster e Tormenta 20 v1.0. A errata do Cyberpunk Red é aplicada.
- A prévia de 24 páginas do Gamemastery Guide fica fora se o livro completo a contiver, o que se confere antes da conversão.
- Entram todos os itens de regras. Ficam fora os textos de ambientação e as aventuras prontas, como as do capítulo 15 do Keeper Rulebook.
- Tudo o que está em inglês é traduzido, com o nome original guardado e um glossário por Sistema. Pés e libras viram metros e quilos; o Volume do Pathfinder continua como está.
- A ferramenta de conversão atual é estendida para receber o Sistema do livro. Valem as mesmas proteções: PDFs, textos e Pacotes ficam em `livros/`, fora do Git.
- Dentro de um Sistema, o item repetido em dois livros vale pela versão mais recente, e um Pacote nunca muda o item de outro (ADR 0001).
- Só o D&D 5e traz conteúdo no instalador, o recorte do SRD. Os outros vêm vazios até a importação.

## Testing Decisions

- Vale o princípio da spec anterior: o teste executa ações e confere consultas, como o Mestre perceberia, sem olhar estruturas internas.
- **Continua havendo uma única seam: a interface pública do módulo de regras**, com armazenamento em memória, dados predefinidos, relógio fixo e identificadores previsíveis. Nenhum Sistema ganha uma seam própria. Os testes em `testes/regras` são o modelo.
- Comportamentos cobertos:
  - **Inventário**: Ficha simples e completa, troca de Ficha, Inventário do grupo, itens à venda, preço e ajuste geral, dinheiro não controlado.
  - **Transferência**: vários itens, quantidade parcial, item sem limite, troco, dinheiro insuficiente sem nenhuma mudança, preço zero, venda ao Lojista, saque, item equipado e desfazer.
  - **Divisão do dinheiro**: sobra que fica com o grupo e PCs não marcados.
  - **Migração**: uma Campanha da versão atual abre com os mesmos itens, moedas, escolhas e Valores fixados.
  - **Separação**: os testes atuais do D&D 5e passam com os mesmos resultados esperados.
  - **Cada Sistema**: criação, cálculo, evolução, Combate, descanso, Conteúdo próprio com Efeitos e recusa de Pacote de outro Sistema.
- Os resultados esperados das regras vêm dos exemplos dos livros ou de contas feitas à mão, nunca da saída do programa. Os textos usados nos testes são inventados.
- A interface e a camada nativa seguem conferidas à mão, no aplicativo rodando no Windows.
- A conversão de cada livro passa pela validação e pela amostra conferida com o PDF, como nos anteriores.

## Out of Scope

- Sistemas criados pelo Mestre, fórmulas livres e scripts.
- Outros Sistemas além dos cinco, o Pathfinder 2e Remaster e as regras de 2024 do D&D.
- Multiclasse.
- Telas próprias para perseguições, invasão de redes e demais subsistemas.
- Aventuras prontas e textos de ambientação dos livros novos.
- Loja como item separado de um NPC.
- Histórico de Transferências.
- Transferências entre Campanhas.
- Inventário e saque de exemplares de Inimigo.
- Baixa automática de munição e consumíveis.
- Penalidade automática por carga.
- Converter uma Campanha ou um Personagem de um Sistema para outro.

## Further Notes

- As issues devem separar **programa** e **conteúdo**, como na primeira versão. São cerca de 3.800 páginas nos livros novos: 2.200 de Pathfinder, 730 de Cthulhu, 460 de Cyberpunk e 400 de Tormenta.
- Antes de converter um livro inteiro, valide o formato do Pacote e a lista de Efeitos do Sistema com um recorte pequeno e variado. Mudá-los depois obriga a refazer conteúdo.
- O maior risco é a separação do D&D 5e: 43 módulos de regras importam direto o dele. Convém fazê-la em passos pequenos, com todos os testes passando em cada um.
- Os PDFs novos têm texto extraível, conferido por amostragem de páginas. A qualidade da extração, como acentos e ordem das colunas, ainda não foi avaliada livro a livro.
- As user stories de cada Sistema descrevem o essencial. Os detalhes de regra devem ser lidos no livro ao detalhar as issues; onde a story divergir do livro, vale o livro.
- Pontos definidos nesta spec sem discussão prévia, que o Mestre pode corrigir:
  - O limite para desfazer uma Transferência.
  - Somar as quantidades quando o destino já tem um item igual.
  - Abrir a venda a partir de Marcadores e Notas.
  - Não somar o que recebe quem tem dinheiro não controlado.
  - Não poder mudar a época do Cthulhu depois de criada a Campanha.
