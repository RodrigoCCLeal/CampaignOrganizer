# 04: Experimentar o desempenho de um Mapa grande

Status: done
Blocked by: 01

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Um experimento descartável mostra se uma imagem de mapa muito grande, com muitos marcadores, pode ser ampliada e arrastada com fluidez no app. O resultado orienta o ticket de Mapas.

## Bloqueada por

- 01: Esqueleto do app

## Critérios de aceite

- [x] Testado no Windows com uma imagem de pelo menos 8000 px de lado e 200 pontos sobre ela
- [x] Memória usada e fluidez do zoom e do arraste estão anotadas em `## Comments`
- [x] A técnica recomendada para o app está escrita em `## Comments`, com o limite de tamanho de imagem, se houver
- [x] O código do experimento não fica no app

## Comments

### Recomendação (para as issues 08 e 09)

- **Técnica: imagem em pedaços com níveis de redução, desenhada em um canvas 2D do tamanho da tela.** `<img>` com transform e canvas com a imagem inteira arrastam bem, mas param de 0,35 s a mais de 3 s durante o zoom, já a partir de 8000 px, ao que tudo indica porque a imagem inteira é decodificada de novo (a parada dura o mesmo que a decodificação).
- **Limite: 16000 px de lado (256 megapixels).** É o maior tamanho testado, não o ponto em que os pedaços falham. Acima dele, recusar na importação, dizendo o tamanho da imagem e o limite. Ler as dimensões do cabeçalho antes de decodificar.
- **Entrega: protocolo próprio**, que confere a pasta em `pastas.rs` a cada pedido.
- **Marcadores: camada HTML por cima do canvas, fora da escala da imagem.**

### Como foi medido

22/12/2026, Windows 10, i5-9600KF, 16 GB, Radeon RX 9060 XT, WebView2 159, Tauri 2.13 em release, janela de 1280x800 (escala 100%). Mapas gerados com relevo, curvas, grade e ruído por pixel, com 200 pontos. JPEG: 25, 55 e 98 MB; PNG: 116, 261 e 467 MB (8000, 12000 e 16000 px). O PNG de 12000 não foi medido.

Cada caso rodou 3 vezes, sempre com o app recém-aberto e o arquivo já no cache do Windows. Roda e arraste vieram do protocolo de depuração (eventos de entrada do navegador): zoom contínuo de 15 vezes a 1,5 vez o ajuste à tela (ida e volta em 4 s) e arraste de 3 s. Os quadros são os apresentados pelo compositor, não só `requestAnimationFrame`. "Aparecer" é a cor do mapa lida na própria tela. A janela ficou visível e sem nada por cima em todas as rodadas (conferido durante os gestos).

Memória: soma da memória privada de todos os processos do app, com WebView2 e GPU. O app vazio usa cerca de 140 MB. A VRAM vem à parte; em vídeo integrado ela sai da RAM.

### Resultados

Mediana das 3 rodadas; entre parênteses, mínimo e máximo do pior quadro.

