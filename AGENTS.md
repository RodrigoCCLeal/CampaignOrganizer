# AGENTS.md

- Responda sempre em **português**, inclusive em issues, commits e comentários.
- O `README.md` na raiz é o tutorial de instalação e de importação de conteúdo, para quem usa o app. Pode ser alterado: mantenha-o em dia quando mudar algo que ele explica.

## Variáveis do projeto

- Descrição: `Preciso de um organizador de campanha de rpg que rode localmente na minha máquina sem qualquer conexão com a internet. Deve ser possível criar ou carregar campanhas, escolhendo o sistema para aquela mesa. Para nosso escopo inicial teremos o D&D 5e, de 2014, como sistema ja carregado no sistema. O usuario deve ser capaz de criar:  personagens, sendo diferenciaveis como NPC ou PC, contendo ficha, imagem e anotações; mapas, em que terão uma imagem e o usuario pode criar marcadores, cada marcador abre uma barra lateral com anotações e links para outras telas do aplicativo`
- Slugs (nome das pastas em `.scratch/`): `campaign-organizer` (primeira versão) e `sistemas-e-inventario` (novos Sistemas e Inventário)
- Stack: `Tauri 2 + Svelte + TypeScript`
- Pasta do app: `D:\CampaignOrganizer`
- Persistência: `json`
- Restrições já decididas:
  - Funciona sem internet; sem servidor, sem contas de usuário e sem login.
  - Roda primariamente em Windows. Rodar também em Ubuntu é desejável, não obrigatório, assim como ser leve o bastante para um laptop com Intel Celeron e 2 ou 4 GB de RAM.
  - Regras de negócio em módulo separado da interface, testável sem ela.
  - Interface em português, desktop-first (a partir de 1024 px de largura), com CSS próprio e sem biblioteca de UI.
  - Imagens ficam como arquivos; o JSON guarda só a referência.
  - Gravação segura: escrever em arquivo temporário e depois substituir o original.
  - Sistemas: D&D 5e (2014), já pronto, e, na ordem, Tormenta 20 (v1.0), Call of Cthulhu 7e, Cyberpunk Red e Pathfinder 2e (anterior ao Remaster), cada um completo e escrito no código (ADR 0002).
  - Conteúdo dos Sistemas novos: o que for extraído dos PDFs de `livros/Novos Livros`, tudo em português. O instalador não traz nada deles.
  - Conteúdo de D&D 5e (2014) carregado no app: o que for extraído dos livros do usuário, tudo em português. Do SRD 5.1 (CC-BY-4.0, com atribuição) entra só um recorte pequeno, para desenvolvimento e testes. Uso pessoal, sem distribuição.
  - O usuário pode cadastrar conteúdo próprio: inimigo, raça, classe, subclasse etc.
  - PDFs dos livros e conteúdo extraído deles ficam em `livros/`, fora do Git. O app não abre os PDFs; mostra só a referência escrita (livro e página) ou o texto.
  - A primeira versão inclui o conteúdo de todos os livros de regras em `livros/Regras` e a campanha Curse of Strahd pronta para uso. Phandelver fica de fora.
  - Quando um item aparece em mais de um livro, entra só a versão mais recente, sempre dentro do mesmo Sistema. No D&D, só o 5e de 2014 (nunca as regras de 2024).
