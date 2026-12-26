# Dependências das issues

A seta vai de quem bloqueia para quem é bloqueado. Em verde, as issues prontas (`Status: done`). Em amarelo, a fronteira: issues sem bloqueios em aberto, que podem começar já.

```mermaid
graph TD
    T01["01 Esqueleto do app"]
    T02["02 Criar e abrir Campanha"]
    T03["03 Menu, barra e temas"]
    T04["04 Experimento: Mapa grande"]
    T05["05 Notas"]
    T06["06 Personagens"]
    T07["07 Texto e links com @"]
    T08["08 Mapas"]
    T09["09 Marcadores"]
    T10["10 Filtro de Marcadores"]
    T11["11 Links do Marcador"]
    T12["12 Lixeira"]
    T13["13 Cópias de segurança"]
    T14["14 Biblioteca: consulta"]
    T15["15 Biblioteca: demais tipos"]
    T16["16 Conteúdo próprio"]
    T17["17 Importar Pacotes"]
    T18["18 Ficha simples"]
    T19["19 Links para a Biblioteca"]
    T20["20 Ficha completa"]
    T21["21 Efeitos na Ficha"]
    T22["22 Valor fixado"]
    T23["23 Inventário"]
    T24["24 Magias na Ficha"]
    T25["25 Estado atual da Ficha"]
    T26["26 Descansos"]
    T27["27 Criação guiada"]
    T28["28 Subida de nível"]
    T29["29 XP dos PCs"]
    T30["30 Efeitos próprios"]
    T31["31 Rolagens"]
    T32["32 Encontros"]
    T33["33 Combate: turnos"]
    T34["34 Desfazer e retomar"]
    T35["35 Participantes"]
    T36["36 Dano e cura"]
    T37["37 Condições"]
    T38["38 Morte e lendárias"]
    T39["39 Encerrar Combate"]
    T40["40 Tela Início"]
    T41["41 Busca Ctrl+K"]
    T42["42 Exportar e importar"]
    T43["43 Instalador Windows"]
    T44["44 Ferramenta de conversão"]
    T45["45 LdJ: origens e equip."]
    T46["46 LdJ: classes 1"]
    T47["47 LdJ: classes 2"]
    T48["48 LdJ: magias 0 a 3"]
    T49["49 LdJ: magias 4 a 9"]
    T50["50 Monstros 1"]
    T51["51 Monstros 2"]
    T52["52 Monstros 3"]
    T53["53 Guia do Mestre"]
    T54["54 Xanathar: subclasses"]
    T55["55 Xanathar: magias"]
    T56["56 Tasha: subclasses"]
    T57["57 Tasha: magias"]
    T58["58 Multiverse 1"]
    T59["59 Multiverse 2"]
    T60["60 Volo"]
    T61["61 Mordenkainen"]
    T62["62 Van Richten"]
    T63["63 Costa da Espada"]
    T64["64 Material dracônico"]
    T65["65 Strahd: NPCs e itens"]
    T66["66 Strahd: cap. 1-3 e 5"]
    T67["67 Strahd: castelo"]
    T68["68 Strahd: cap. 6-11"]
    T69["69 Strahd: cap. 12 ao fim"]
    T70["70 Strahd: pronta"]
    T71["71 Conferência final"]

    T01 --> T02 & T03 & T04
    T02 --> T05 & T13 & T14 & T43
    T03 --> T05 & T14
    T04 --> T08
    T05 --> T06 & T08
    T06 --> T07 & T18
    T07 --> T09
    T08 --> T09
    T09 --> T10 & T11
    T10 --> T71
    T11 --> T12 & T19
    T12 --> T71
    T13 --> T71
    T14 --> T15 & T18 & T19
    T15 --> T16 & T20
    T16 --> T17 & T30
    T17 --> T42 & T44
    T18 --> T20
    T19 --> T32 & T42
    T20 --> T21 & T22 & T32
    T21 --> T23 & T24 & T30 & T44
    T22 --> T28
    T23 --> T27 & T31
    T24 --> T25 & T27
    T25 --> T26 & T36
    T26 --> T71
    T27 --> T28
    T28 --> T29
    T29 --> T39
    T30 --> T71
    T31 --> T33
    T32 --> T33 & T41 & T66 & T67 & T68 & T69
    T33 --> T34
    T34 --> T35 & T36 & T40
    T35 --> T71
    T36 --> T37 & T38 & T39
    T37 --> T71
    T38 --> T71
    T39 --> T71
    T40 --> T71
    T41 --> T71
    T42 --> T70
    T43 --> T71
    T44 --> T45 & T46 & T47 & T48 & T49 & T50 & T51 & T52 & T53 & T54 & T55 & T56 & T57 & T58 & T59 & T62 & T63 & T64 & T65
    T45 --> T71
    T46 --> T71
    T47 --> T71
    T48 --> T71
    T49 --> T71
    T50 --> T70
    T51 --> T70
    T52 --> T70
    T53 --> T71
    T54 --> T71
    T55 --> T71
    T56 --> T71
    T57 --> T71
    T58 --> T60 & T61
    T59 --> T60 & T61
    T60 --> T71
    T61 --> T71
    T62 --> T71
    T63 --> T71
    T64 --> T71
    T65 --> T66 & T67 & T68 & T69
    T66 --> T70
    T67 --> T70
    T68 --> T70
    T69 --> T70
    T70 --> T71

    classDef pronta fill:#2e7d32,stroke:#1b5e20,color:#ffffff
    classDef fronteira fill:#f9a825,stroke:#e65100,color:#000000,stroke-width:3px
    class T01,T02,T03,T04,T05,T06,T07,T08,T09,T10,T11,T12,T13,T14,T15,T16,T17,T18,T19,T20,T21,T22,T23,T24,T25,T26,T27,T28,T29,T30,T31,T32,T33,T34,T35,T36,T37,T38,T39,T40,T41,T42,T43,T44,T45,T46,T47,T48,T49,T50,T51,T52,T53,T54,T55,T56,T57,T58,T59,T60,T61,T62,T63,T64,T65,T66,T67,T68,T69,T70 pronta
    class T71 fronteira
```
