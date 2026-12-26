# 38: Testes contra a morte, reações e ações lendárias

Status: done
Blocked by: 36

Spec: `.scratch/campaign-organizer/spec.md` (histórias 99, 100)

## O que construir

O Mestre acompanha PCs caídos e o uso de reações e ações lendárias.

## Bloqueada por

- 36: Dano e cura no Combate

## Critérios de aceite

- [x] Um PC com 0 PV registra sucessos e falhas; dano, crítico, 1 e 20 seguem as regras de 2014
- [x] Reações e ações lendárias podem ser marcadas e voltam no momento certo do turno
- [x] As ações podem ser desfeitas
- [x] Testes pela interface pública cobrem os casos acima

## Comments

- **Onde ficam**: os testes contra a morte só existem no Combate. A Ficha guarda os 0 PV, como antes. Ao encerrar, a confirmação lista quem está caído (com sucessos e falhas), estável ou morto, também entre os que saíram, para o Mestre resolver ou anotar antes.
- **Quem registra**: o Mestre, com um clique. "Rolar" usa a Bandeja, no app ou com o dado digitado, e oferece "Registrar 14: sucesso"; rolar de novo troca a oferta, sem registrar duas vezes. Sem a Bandeja, há "Sucesso", "Falha", "Deu 1" e "Deu 20".
- **Modificador**: só os Efeitos com bônus em todas as salvaguardas, na Ficha completa. Em 10 ou mais conta o total; no 1 e no 20, o dado.
- **O lembrete** vem no começo do turno de quem está com 0 PV e espera o registro mesmo que o turno passe; com mais de um à espera, diz quantos. Quem cai no próprio turno testa no seguinte.
- **Dano com 0 PV**: uma falha, ou duas com "Crítico", que só aparece no painel de dano para quem já está caído ou estável. Dano absorvido inteiro pelos PV temporários não é falha. O crítico da rolagem de ataque não é aproveitado: ela não se liga a um alvo.
- **Morte instantânea**: a ação guarda se o excedente chegou aos PV máximos, que podem mudar depois. Sem PV máximos conhecidos, em uma Ficha incompleta, ela não é percebida.
- **Morto**: a cura avisa, e é aplicada se o Mestre confirmar; então ele volta com os testes zerados.
- **NPCs**: pela regra, morrem com 0 PV. Em cada um, o Mestre pode ligar "Usar testes contra a morte", até o fim do Combate. Inimigos nunca os fazem.
- **Inconsciente** não é marcado sozinho ao cair, nem tirado ao voltar: o texto do teste diz que ele está assim, e o Mestre marca a condição se quiser.
- **PV mudados direto na Ficha** contam enquanto estiverem assim. Limitação: levantado e derrubado de novo, as duas vezes direto na Ficha e na mesma luta, ele volta aos sucessos e falhas que tinha.
- **Reação**: um botão na linha de cada Participante, que volta sozinho no começo do turno dele. **Ações lendárias**: quantas e quais vêm do Inimigo ou da Ficha simples do NPC; cada opção soma o seu custo, passar do limite só avisa, e "Devolver 1" corrige. Não há lembrete delas a cada turno, que seria ruído.
- **O começo do turno** é contado por Participante (`turnos`), e por isso vale igual com "Próximo turno", saída de quem agia, "Turno anterior", mudança de ordem e desfazer. Quem passa uma rodada fora da luta volta com a reação e as ações lendárias, sem testes acumulados.
- **Resistência Lendária** ficou de fora: é por dia, e nos Pacotes é só um traço com nome e texto, sem um campo próprio para contar.
- `combate.json` passou à versão 6; os das versões 1 a 5 continuam abrindo, e um dano sem o campo de crítico vale como não crítico.
