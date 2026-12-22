# 42: Exportar e importar Campanha

Status: done
Blocked by: 17, 19

Spec: `.scratch/campaign-organizer/spec.md` (histórias 10-12)

## O que construir

O Mestre leva uma Campanha inteira para outro computador em um único `.zip`.

## Bloqueada por

- 17: Importar Pacotes e usar a versão mais recente
- 19: Links para Inimigos e outros itens da Biblioteca

## Critérios de aceite

- [x] O arquivo tem a Campanha, as imagens, o Conteúdo próprio usado e a lista de Pacotes necessários
- [x] Pacotes ausentes são listados ao importar, sem impedir a abertura
- [x] Se a Campanha já existir, o app pergunta entre substituir e criar uma cópia
- [x] Conteúdo próprio diferente com o mesmo identificador também é perguntado, nunca sobrescrito em silêncio
- [x] Um `.zip` danificado ou com caminhos para fora da pasta é recusado
- [x] Testes pela interface pública cobrem ida e volta e os conflitos
