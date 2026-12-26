"""Lê um PDF com o PyMuPDF e devolve o texto ou a imagem de uma página pela saída padrão.

    python extrair.py paginas <pdf>
    python extrair.py texto <pdf>
    python extrair.py imagem <pdf> <página do PDF> [pontos por polegada]

Não grava nada: quem chama decide onde guardar. Não usa a rede.
"""

import json
import re
import statistics
import sys
import unicodedata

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


def limpar(texto):
    texto = unicodedata.normalize("NFC", texto)
    # Espaços especiais, e o hífen que só existe para partir a palavra no fim da linha.
    return texto.replace("\u00a0", " ").replace("\u00ad", "-").replace("\u200b", "")


def escrever(spans):
    """O texto de uma linha, com o negrito entre **."""
    partes = []
    for span in spans:
        texto = limpar(span["text"])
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


def ler_pagina(pagina, indice):
    """`impresso` é o número que está na própria página, ou `null` se ela não o mostra."""
    altura = pagina.rect.height
    linhas, impresso = [], None
    for linha in linhas_da(pagina):
        if linha["y1"] <= altura * MARGEM or linha["y0"] >= altura * (1 - MARGEM):
            texto = linha["texto"].replace("**", "").strip()
            if re.fullmatch(r"\d{1,3}", texto):
                impresso = int(texto)
                continue
        linhas.append(linha)
    vaos = vaos_entre_colunas(linhas, pagina.rect.width)
    return {"pdf": indice + 1, "impresso": impresso, "linhas": em_ordem_de_leitura(linhas, vaos)}


def principal():
    comando, caminho, *resto = sys.argv[1:]
    documento = pymupdf.open(caminho)
    if comando == "paginas":
        print(len(documento))
    elif comando == "texto":
        paginas = [ler_pagina(pagina, indice) for indice, pagina in enumerate(documento)]
        sys.stdout.buffer.write(json.dumps({"paginas": paginas}, ensure_ascii=False).encode("utf-8"))
    elif comando == "imagem":
        imagem = documento[int(resto[0]) - 1].get_pixmap(dpi=int(resto[1]) if len(resto) > 1 else 110)
        sys.stdout.buffer.write(imagem.tobytes("png"))
    else:
        sys.exit(f"Comando desconhecido: {comando}")


principal()
