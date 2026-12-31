# 12: Biblioteca, Pacotes e Conteúdo próprio por Sistema

Status: ready-for-agent
Blocked by: 11

Spec: `.scratch/sistemas-e-inventario/spec.md` (histórias 35, 36)

## O que construir

A Biblioteca deixa de conhecer só o D&D 5e: tipos de item, validação, cadastro e Efeitos vêm do Sistema.

## Bloqueada por

- 11: Divisão entre o comum e o Sistema

## Critérios de aceite

- [ ] Cada Campanha mostra só a Biblioteca e o Conteúdo próprio do seu Sistema
- [ ] Um Pacote é validado pelas regras do Sistema que declara, e um de Sistema desconhecido é recusado com uma mensagem que diz isso
- [ ] Pacotes e Conteúdo próprio já gravados continuam valendo, com os mesmos identificadores
- [ ] Testes pela interface pública cobrem o Pacote de Sistema desconhecido
- [ ] Os testes do D&D 5e passam sem mudar o resultado esperado, e nada muda na tela
