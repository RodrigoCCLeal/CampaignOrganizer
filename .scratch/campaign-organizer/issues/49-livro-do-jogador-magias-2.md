# 49: Conteúdo: Livro do Jogador, magias de nível 4 a 9

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As magias de 4º a 9º nível entram na Biblioteca, com as listas de cada classe.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 159 magias, além das 4 que já estavam prontas: 35 de 4º nível, 42 de 5º, 32 de 6º, 20 de 7º, 18 de 8º e 16 de 9º, 163 no total. O Pacote do Livro do Jogador tem agora 666 itens; os 507 de antes não mudaram.
- Lista: o livro tem 361 magias, todas com descrição e todas em alguma lista. As listas das oito classes foram comparadas uma a uma com o Pacote, sem diferença.
- Amostra: as 19 magias desta issue sorteadas pelo relatório e as 6 com tabela, conferidas campo a campo com a imagem da página, sem erro de extração. As 159 foram relidas inteiras, e um script confirmou que todas as palavras de cada descrição estão no item, menos os cabeçalhos de duas tabelas.
- Os dados foram ainda comparados com uma tabela da edição original, escrita de memória, só para saber o que olhar.
- Tabelas: Animar Objetos, Confusão, Controlar o Clima, Criação, Reencarnação e Teletransporte viraram um título e uma lista. Não há outras.

Diferenças resolvidas:

- **Lista e descrição.** Muralha de Pedra e Telepatia são de evocação, como dizem as listas. Banquete de Heróis e Enfraquecer Intelecto têm duas grafias, uma em cada lista: as classes foram somadas, senão a magia perderia uma.
- **Descrição.** São 24 correções em `correcoes.json`, cada uma vista na imagem da página e com o motivo:
  - alcance de Banimento e Barreira de Lâminas, e componente de Semiplano;
  - medidas de Aprisionamento, Arca Secreta de Leomund, Comunhão com a Natureza, Criar Passagem, Muralha de Gelo e Proibição;
  - teste de resistência de Antipatia/Simpatia e de Malogro, e dado de dano de Onda Destrutiva;
  - sentido invertido em Mover Terra;
  - as duas escolas acima e palavras ou pontuação trocadas em Aprisionamento, Campo Antimagia, Conhecimento Lendário, Conjurar Fada, Inverter a Gravidade, Regeneração e Teletransporte.
- O SRD 5.1 completo não está no projeto: onde a correção depende dele, o motivo diz que veio de memória. Os outros erros de português ficaram como no livro.

Em aberto, como no livro, para o usuário decidir (o que se diz do original é de memória):

- **Conjurar Elemental:** faltam a frase sobre as estatísticas e o trecho "Em Níveis Superiores" (nível de desafio +1 por nível de espaço acima do 5º).
- **Projetar Imagem:** falta a parte de mover a cópia e fazê-la agir com uma ação.
- **Muralha de Energia e Muralha de Gelo:** a frase do formato junta duas opções. No original, a cúpula ou esfera tem até 3 metros de raio, e os dez painéis são a opção plana.
- **Símbolo:** a opção Discórdia pede resistência de Sabedoria; no original, creio que seja de Constituição.
- **Criar Mortos-Vivos:** as "aparições" devem ser os "wights", que o Manual dos Monstros em português chama de Inumano; lá, Aparição é outra criatura, mais forte.
- **Cubos:** o livro costuma escrever "X metros cúbicos" ou "quadrados" para um cubo ou quadrado de X metros de lado, também nas magias até o 3º nível.

Para as issues 55 e 57, em `livros/conversao/magias.py`: `com_tabela` e `tabela_simples` tratam uma magia com tabela. Exemplos em `livro-do-jogador/magias_4a9.py`, que tem os mesmos comandos de `magias_0a3.py` e mais `ler <de> <ate>`, que mostra o resultado sem gravar.
