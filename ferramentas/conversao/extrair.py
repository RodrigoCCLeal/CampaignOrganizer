"""Lê um PDF com o PyMuPDF e devolve o texto ou a imagem de uma página pela saída padrão.

    python extrair.py paginas <pdf>
    python extrair.py texto <pdf> [laterais]
    python extrair.py imagem <pdf> <página do PDF> [pontos por polegada]

Com `laterais`, separa do texto os quadros da margem, tira as orelhas de capítulo e reconhece a
página que, sem eles, tem uma coluna só.

Não grava nada: quem chama decide onde guardar. Não usa a rede.
"""

import json
import math
import re
import statistics
import sys
import unicodedata
from collections import Counter

try:
    import pymupdf
except ImportError:
    sys.exit("Falta o PyMuPDF para o Python (pacote “pymupdf”).")

# O quanto da altura da página, em cima e embaixo, pode ter o número dela.
MARGEM = 0.08
# Menos que isto é um quadro de atributos, que cabe em uma coluna.
FILEIRAS_DE_UMA_TABELA = 4
# Entre duas palavras da mesma linha, um vão maior que isto, em alturas de letra, separa células.
VAO_DE_CELULA = 1.2
NEGRITO = 16
# Os símbolos de ação do Pathfinder, conforme a letra: quase sempre ela já traz o nome no lugar do desenho.
LETRA_DOS_ICONES = "Pathfinder-Icons"
ICONES = str.maketrans(
    {
        "\ue900": "[three-actions]",
        "\ue901": "[two-actions]",
        "\ue902": "[one-action]",
        "\ue903": "[free-action]",
        "\ue904": "[reaction]",
    }
)
# Uma orelha é o que se repete, na borda, em ao menos tantas páginas.
PAGINAS_DE_UMA_ORELHA = 8
# O quanto da largura da página, de cada lado, é a borda, com as orelhas.
BORDA = 0.12
# Um quadro lateral acaba antes de tanto da largura, à esquerda, ou começa depois de tanto, à direita.
QUADRO_A_ESQUERDA = 0.35
QUADRO_A_DIREITA = 0.6
LINHAS_DE_UM_QUADRO = 4


def limpar(texto):
    texto = unicodedata.normalize("NFC", texto)
    # O pontilhado de um índice, em uma letra que não diz que caractere é, começa com um de controle.
    texto = re.sub("\b\ufffd+", " ... ", texto).replace("\b", "")
    # Espaços especiais, e o hífen que só existe para partir a palavra no fim da linha.
    return texto.replace("\u00a0", " ").replace("\u00ad", "-").replace("\u200b", "")


def escrever(spans):
    """O texto de uma linha, com o negrito entre **."""
    partes = []
    for span in spans:
        texto = limpar(span["text"])
        if span["font"] == LETRA_DOS_ICONES:
            texto = texto.translate(ICONES)
        negrito = bool(span["flags"] & NEGRITO) and texto.strip() != ""
        if partes and (partes[-1][1] == negrito or not texto.strip()):
            partes[-1][0] += texto
        else:
            partes.append([texto, negrito])
    escrito = ""
    for texto, negrito in partes:
        miolo = texto.strip()
        if not miolo or not negrito:
            escrito += texto
            continue
        antes = texto[: len(texto) - len(texto.lstrip())]
        depois = texto[len(texto.rstrip()) :]
        escrito += f"{antes}**{miolo}**{depois}"
    return re.sub(r"\s+", " ", escrito).strip()