| Técnica e imagem | Aparece (ms) | Zoom: mediana / p95 / pior quadro (ms) | Gesto de 4 s levou (s) | Pico (MB) | Ao fim (MB) | VRAM (MB) |
| --- | --- | --- | --- | --- | --- | --- |
| `<img>`, 8000 JPEG | 579 | 16,7 / 17,0 / 352 (351-352) | 4,4 | 598 | 364 | 176 |
| `<img>`, 8000 PNG | 1845 | 16,7 / 17,1 / 801 (791-854) | 6,3 | 1293 | 572 | 381 |
| `<img>` com `will-change`, 8000 JPEG | 582 | 16,7 / 17,0 / 353 (352-354) | 4,1 | 874 | 490 | 270 |
| canvas, 8000 JPEG | 581 | 16,7 / 17,0 / 429 (418-441) | 4,0 | 560 | 443 | 172 |
| canvas, 8000 PNG | 1834 | 16,7 / 17,0 / 784 (780-787) | 5,9 | 1258 | 536 | 323 |
| canvas com `ImageBitmap`, 8000 JPEG | 786 | 16,7 / 17,0 / 510 (437-519) | 4,1 | 1219 | 807 | 323 |
| **pedaços**, 8000 | 74 | 16,7 / 17,0 / 35 (29-36) | 4,0 | 597 | 584 | 212 |
| `<img>`, 12000 JPEG | 1273 | 16,7 / 17,0 / 774 (765-858) | 6,5 | 1172 | 524 | 331 |
| canvas, 12000 JPEG | 1251 | 16,7 / 17,1 / 936 (933-944) | 6,3 | 953 | 520 | 288 |
| **pedaços**, 12000 | 85 | 16,7 / 17,3 / 32 (22-35) | 4,0 | 567 | 540 | 204 |
| `<img>`, 16000 JPEG | 2124 | 16,7 / 43,9 / 1355 (1347-1475) | 10,6 | 1914 | 751 | 554 |
| `<img>`, 16000 PNG | 7362 | 16,7 / 52,1 / 3416 (3110-3713) | 20,1 | 5049 | 1952 | 1359 |
| canvas, 16000 JPEG | 2066 | 16,7 / 34,1 / 1713 (1701-1714) | 10,4 | 1495 | 672 | 458 |
| canvas, 16000 PNG | 7084 | 16,7 / 17,2 / 3217 (3160-3227) | 18,2 | 5049 | 1222 | 1050 |
| canvas com `ImageBitmap`, 16000 JPEG | 2933 | 16,7 / 59,7 / 1669 (1021-2427) | 8,0 | 3862 | 2298 | 1058 |
| **pedaços**, 16000 | 78 | 16,7 / 16,9 / 35 (27-51) | 4,0 | 688 | 666 | 281 |

- **Arraste:** fluido em todas as técnicas, depois que a imagem está pronta: mediana de 16,7 ms (60 quadros/s) e p95 de até 17,4 ms com GPU. O pior quadro foi de 216 ms (`<img>`, 16000 PNG); com pedaços, 27 ms.
- **Variação:** tempo até aparecer e pico variaram poucos por cento entre as rodadas, com exceções isoladas no tempo; o pior quadro dos pedaços variou mais, de 22 a 51 ms.
- **Pedaços em falta:** em 3% a 9% dos quadros do zoom ainda faltava algum pedaço nítido. Nesses casos aparece o nível menor, borrado por um instante, nunca um buraco.
- **Memória dos pedaços:** quase não cresce com o Mapa. Em 8000 JPEG não é menor que a do `<img>`; a vantagem aparece em PNG e nos tamanhos maiores.
- O tempo dos pedaços até aparecer não inclui a geração, feita uma vez na importação.
- `will-change` só aumenta a memória. `ImageBitmap` ocupa a imagem inteira em memória e não evita as paradas.

### Como fazer os pedaços

- Pedaços de 1024 px em JPEG (qualidade 88); cada nível tem metade do anterior, até caber em um pedaço. Usar para toda imagem, inclusive pequena, para haver um só caminho.
- Gerar uma vez, ao importar, na camada nativa (crate `image`, só com `png` e `jpeg`; o limite de memória padrão dele precisa ser ampliado para 16000 px). A geração do teste era simples, em uma só thread:

| Imagem | Tempo | Memória a mais durante a geração | Arquivos | Em disco |
| --- | --- | --- | --- | --- |
| 8000 JPEG / PNG | 5,1 / 6,0 s | 237 / 236 MB | 85 | 33 MB |
| 12000 JPEG | 11,8 s | 522 MB | 194 | 73 MB |
| 16000 JPEG / PNG | 20,3 / 24,3 s | 924 / 925 MB | 341 | 131 / 129 MB |

- A importação precisa rodar fora da thread da tela e mostrar que está em andamento. Valores acima: mediana de 3 gerações; o tempo variou até 15%.
- Guardar o original e os pedaços na pasta da Campanha. Os pedaços são derivados: refazer se faltarem e deixar fora da exportação. O JSON guarda só o original e as dimensões.
- Na tela: usar o nível com resolução igual ou logo acima da necessária; manter o menor nível sempre carregado e desenhar os menores por baixo; guardar até 40 pedaços decodificados e chamar `close()` nos descartados; redesenhar no máximo uma vez por quadro; arredondar as bordas dos pedaços para pixels inteiros (sem emendas visíveis no teste).
- JPEG não tem transparência: pintar o fundo antes de gerar. Isso não foi testado.

### Marcadores

