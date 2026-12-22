# 21: Efeitos aplicados na Ficha

Status: done
Blocked by: 20

Spec: `.scratch/campaign-organizer/spec.md` (histórias 26, 34)

## O que construir

Os Efeitos de raça, classe, subclasse, antecedente e talentos entram no cálculo conforme o nível, e o resto aparece como texto.

## Bloqueada por

- 20: Ficha completa com o cálculo base

## Critérios de aceite

- [x] Todos os tipos de Efeito da lista da spec funcionam na Ficha
- [x] Efeitos com escolha registram a opção do Mestre
- [x] Não há tratamento especial por classe no código
- [x] Características situacionais aparecem como texto na Ficha
- [x] Testes pela interface pública cobrem cada tipo de Efeito e as duas classes do recorte em níveis diferentes

## Comments

### O que ficou decidido

- `personagens.json` passou à versão 7, com `subclasses` (uma por classe), `antecedente` e `decisoes`. Cada decisão guarda `origem`, `chave`, `nivel`, `vez` e `opcoes`.
- O que deixa de valer ao baixar o nível, trocar a classe ou perder um item continua guardado e volta a valer depois. Trocar a raça ainda retira a sub-raça.
- Uma opção só se repete com `repetir`, também em outro nível. Por isso, "Incremento ou talento" ganhou `repetir` no SRD, que passou à `versao` 3.
- `Talento` ganhou o campo opcional `repetivel`, para os que podem ser escolhidos mais de uma vez.
- Talentos entram só pelas escolhas que os oferecem; não há talento avulso dado pelo Mestre.
- A CA é a sem armadura. O que depende de armadura aparece à parte do número (issue 23). Magias (24) e gasto de recursos (25) aparecem só como o que o Efeito dá.
- Limite conhecido: se uma mesma escolha pedir dois talentos e os dois forem o mesmo talento repetível, trocar o primeiro faz o segundo assumir as escolhas dele. Nenhum item do SRD chega a isso.