def linhas_da(pagina):
    linhas = []
    for bloco in pagina.get_text("dict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE)["blocks"]:
        for linha in bloco.get("lines", []):
            # O texto deitado é de ilustração ou de orelha de capítulo.
            if abs(linha["dir"][0]) < 0.9:
                continue
            spans = [span for span in linha["spans"] if span["text"].strip()]
            texto = escrever(linha["spans"])
            if not spans or not texto:
                continue
            linhas.append(
                {
                    "x0": min(span["bbox"][0] for span in spans),
                    "x1": max(span["bbox"][2] for span in spans),
                    "y0": linha["bbox"][1],
                    "y1": linha["bbox"][3],
                    "corpo": max(span["size"] for span in spans),
                    "texto": texto,
                }
            )
    return linhas


def em_fileiras(linhas):
    """Junta o que está na mesma altura."""
    fileiras = []
    for linha in sorted(linhas, key=lambda item: item["y0"] + item["y1"]):
        meio = (linha["y0"] + linha["y1"]) / 2
        if fileiras and abs(meio - fileiras[-1]["meio"]) < linha["corpo"] * 0.4:
            fileiras[-1]["linhas"].append(linha)
        else:
            fileiras.append({"meio": meio, "linhas": [linha]})
    return [sorted(fileira["linhas"], key=lambda item: item["x0"]) for fileira in fileiras]


def escrever_fileiras(linhas):
    """Um vão grande vira " | ", como em uma tabela; um recuo, dois espaços no começo."""
    fileiras = em_fileiras(linhas)
    comecos = [round(partes[0]["x0"]) for partes in fileiras]
    comum = statistics.mode(comecos) if comecos else 0
    escritas = []
    for partes in fileiras:
        texto = partes[0]["texto"]
        for anterior, atual in zip(partes, partes[1:]):
            vao = atual["x0"] - anterior["x1"]
            corpo = max(anterior["corpo"], atual["corpo"])
            separador = " | " if vao > corpo * VAO_DE_CELULA else " " if vao > corpo * 0.12 else ""
            texto += separador + atual["texto"]
        recuo = partes[0]["x0"] - comum
        escritas.append(("  " if 5 < recuo < 45 else "") + texto.replace("****", ""))
    return escritas


def tabelas_largas(linhas, meio):
    """
    As linhas das tabelas que passam de uma coluna para a outra: sem isto, cada fileira seria
    partida ao meio. Uma tabela é uma sequência de fileiras com várias células dos dois lados.
    """
    largas, sequencia, falhas = [], [], 0

    def fechar():
        if len(sequencia) >= FILEIRAS_DE_UMA_TABELA:
            topo = min(linha["y0"] for partes in sequencia for linha in partes)
            base = max(linha["y1"] for partes in sequencia for linha in partes)
            largas.append((topo, base))
        sequencia.clear()

    for partes in em_fileiras(linhas):
        esquerda = sum(linha["x1"] <= meio + 8 for linha in partes)
        direita = sum(linha["x0"] >= meio - 8 for linha in partes)
        atravessa = len(partes) - esquerda - direita
        if min(esquerda, direita) + atravessa >= 2 and len(partes) >= 4:
            sequencia.append(partes)
            falhas = 0
        elif sequencia:
            falhas += 1
            # A célula que continua na linha de baixo não interrompe a tabela.
            if falhas > 2:
                fechar()
                falhas = 0
    fechar()
    return largas


def em_ordem_de_leitura(linhas, vaos):
    """De cima para baixo, em faixas; em cada uma, as colunas da esquerda para a direita."""
    largas = tabelas_largas(linhas, vaos[0]) if len(vaos) == 1 else []

    def eh_inteira(linha):
        centro = (linha["y0"] + linha["y1"]) / 2
        atravessa = any(linha["x0"] < vao - 8 and linha["x1"] > vao + 8 for vao in vaos)
        return atravessa or any(topo <= centro <= base for topo, base in largas)

    faixas = []
    for linha in sorted(filter(eh_inteira, linhas), key=lambda item: item["y0"]):
        if faixas and linha["y0"] - faixas[-1]["y1"] < linha["corpo"] * 0.8:
            faixas[-1]["linhas"].append(linha)
            faixas[-1]["y1"] = max(faixas[-1]["y1"], linha["y1"])
        else:
            faixas.append({"y0": linha["y0"], "y1": linha["y1"], "linhas": [linha]})

    def colunas(parte):
        por_coluna = [[] for _ in range(len(vaos) + 1)]
        for linha in parte:
            por_coluna[sum((linha["x0"] + linha["x1"]) / 2 >= vao for vao in vaos)].append(linha)
        return [escrita for coluna in por_coluna for escrita in escrever_fileiras(coluna)]

    escritas = []
    restantes = [linha for linha in linhas if not eh_inteira(linha)]
    for faixa in faixas:
        acima = [linha for linha in restantes if linha["y1"] <= faixa["y0"] + 2]
        restantes = [linha for linha in restantes if linha["y1"] > faixa["y0"] + 2]
        escritas += colunas(acima) + escrever_fileiras(faixa["linhas"])
    return escritas + colunas(restantes)


def orelhas_de(paginas):
    """Os textos que se repetem na borda de muitas páginas, como a lista dos capítulos."""
    vezes = Counter()
    for linhas, largura in paginas:
        vezes.update({linha["texto"] for linha in linhas if na_borda(linha, largura)})
    return {texto for texto, quantas in vezes.items() if quantas >= PAGINAS_DE_UMA_ORELHA}


def na_borda(linha, largura):
    centro = (linha["x0"] + linha["x1"]) / 2
    return centro < largura * BORDA or centro > largura * (1 - BORDA)


def separar_laterais(linhas, largura):
    """
    Os quadros estreitos ao lado do texto, com altura e linhas próprias, que `vaos_entre_colunas` não vê
    por ficarem longe do meio; em três colunas, não há o que separar. Devolve os da esquerda, o resto e os
    da direita.
    """
    laterais = {"esquerda": [], "direita": []}
    resto = linhas
    if len(vaos_entre_colunas(linhas, largura)) > 1:
        return [], linhas, []
    for lado in laterais:
        for quadro in quadros_do_lado(resto, largura, lado):
            laterais[lado].append(quadro)
            resto = [linha for linha in resto if linha not in quadro]
    return laterais["esquerda"], resto, laterais["direita"]


def quadros_do_lado(linhas, largura, lado):
    """Os da esquerda são alinhados à direita, junto do texto da página; os da direita, à esquerda."""
    esquerda = lado == "esquerda"
    margem = "x1" if esquerda else "x0"

    def do_lado(linha):
        if esquerda:
            return linha["x1"] <= largura * QUADRO_A_ESQUERDA
        return linha["x0"] >= largura * QUADRO_A_DIREITA

    candidatas = sorted(filter(do_lado, linhas), key=lambda item: item["y0"])
    quadros = []
    for alinhamento in sorted({round(linha[margem]) for linha in candidatas}):
        blocos = []
        for linha in candidatas:
            continua = blocos and linha["y0"] - blocos[-1][-1]["y1"] < linha["corpo"] * 2.5
            em_lista = continua and any(outra["texto"].startswith("•") for outra in blocos[-1])
            recuo = linha["corpo"] * 1.5 if em_lista else 3
            if not -3 <= linha[margem] - alinhamento <= recuo or any(linha in quadro for quadro in quadros):
                continue
            if continua:
                blocos[-1].append(linha)
            else:
                blocos.append([linha])
        for bloco in blocos:
            quadro = quadro_em_volta(bloco, linhas, largura)
            if quadro:
                quadros.append(quadro)
    return sorted(quadros, key=lambda quadro: min(linha["y0"] for linha in quadro))


def quadro_em_volta(bloco, linhas, largura):
    """O bloco com o que há dentro da caixa dele; `None` se é parte de uma tabela ou do texto."""
    if len(bloco) < LINHAS_DE_UM_QUADRO:
        return None
    # As linhas de um texto são próximas; as fileiras de uma tabela, nem sempre.
    vao = statistics.median(baixo["y0"] - alto["y1"] for alto, baixo in zip(bloco, bloco[1:]))
    if vao > bloco[0]["corpo"] * 0.6:
        return None
    x0, x1 = min(linha["x0"] for linha in bloco) - 4, max(linha["x1"] for linha in bloco) + 4
    y0, y1 = bloco[0]["y0"], bloco[-1]["y1"]
    na_altura = [linha for linha in linhas if y0 < (linha["y0"] + linha["y1"]) / 2 < y1]
    dentro = [linha for linha in na_altura if x0 <= linha["x0"] and linha["x1"] <= x1]
    fora = [linha for linha in na_altura if linha not in dentro]
    if not fora or any(linha["x0"] < x1 and linha["x1"] > x0 for linha in fora):
        return None

    if continua_a_coluna(bloco, linhas, largura) or eh_coluna_de_tabela(bloco, fora, largura):
        return None
    return dentro


def continua_a_coluna(bloco, linhas, largura):
    """Se é só a parte de uma coluna que contorna uma figura: há linhas mais largas dela por perto."""
    x0, x1 = min(linha["x0"] for linha in bloco), max(linha["x1"] for linha in bloco)
    folga = bloco[0]["corpo"] * 2
    if x0 < largura / 2:
        return any(
            linha["x0"] < x1
            and linha["x1"] > x1 + 4
            and (0 <= bloco[0]["y0"] - linha["y0"] < folga or 0 <= linha["y1"] - bloco[-1]["y1"] < folga)
            for linha in linhas
        )
    return any(
        largura * 0.42 < linha["x0"] < x0 - 4
        and linha["x1"] > x0
        and linha["x0"] < x1
        and bloco[0]["y0"] - folga < linha["y1"]
        and linha["y0"] < bloco[-1]["y1"] + folga
        for linha in linhas
    )


def eh_coluna_de_tabela(bloco, fora, largura):
    """
    Se ao lado há três ou mais colunas, ou se a maior parte das linhas dele têm outra na mesma altura. Quando o
    texto da página segue uma grade, isso também acontece com um quadro: a diferença é que ele é largo e só
    tem uma coluna ao lado.
    """
    linhas_por_coluna, fim = [], -math.inf
    for linha in sorted(fora, key=lambda item: item["x0"]):
        if linha["x0"] > fim:
            linhas_por_coluna.append(0)
        linhas_por_coluna[-1] += 1
        fim = max(fim, linha["x1"])
    # Uma coluna de uma linha só é parte de um título.
    colunas = sum(quantas > 1 for quantas in linhas_por_coluna)
    if colunas >= 3:
        return True
    if colunas < 2 and max(map(largura_de, bloco)) > largura * 0.15:
        return False
    alinhadas = sum(
        any(abs(outra["y0"] + outra["y1"] - linha["y0"] - linha["y1"]) < 2 for outra in fora)
        for linha in bloco
    )
    return alinhadas > len(bloco) * 0.6


def largura_de(linha):
    return linha["x1"] - linha["x0"]


def vaos_entre_colunas(linhas, largura):
    """Onde menos linhas são cruzadas: um vão perto do meio ou, em três colunas, dois."""

    def procurar(de, ate):
        candidatos = [largura * (de + (ate - de) * passo / 40) for passo in range(41)]
        cruzadas = [sum(linha["x0"] < x < linha["x1"] for linha in linhas) for x in candidatos]
        menor = min(cruzadas)
        vao = statistics.median_low([x for x, vezes in zip(candidatos, cruzadas) if vezes == menor])
        return vao, menor / max(1, len(linhas))

    meio, _ = procurar(0.42, 0.58)
    primeiro, no_primeiro = procurar(0.28, 0.4)
    segundo, no_segundo = procurar(0.6, 0.72)
    centro = largura / 2
    no_centro = sum(linha["x0"] < centro < linha["x1"] for linha in linhas) / max(1, len(linhas))
    if max(no_primeiro, no_segundo) < 0.1 and no_centro > 0.2:
        return [primeiro, segundo]
    return [meio]


def eh_uma_coluna(linhas, vaos):
    """Se as linhas cruzam o vão e quase nada começa depois dele, como o nível ao lado do nome de um monstro."""
    cruzam = sum(any(linha["x0"] < vao < linha["x1"] for vao in vaos) for linha in linhas)
    depois = sum(linha["x0"] >= vaos[0] for linha in linhas)
    return cruzam > len(linhas) * 0.25 and depois < len(linhas) * 0.15


def ler_pagina(linhas, retangulo, indice, laterais):
    """`impresso` é o número que está na própria página, ou `null` se ela não o mostra."""
    altura, largura = retangulo.height, retangulo.width
    impressos, restantes = [], []
    for linha in linhas:
        if linha["y1"] <= altura * MARGEM or linha["y0"] >= altura * (1 - MARGEM):
            texto = linha["texto"].replace("**", "").strip()
            if re.fullmatch(r"\d{1,3}", texto):
                impressos.append(int(texto))
                continue
        restantes.append(linha)
    esquerda, meio, direita = separar_laterais(restantes, largura) if laterais else ([], restantes, [])
    vaos = vaos_entre_colunas(meio, largura)
    if laterais and eh_uma_coluna(meio, vaos):
        vaos = []
    escritas = em_ordem_de_leitura(meio, vaos)
    escrever_quadros = lambda quadros: [texto for quadro in quadros for texto in escrever_fileiras(quadro)]
    return {
        "pdf": indice + 1,
        "impresso": impressos[-1] if impressos else None,
        "linhas": escrever_quadros(esquerda) + escritas + escrever_quadros(direita),
    }


def ler_documento(documento, laterais):
    paginas = [(linhas_da(pagina), pagina.rect) for pagina in documento]
    if laterais:
        orelhas = orelhas_de([(linhas, retangulo.width) for linhas, retangulo in paginas])
        paginas = [
            (
                [
                    linha
                    for linha in linhas
                    if linha["texto"] not in orelhas or not na_borda(linha, retangulo.width)
                ],
                retangulo,
            )
            for linhas, retangulo in paginas
        ]
    return [
        ler_pagina(linhas, retangulo, indice, laterais)
        for indice, (linhas, retangulo) in enumerate(paginas)
    ]


def principal():
    comando, caminho, *resto = sys.argv[1:]
    documento = pymupdf.open(caminho)
    if comando == "paginas":
        print(len(documento))
    elif comando == "texto":
        paginas = ler_documento(documento, laterais="laterais" in resto)
        sys.stdout.buffer.write(json.dumps({"paginas": paginas}, ensure_ascii=False).encode("utf-8"))
    elif comando == "imagem":
        imagem = documento[int(resto[0]) - 1].get_pixmap(dpi=int(resto[1]) if len(resto) > 1 else 110)
        sys.stdout.buffer.write(imagem.tobytes("png"))
    else:
        sys.exit(f"Comando desconhecido: {comando}")


principal()