- A camada recebe só `translate` no arraste: uma mudança por quadro. No zoom, cada Marcador recebe `translate(x, y)` calculado da posição relativa. O tamanho em CSS não muda.
- Custo com 200: 1,8 ms de estilo por quadro no zoom e 0,05 ms no arraste. A alternativa, Marcadores dentro da camada ampliada com escala inversa, custou 2,8 ms no zoom.
- Em mapa de 16000 px, com zoom de 0,05, 0,3, 1 e 4: todos com 24 px, desvio menor que 0,01 px da posição esperada, e o clique acertou o Marcador certo.
- Um clique em Marcador não pode iniciar o arraste do Mapa.

### Entrega da imagem

| Forma | 8000 JPEG / PNG até aparecer (ms) | Pico com PNG (MB) | O que exige |
| --- | --- | --- | --- |
| **Protocolo próprio** | 579 / 1852 | 1295 | CSP; nenhuma permissão nova |
| Protocolo `asset` | 584 / 1863 | 1294 | CSP, recurso `protocol-asset` do Tauri e escopo liberado em tempo de execução |
| Bytes por comando | 642 / 2016 | 1625 | `blob:` na CSP; copia tudo pela memória da tela |

Desempenho não decide entre os dois primeiros. O próprio ganha porque reutiliza `Pastas::localizar` e `arquivos::dentro_de`, sem uma segunda lista de pastas para manter igual, e entrega só imagens (o `asset` liberaria a pasta inteira, com os JSON).

- Rust: `register_asynchronous_uri_scheme_protocol("imagem", ...)`, lendo o arquivo fora da thread principal. Endereço `http://imagem.localhost/<pasta>/<arquivo>` no Windows e `imagem://localhost/...` no Ubuntu, com as duas partes codificadas.
- CSP: acrescentar `imagem: http://imagem.localhost` a `img-src` e, para ler os pedaços com `fetch` e decodificar com `createImageBitmap`, também a `connect-src`. Repetir na `devCsp`. A resposta leva `Access-Control-Allow-Origin` com a origem do app (`http://tauri.localhost` no executável testado; a de desenvolvimento é outra), o tipo da imagem e `nosniff`.
- Provado com o `pastas.rs` atual, sem alteração: imagem de pasta autorizada, 200; pasta não autorizada, caminho com `..` e `campanha.json`, 403. Imagem remota continua bloqueada.

### Máquina fraca

**Medido, como aproximação:** o mesmo computador com 2 núcleos e sem GPU. Os núcleos continuam bem mais rápidos que os de um Celeron, e a RAM não foi limitada.

| Técnica e imagem | Aparece (ms) | Zoom: mediana / p95 / pior quadro (ms) | Gesto de 4 s levou (s) | Pico (MB) | Ao fim (MB) | VRAM (MB) |
| --- | --- | --- | --- | --- | --- | --- |
| `<img>`, 8000 JPEG | 455 | 16,8 / 18,0 / 381 (365-382) | 4,0 | 325 | 157 | 0 |
| `<img>`, 8000 PNG | 1852 | 16,8 / 18,1 / 83 (83-83) | 4,0 | 1207 | 157 | 0 |
| canvas, 8000 JPEG | 457 | 17,0 / 18,0 / 372 (370-443) | 4,0 | 329 | 166 | 0 |
| **pedaços**, 8000 | 65 | 17,0 / 22,4 / 34 (33-34) | 4,1 | 310 | 303 | 0 |
| **pedaços**, 16000 | 73 | 17,2 / 23,4 / 49 (36-59) | 4,1 | 348 | 336 | 0 |

**Estimado, não medido** (supondo um Celeron de 3 a 5 vezes mais lento por núcleo): os pedaços devem abrir em menos de 1 s, com arraste utilizável e quadros perdidos no zoom. Importar 8000 px deve levar de 15 a 35 s, e 16000 px, de 1 a 2 minutos. Com 4 GB, 16000 px é arriscado na importação por causa do quase 1 GB extra; com 2 GB, convém ficar em 8000 px. Reduzir o cache de 40 pedaços ajuda se faltar memória.

### Não verificado

Ubuntu (WebKitGTK), Celeron real, disco frio, telas com escala acima de 100% e imagens acima de 16000 px.

O experimento rodou fora do repositório e foi apagado; nada dele ficou no app.
