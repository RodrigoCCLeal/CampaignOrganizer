# 44: Conteúdo: ferramenta de conversão dos livros

Status: done
Blocked by: 17, 21

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Uma ferramenta fora do app transforma um trecho de livro em Pacote validado, em lotes que podem ser interrompidos e retomados. É provada com um recorte do Livro do Jogador.

## Bloqueada por

- 17: Importar Pacotes e usar a versão mais recente
- 21: Efeitos aplicados na Ficha

## Critérios de aceite

- [x] Extrai texto com página de origem e grava tudo só em `livros/`
- [x] Registra o progresso por lote, para continuar em outra sessão sem refazer
- [x] Usa a mesma validação do módulo de regras
- [x] Gera um relatório de itens faltando, repetidos e suspeitos, e uma amostra para conferência
- [x] Há um glossário de termos traduzidos, baseado no Livro do Jogador, usado por todos os livros
- [x] Uma classe, uma raça e 10 magias do Livro do Jogador foram convertidas e importadas no app

## Comments

- O uso está em `docs/conversao-dos-livros.md`: o que a ferramenta faz, o que faz quem converte, os arquivos, as convenções de um item e o estado de cada PDF.
- O texto de todos os PDFs de `livros/Regras` e o de Curse of Strahd já estão extraídos em `livros/conversao/`. O Costa da Espada não tem texto: só imagem (issue 63).
- Cada livro é um só Pacote, que cresce de uma issue para outra. O do Livro do Jogador já tem a classe Bárbaro (com as duas subclasses), a raça Elfo (com as três sub-raças) e 10 magias: não refaça. Acrescente os outros itens a `esperados.json` e rode `dividir`.
- Dos itens que o SRD do app também tem (Elfo, Alto Elfo, Bola de Fogo), vale a versão do Livro do Jogador, sem duplicar.
- O app não tem recurso sem limite de usos nem as colunas próprias da tabela de uma classe: ficam no texto da característica.
