# 36: Dano e cura no Combate

Status: done
Blocked by: 25, 34

Spec: `.scratch/campaign-organizer/spec.md` (histórias 93-95)

## O que construir

O Mestre aplica dano ou cura a um ou vários alvos, com valor sugerido e confirmação.

## Bloqueada por

- 25: PV, espaços, recursos e condições na Ficha completa
- 34: Desfazer e retomar o Combate

## Critérios de aceite

- [x] Dano digitado ou rolado, com tipo e opção de metade por alvo
- [x] A sugestão considera resistência, imunidade e vulnerabilidade e mostra o motivo
- [x] O valor pode ser corrigido, e nada muda antes de confirmar
- [x] Em Personagens, o PV alterado é o da própria Ficha
- [x] A ação pode ser desfeita, inclusive na Ficha
- [x] Testes pela interface pública cobrem vários alvos, metade com resistência e desfazer

## Comments

- **Sugestão e confirmação no mesmo painel**, "Dano ou cura", na tela do Combate. A sugestão se refaz a cada mudança; os PV só mudam em "Aplicar". O valor de cada alvo pode ser corrigido, e a correção some se o dano mudar.
- **Conta de 2014, por tipo de dano**: metade, resistência e vulnerabilidade, nesta ordem, sempre para baixo; a imunidade zera. Com dois tipos, a metade é de cada um: 7 cortante e 7 de fogo dão 3 + 3. Uma resistência repetida reduz uma vez só.
- **Defesas com condição** ("de ataques não mágicos") nunca são descontadas: o aviso diz qual é e o total que ela daria. O app não sabe se o ataque é mágico ou de prata.
- **Petrificado** conta como resistência a todo dano. A imunidade a veneno da condição não é aplicada: o texto não diz se ela inclui o dano de veneno, e o Mestre corrige.
- **Avisos** também para dano sem tipo, Inimigo ausente da Biblioteca e Ficha com algo ausente dela.
- **Rolar**: uma fórmula em cada dano ou, com um clique, os danos de quem está no turno, que já trazem o tipo. Com dados físicos, a bandeja pede os valores.
- **Cura** também aceita a metade (história 93) e não tem tipo.
- **Para as issues 37 e 38**: a ação `dano` guarda, por alvo, `valor` (o dano final) e `excedente` (o que passou de 0), e inclui quem já estava em 0 PV. Se foi crítico não é guardado: não há onde o Mestre dizê-lo, e a 38 acrescenta o campo.
- `combate.json` passou à versão 3. Os das versões 1 e 2 continuam abrindo.
