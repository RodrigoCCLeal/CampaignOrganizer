# 15: Biblioteca: demais tipos e formato dos Efeitos

Status: done
Blocked by: 14

Spec: `.scratch/campaign-organizer/spec.md` (histórias 65)

## O que construir

A Biblioteca passa a mostrar também raças e sub-raças, classes, subclasses, antecedentes, talentos, equipamentos e itens mágicos, com seus Efeitos descritos. O recorte do SRD traz uma classe conjuradora e uma marcial completas.

## Bloqueada por

- 14: Biblioteca: consultar Inimigos e magias

## Critérios de aceite

- [x] Cada tipo tem sua tela de consulta e seus filtros
- [x] Os Efeitos seguem a lista fechada da spec, com o nível em que passam a valer
- [x] Guerreiro e Mago do SRD, com uma subclasse cada, estão descritos do nível 1 ao 20 só com Efeitos e texto
- [x] O que não couber em Efeitos está como texto, e as lacunas da lista estão anotadas em `## Comments`
- [x] Testes pela interface pública cobrem a validação dos Efeitos, inclusive a recusa de Efeito desconhecido

## Comments

- O formato dos Efeitos está em `src/regras/efeitos.ts` e resumido em `docs/desenvolvimento.md`.
- Lacunas da lista de Efeitos, encontradas no recorte do SRD. Nestes casos, a regra está só no texto do item:
  - vantagem e desvantagem (Resiliência Anã, Ancestral Feérico, Imobilizador, estilo Proteção);
  - margem de acerto crítico (Crítico Aprimorado e Crítico Superior);
  - número de ataques por ação (Ataque Extra);
  - metade do bônus de proficiência em testes sem proficiência (Atletismo Extraordinário);
  - bônus que depende de uma situação, fora as de armadura e de arma já previstas (Especialização em Rochas, Combate com Armas Grandes, Combate com Duas Armas, benefícios do Cinto dos Anões para quem não é anão, Evocação Potencializada);
  - valor que passa a ser um número, em vez de somar (Manoplas de Força do Ogro: Força 19);
  - dano e cura em dados (Retomar o Fôlego, Sobrevivente, Arma de Sopro, Poção de Cura);
  - cargas que voltam ao amanhecer, com dado, e magia com CD própria do item (Varinha de Bolas de Fogo);
  - mudança em como uma magia funciona (Esculpir Magias, Truque Potente, Sobrecarga);
  - sentidos, como a visão no escuro, e idiomas. No antecedente, os idiomas têm um campo de texto.
- Ainda sem lugar próprio, para quando os livros forem convertidos: recurso sem limite de usos (Fúria no 20º nível) e colunas próprias da tabela de uma classe, além das de conjuração. Até lá, vão para o texto.
- Recuperação Arcana é "uma vez por dia" no SRD. Ela está como recurso de descanso longo, e quanto recupera está no texto.
- O pré-requisito de um talento é texto: o aplicativo mostra, mas não confere.
- O recorte tem os equipamentos citados por Guerreiro, Mago, Anão e Alto Elfo, para que os nomes apareçam em português. Pesos usam 1 libra = 0,5 kg, e distâncias, 5 pés = 1,5 m, como o Livro do Jogador em português.
