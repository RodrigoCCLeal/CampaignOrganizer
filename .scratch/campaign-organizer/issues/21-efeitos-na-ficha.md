# 21: Efeitos aplicados na Ficha

Status: ready-for-agent
Blocked by: 20

Spec: `.scratch/campaign-organizer/spec.md` (histórias 26, 34)

## O que construir

Os Efeitos de raça, classe, subclasse, antecedente e talentos entram no cálculo conforme o nível, e o resto aparece como texto.

## Bloqueada por

- 20: Ficha completa com o cálculo base

## Critérios de aceite

- [ ] Todos os tipos de Efeito da lista da spec funcionam na Ficha
- [ ] Efeitos com escolha registram a opção do Mestre
- [ ] Não há tratamento especial por classe no código
- [ ] Características situacionais aparecem como texto na Ficha
- [ ] Testes pela interface pública cobrem cada tipo de Efeito e as duas classes do recorte em níveis diferentes
