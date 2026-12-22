# 44: Conteúdo: ferramenta de conversão dos livros

Status: ready-for-agent
Blocked by: 17, 21

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Uma ferramenta fora do app transforma um trecho de livro em Pacote validado, em lotes que podem ser interrompidos e retomados. É provada com um recorte do Livro do Jogador.

## Bloqueada por

- 17: Importar Pacotes e usar a versão mais recente
- 21: Efeitos aplicados na Ficha

## Critérios de aceite

- [ ] Extrai texto com página de origem e grava tudo só em `livros/`
- [ ] Registra o progresso por lote, para continuar em outra sessão sem refazer
- [ ] Usa a mesma validação do módulo de regras
- [ ] Gera um relatório de itens faltando, repetidos e suspeitos, e uma amostra para conferência
- [ ] Há um glossário de termos traduzidos, baseado no Livro do Jogador, usado por todos os livros
- [ ] Uma classe, uma raça e 10 magias do Livro do Jogador foram convertidas e importadas no app
