# 12: Exclusão com aviso e Lixeira

Status: done
Blocked by: 11

Spec: `.scratch/campaign-organizer/spec.md` (histórias 106-110)

## O que construir

Excluir um item avisa onde ele é usado e o manda para a Lixeira da Campanha, de onde pode voltar.

## Bloqueada por

- 11: Links do Marcador com resumo na barra lateral

## Critérios de aceite

- [x] O aviso lista os itens que apontam para o excluído
- [x] Links para ele aparecem como "item excluído"
- [x] Restaurar reativa todos os links
- [x] Apagar de vez pede confirmação e remove também a imagem, se nenhum outro item a usar
- [x] Testes pela interface pública cobrem excluir, restaurar e apagar de vez

## Comments

- A Lixeira fica no próprio arquivo de cada tipo, em uma segunda lista (`lixeira`), e não em um arquivo novo. Assim, excluir e restaurar são uma única gravação, e nenhuma falha deixa o item nos dois lugares ou em nenhum.
- Os links que partem de um item na Lixeira não contam como citação nem aparecem no aviso. Eles voltam a contar quando o item é restaurado.
- "Lixeira" fica no pé do menu, fora da lista de telas da história 111.
- Trocar ou retirar uma imagem continua deixando o arquivo antigo em `imagens/`, sem uso. Só apagar um item de vez apaga imagens, e só a que ele usava naquele momento.
- Uma cópia de segurança antiga (issue 13) pode citar uma imagem já apagada de vez. O item volta com o aviso de que o arquivo falta, e um Mapa não pode ser preparado.
