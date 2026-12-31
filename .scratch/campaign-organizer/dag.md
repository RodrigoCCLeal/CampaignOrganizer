# Dependências das issues

A seta vai de quem bloqueia para quem é bloqueado. Em verde, as issues prontas (`Status: done`). Em amarelo, a fronteira: issues sem bloqueios em aberto, que podem começar já.

## Primeira versão

Issues em `.scratch/campaign-organizer/issues/`.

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
    class T01,T02,T03,T04,T05,T06,T07,T08,T09,T10,T11,T12,T13,T14,T15,T16,T17,T18,T19,T20,T21,T22,T23,T24,T25,T26,T27,T28,T29,T30,T31,T32,T33,T34,T35,T36,T37,T38,T39,T40,T41,T42,T43,T44,T45,T46,T47,T48,T49,T50,T51,T52,T53,T54,T55,T56,T57,T58,T59,T60,T61,T62,T63,T64,T65,T66,T67,T68,T69,T70,T71 pronta
```

## Novos Sistemas e Inventário

Issues em `.scratch/sistemas-e-inventario/issues/`, com numeração própria. No diagrama, `N01` é a issue 01 dessa pasta. Toda esta parte vem depois da primeira versão, que está pronta.

```mermaid
graph TD
    subgraph A["Inventário"]
        N01["01 Inventário em todos"]
        N02["02 Inventário do grupo"]
        N03["03 Transferir"]
        N04["04 Desfazer Transferência"]
        N05["05 Itens à venda"]
        N06["06 Comprar"]
        N07["07 Vender"]
        N08["08 Dividir dinheiro"]
        N09["09 Abrir a venda"]
        N10["10 Entrega do Inventário"]
    end
    subgraph B["Separação do D&D 5e"]
        N11["11 Divisão comum/Sistema"]
        N12["12 Biblioteca por Sistema"]
        N13["13 Ficha completa por Sistema"]
        N14["14 Ficha simples e estado"]
        N15["15 Moedas, carga e preços"]
        N16["16 Combate por Sistema"]
        N17["17 Telas por Sistema"]
        N18["18 Retirar acessos diretos"]
        N19["19 Conversão: Sistemas"]
    end
    subgraph C["Tormenta 20"]
        N20["20 T20: Biblioteca"]
        N21["21 T20: Ficha completa"]
        N22["22 T20: poderes e Efeitos"]
        N23["23 T20: magias"]
        N24["24 T20: estado e descanso"]
        N25["25 T20: criação e nível"]
        N26["26 T20: Ficha simples"]
        N27["27 T20: Combate"]
        N28["28 T20: Conteúdo próprio"]
        N29["29 T20: recorte"]
        N30["30 T20: origens e poderes"]
        N31["31 T20: classes"]
        N32["32 T20: equipamento"]
        N33["33 T20: magias"]
        N34["34 T20: ameaças"]
        N35["35 T20: entrega"]
    end
    subgraph D["Call of Cthulhu 7e"]
        N36["36 CoC: Biblioteca"]
        N37["37 CoC: Ficha completa"]
        N38["38 CoC: crédito e compras"]
        N39["39 CoC: testes"]
        N40["40 CoC: sanidade e estado"]
        N41["41 CoC: magias e Efeitos"]
        N42["42 CoC: criação"]
        N43["43 CoC: desenvolvimento"]
        N44["44 CoC: Combate"]
        N45["45 CoC: Conteúdo próprio"]
        N46["46 CoC: recorte"]
        N47["47 CoC: Investigator's"]
        N48["48 CoC: Keeper: regras"]
        N49["49 CoC: Keeper: magias"]
        N50["50 CoC: Keeper: criaturas"]
        N51["51 CoC: entrega"]
    end
    subgraph E["Cyberpunk Red"]
        N52["52 CPR: Biblioteca"]
        N53["53 CPR: Ficha completa"]
        N54["54 CPR: criação"]
        N55["55 CPR: cyberware"]
        N56["56 CPR: habilidades de Papel"]
        N57["57 CPR: ferimentos"]
        N58["58 CPR: evolução"]
        N59["59 CPR: Combate"]
        N60["60 CPR: Conteúdo próprio"]
        N61["61 CPR: recorte"]
        N62["62 CPR: Papéis"]
        N63["63 CPR: equipamento"]
        N64["64 CPR: cyberware"]
        N65["65 CPR: redes e adversários"]
        N66["66 CPR: entrega"]
    end
    subgraph F["Pathfinder 2e"]
        N67["67 PF2: Biblioteca"]
        N68["68 PF2: Ficha completa"]
        N69["69 PF2: talentos e Efeitos"]
        N70["70 PF2: equipamento"]
        N71["71 PF2: magias"]
        N72["72 PF2: estado"]
        N73["73 PF2: criação"]
        N74["74 PF2: subida de nível"]
        N75["75 PF2: companheiros"]
        N76["76 PF2: Ficha simples"]
        N77["77 PF2: Combate"]
        N78["78 PF2: Conteúdo próprio"]
        N79["79 PF2: recorte"]
        N80["80 PF2: Core: origens"]
        N81["81 PF2: Core: classes 1"]
        N82["82 PF2: Core: classes 2"]
        N83["83 PF2: Core: equipamento"]
        N84["84 PF2: Core: magias 1"]
        N85["85 PF2: Core: magias 2"]
        N86["86 PF2: Core: itens 1"]
        N87["87 PF2: Core: itens 2"]
        N88["88 PF2: APG: origens"]
        N89["89 PF2: APG: classes"]
        N90["90 PF2: APG: arquétipos"]
        N91["91 PF2: APG: magias e itens"]
        N92["92 PF2: GMG: itens e regras"]
        N93["93 PF2: GMG: NPCs"]
        N94["94 PF2: Bestiário 1, A-D"]
        N95["95 PF2: Bestiário 1, E-N"]
        N96["96 PF2: Bestiário 1, O-Z"]
        N97["97 PF2: Bestiário 2, A-D"]
        N98["98 PF2: Bestiário 2, E-N"]
        N99["99 PF2: Bestiário 2, O-Z"]
        N100["100 PF2: Bestiário 3, A-D"]
        N101["101 PF2: Bestiário 3, E-N"]
        N102["102 PF2: Bestiário 3, O-Z"]
        N103["103 PF2: entrega"]
    end

    N01 --> N02 & N05
    N02 --> N03
    N03 --> N04
    N04 --> N06 & N08
    N05 --> N06
    N06 --> N07 & N09
    N07 --> N10
    N08 --> N10
    N09 --> N10
    N10 --> N11
    N11 --> N12 & N13 & N14 & N15 & N16
    N12 --> N17 & N19
    N13 --> N17
    N14 --> N17
    N15 --> N17
    N16 --> N17
    N17 --> N18
    N18 --> N20
    N19 --> N29 & N46 & N61 & N79
    N20 --> N21
    N21 --> N22
    N22 --> N23 & N26 & N28
    N23 --> N24 & N25 & N29
    N24 --> N27
    N25 --> N35
    N26 --> N27 & N29
    N27 --> N35 & N36
    N28 --> N35 & N36
    N29 --> N30 & N31 & N32 & N33 & N34
    N30 --> N35
    N31 --> N35
    N32 --> N35
    N33 --> N35
    N34 --> N35
    N35 --> N103
    N36 --> N37
    N37 --> N38 & N39 & N40
    N38 --> N42 & N46
    N39 --> N43 & N44
    N40 --> N41 & N43 & N44
    N41 --> N45 & N46
    N42 --> N51
    N43 --> N51
    N44 --> N46 & N51 & N52 & N67
    N45 --> N51 & N52 & N67
    N46 --> N47 & N48 & N49 & N50
    N47 --> N51
    N48 --> N51
    N49 --> N51
    N50 --> N51
    N51 --> N103
    N52 --> N53
    N53 --> N55 & N56
    N54 --> N66
    N55 --> N54 & N57 & N60
    N56 --> N54 & N58 & N61
    N57 --> N59
    N58 --> N66
    N59 --> N61 & N66
    N60 --> N66
    N61 --> N62 & N63 & N64 & N65
    N62 --> N66
    N63 --> N66
    N64 --> N66
    N65 --> N66
    N66 --> N103
    N67 --> N68
    N68 --> N69
    N69 --> N70 & N71 & N75 & N78
    N70 --> N73 & N76 & N79
    N71 --> N72 & N73 & N79
    N72 --> N77
    N73 --> N74
    N74 --> N103
    N75 --> N79
    N76 --> N77 & N79
    N77 --> N103
    N78 --> N103
    N79 --> N80 & N81 & N82 & N83 & N84 & N85 & N86 & N87 & N88 & N89 & N90 & N91 & N92 & N93 & N94 & N95 & N96 & N97 & N98 & N99 & N100 & N101 & N102
    N80 --> N103
    N81 --> N103
    N82 --> N103
    N83 --> N103
    N84 --> N103
    N85 --> N103
    N86 --> N103
    N87 --> N103
    N88 --> N103
    N89 --> N103
    N90 --> N103
    N91 --> N103
    N92 --> N103
    N93 --> N103
    N94 --> N103
    N95 --> N103
    N96 --> N103
    N97 --> N103
    N98 --> N103
    N99 --> N103
    N100 --> N103
    N101 --> N103
    N102 --> N103

    classDef pronta fill:#2e7d32,stroke:#1b5e20,color:#ffffff
    classDef fronteira fill:#f9a825,stroke:#e65100,color:#000000,stroke-width:3px
    class N01,N02,N03,N04,N05,N06,N07,N08,N09,N10,N11,N12,N13,N14,N15,N16,N17,N18 pronta
    class N19,N20 fronteira
```
