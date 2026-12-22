import {
  textoSimples,
  type Bloco,
  type TextoFormatado,
  type TipoDeBloco,
  type Trecho,
} from "./texto-formatado";

/** Um ponto entre dois caracteres de um bloco. Um link conta como um caractere. */
export interface Posicao {
  readonly bloco: number;
  readonly deslocamento: number;
}

/** De onde a seleção começou até onde está o cursor, que pode vir antes. */
export interface Selecao {
  readonly ancora: Posicao;
  readonly foco: Posicao;
}

interface Passo {
  readonly blocos: TextoFormatado;
  readonly selecao: Selecao;
}

const MAXIMO_DE_PASSOS = 500;
const paragrafoVazio: Bloco = { tipo: "paragrafo", trechos: [] };
const caracteres = new Intl.Segmenter("pt-BR");

/**
 * A edição em andamento de um texto formatado: o cursor, o que o Mestre faz com
 * ele, o desfazer e a busca aberta por `@`. A tela só repassa o teclado e o
 * mouse e mostra o resultado; guardar o texto no item é com `acoes`.
 */
export class EdicaoDeTexto {
  /** Sempre tem ao menos um bloco, onde fica o cursor. */
  #blocos: TextoFormatado = [paragrafoVazio];
  #selecao = cursor({ bloco: 0, deslocamento: 0 });
  /** Escolhido sem seleção, para o que for digitado em seguida. */
  #proximoNegrito: boolean | null = null;
  /** Onde está o `@` da busca aberta. */
  #arroba: Posicao | null = null;

  #desfeitos: Passo[] = [];
  #passos: Passo[] = [];
  /** O que o desfazer devolve quando a mudança foi em outro ponto do texto. */
  #selecaoOriginal: Selecao | null = null;
  /** Mudanças seguidas do mesmo grupo são desfeitas juntas. */
  #grupo: "digitar" | "apagar" | null = null;

  constructor(texto: TextoFormatado) {
    this.trocar(texto);
  }

  get texto(): TextoFormatado {
    return this.#blocos;
  }

  get selecao(): Selecao {
    return this.#selecao;
  }

  /** Se toda a seleção está em negrito ou, sem ela, se o que for digitado ficará. */
  get negrito(): boolean {
    const { inicio, fim, vazia } = this.#intervalo();
    if (vazia) return this.#proximoNegrito ?? this.#negritoEm(inicio);
    const trechos = recortar(this.#blocos, inicio, fim).flatMap((bloco) => bloco.trechos);
    return trechos.length > 0 && trechos.every((trecho) => trecho.negrito);
  }

  /** O tipo de todas as linhas da seleção; `null` se forem diferentes. */
  get tipo(): TipoDeBloco | null {
    const [primeiro, ...outros] = this.#linhasDaSelecao();
    const tipo = this.#bloco(primeiro!).tipo;
    return outros.every((indice) => this.#bloco(indice).tipo === tipo) ? tipo : null;
  }

  /** A parte selecionada, para copiar. Vazia se não houver seleção. */
  get selecionado(): TextoFormatado {
    const { inicio, fim, vazia } = this.#intervalo();
    if (vazia) return [];
    const blocos = recortar(this.#blocos, inicio, fim);
    const parteDeUmaLinha =
      inicio.bloco === fim.bloco && tamanho(blocos[0]!) < tamanho(this.#bloco(inicio.bloco));
    return parteDeUmaLinha ? [{ ...blocos[0]!, tipo: "paragrafo" }] : blocos;
  }

  /** O que foi digitado depois do `@`; `null` se não há um link sendo criado. */
  get buscaDeLink(): string | null {
    const arroba = this.#arroba;
    const { fim, vazia } = this.#intervalo();
    if (!arroba || !vazia || !vemDepoisNaLinha(fim, arroba)) return null;
    const trechos = cortar(this.#bloco(arroba.bloco).trechos, arroba.deslocamento, fim.deslocamento);
    if (trechos.some((trecho) => "link" in trecho)) return null;
    const [sinal, ...busca] = trechos.map((trecho) => ("texto" in trecho ? trecho.texto : "")).join("");
    return sinal === "@" && !/^\s/.test(busca[0] ?? "") ? busca.join("") : null;
  }

  /** O texto mudou fora desta edição, que recomeça com ele. */
  trocar(texto: TextoFormatado): void {
    this.#blocos = texto.length > 0 ? texto : [paragrafoVazio];
    this.#passos = [];
    this.#desfeitos = [];
    this.#posicionar(this.#selecao);
  }

  selecionar(selecao: Selecao): void {
    const { ancora, foco } = this.#selecao;
    if (iguais(selecao.ancora, ancora) && iguais(selecao.foco, foco)) return;
    this.#posicionar(selecao);
  }

  /** Um caractere ou poucos, sem quebra de linha. */
  digitar(texto: string): void {
    const { inicio } = this.#intervalo();
    const anterior = this.#textoAntes(inicio);
    // Cada palavra é um passo do desfazer.
    if (/\s$/.test(anterior) && !/^\s/.test(texto)) this.#grupo = null;
    this.#inserir([{ tipo: "paragrafo", trechos: [this.#comNegrito({ texto })] }], "digitar");
    if (texto === "@" && !/[\p{L}\p{N}]$/u.test(anterior)) this.#arroba = inicio;
  }

  /** O Enter. */
  quebrar(): void {
    const { inicio, fim, vazia } = this.#intervalo();
    const { tipo } = this.#bloco(inicio.bloco);
    const antes = cortar(this.#bloco(inicio.bloco).trechos, 0, inicio.deslocamento);
    const depois = cortar(this.#bloco(fim.bloco).trechos, fim.deslocamento);
    if (vazia && tipo === "lista" && antes.length === 0 && depois.length === 0) {
      this.#trocarBlocos(inicio.bloco, fim.bloco, [paragrafoVazio], inicio);
      return;
    }
    // Uma linha vazia ao lado de um título não é título.
    const linha = (tipo: TipoDeBloco, trechos: readonly Trecho[]): Bloco => ({
      tipo: tipo === "titulo" && trechos.length === 0 ? "paragrafo" : tipo,
      trechos,
    });
    this.#trocarBlocos(
      inicio.bloco,
      fim.bloco,
      [linha(tipo, antes), linha(this.#bloco(fim.bloco).tipo, depois)],
      { bloco: inicio.bloco + 1, deslocamento: 0 },
    );
  }

  /**
   * A seleção ou, sem ela, o caractere ou a quebra de linha ao lado do cursor.
   * `alvo` é o que apagar no lugar da seleção, como a palavra inteira.
   */
  apagar(sentido: "antes" | "depois", alvo?: Selecao): void {
    this.#noAlvo(alvo, () => this.#apagar(sentido));
  }

  #apagar(sentido: "antes" | "depois"): void {
    const { inicio, fim, vazia } = this.#intervalo();
    if (!vazia) {
      this.#remover(inicio, fim, null);
      return;
    }
    const { bloco, deslocamento } = inicio;
    const atual = this.#bloco(bloco);
    if (sentido === "antes") {
      if (deslocamento > 0) {
        const largura = ultimoCaractere(cortar(atual.trechos, 0, deslocamento));
        this.#remover({ bloco, deslocamento: deslocamento - largura }, fim, "apagar");
      } else if (atual.tipo !== "paragrafo") {
        this.#trocarBlocos(bloco, bloco, [{ ...atual, tipo: "paragrafo" }], inicio);
      } else if (bloco > 0) {
        this.#remover(this.#fimDo(bloco - 1), fim, null);
      }
    } else if (deslocamento < tamanho(atual)) {
      const largura = primeiroCaractere(cortar(atual.trechos, deslocamento));
      this.#remover(inicio, { bloco, deslocamento: deslocamento + largura }, "apagar");
    } else if (bloco < this.#blocos.length - 1) {
      this.#remover(inicio, { bloco: bloco + 1, deslocamento: 0 }, null);
    }
  }

  /**
   * No lugar da seleção ou do `alvo`. Texto de fora do app chega como `string` e
   * entra sem formatação.
   */
  colar(conteudo: TextoFormatado | string, alvo?: Selecao): void {
    this.#noAlvo(alvo, () => this.#colar(conteudo));
  }

  #colar(conteudo: TextoFormatado | string): void {
    if (conteudo.length === 0) return;
    if (typeof conteudo !== "string") {
      this.#inserir(conteudo, null);
      return;
    }
    const { tipo } = this.#bloco(this.#intervalo().inicio.bloco);
    this.#inserir(
      textoSimples(conteudo).map(({ trechos }) => ({
        tipo: tipo === "lista" ? "lista" : "paragrafo",
        trechos: trechos.map((trecho) => this.#comNegrito(trecho)),
      })),
      null,
    );
  }

  alternarNegrito(): void {
    const { inicio, fim, vazia } = this.#intervalo();
    const negrito = !this.negrito;
    if (vazia) {
      this.#proximoNegrito = negrito;
      return;
    }
    const blocos = this.#blocos.slice(inicio.bloco, fim.bloco + 1).map((bloco, indice) => {
      const de = indice === 0 ? inicio.deslocamento : 0;
      const ate = inicio.bloco + indice === fim.bloco ? fim.deslocamento : tamanho(bloco);
      const { trechos } = bloco;
      const mudados = cortar(trechos, de, ate).map((trecho) => comNegrito(trecho, negrito));
      return { ...bloco, trechos: juntar(cortar(trechos, 0, de), mudados, cortar(trechos, ate)) };
    });
    this.#trocarBlocos(inicio.bloco, fim.bloco, blocos, this.#selecao);
  }

  /** Passa as linhas da seleção a título ou lista ou, se já forem, de volta a parágrafo. */
  alternarTipo(tipo: Exclude<TipoDeBloco, "paragrafo">): void {
    const novo = this.tipo === tipo ? "paragrafo" : tipo;
    const linhas = this.#linhasDaSelecao();
    const blocos = linhas.map((indice) => ({ ...this.#bloco(indice), tipo: novo }) as const);
    this.#trocarBlocos(linhas[0]!, linhas.at(-1)!, blocos, this.#selecao);
  }

  /** Põe um link no lugar do `@` e da busca. */
  inserirLink(id: string): void {
    const arroba = this.#arroba;
    if (this.buscaDeLink === null || !arroba) return;
    const link = this.#comNegrito({ link: id });
    this.#substituir(arroba, this.#selecao.foco, [{ tipo: "paragrafo", trechos: [link] }], null);
  }

  /** O `@` fica no texto como um caractere comum. */
  dispensarSugestoes(): void {
    this.#arroba = null;
  }

  /** Devolve `false` se não havia o que desfazer. */
  desfazer(): boolean {
    return this.#restaurar(this.#passos, this.#desfeitos);
  }

  refazer(): boolean {
    return this.#restaurar(this.#desfeitos, this.#passos);
  }

  #restaurar(de: Passo[], para: Passo[]): boolean {
    const passo = de.pop();
    if (!passo) return false;
    para.push({ blocos: this.#blocos, selecao: this.#selecao });
    this.#blocos = passo.blocos;
    this.#posicionar(passo.selecao);
    this.#arroba = null;
    return true;
  }

  #noAlvo(alvo: Selecao | undefined, mudar: () => void): void {
    if (!alvo) {
      mudar();
      return;
    }
    const { texto, selecao } = this;
    this.#selecaoOriginal = selecao;
    this.#posicionar(alvo);
    mudar();
    this.#selecaoOriginal = null;
    if (this.texto === texto) this.#posicionar(selecao);
  }

  #inserir(novos: TextoFormatado, grupo: "digitar" | null): void {
    const { inicio, fim } = this.#intervalo();
    this.#substituir(inicio, fim, novos, grupo);
  }

  /** `novos` tem ao menos um bloco; o primeiro e o último se juntam ao que há em volta. */
  #substituir(
    inicio: Posicao,
    fim: Posicao,
    novos: TextoFormatado,
    grupo: "digitar" | null,
  ): void {
    const { tipo, trechos } = this.#bloco(inicio.bloco);
    const antes = cortar(trechos, 0, inicio.deslocamento);
    const depois = cortar(this.#bloco(fim.bloco).trechos, fim.deslocamento);
    const primeiro = novos[0]!;
    const ultimo = novos.at(-1)!;
    const recebeOTipo =
      tipo === "paragrafo" && antes.length === 0 && (novos.length > 1 || depois.length === 0);
    const tipoDoInicio = recebeOTipo ? primeiro.tipo : tipo;

    const blocos =
      novos.length === 1
        ? [{ tipo: tipoDoInicio, trechos: juntar(antes, primeiro.trechos, depois) }]
        : [
            { tipo: tipoDoInicio, trechos: juntar(antes, primeiro.trechos) },
            ...novos.slice(1, -1),
            {
              tipo: ultimo.trechos.length > 0 ? ultimo.tipo : tipo,
              trechos: juntar(ultimo.trechos, depois),
            },
          ];
    this.#trocarBlocos(
      inicio.bloco,
      fim.bloco,
      blocos,
      {
        bloco: inicio.bloco + novos.length - 1,
        deslocamento: tamanho(ultimo) + (novos.length === 1 ? inicio.deslocamento : 0),
      },
      grupo,
    );
  }

  #remover(inicio: Posicao, fim: Posicao, grupo: "apagar" | null): void {
    const primeiro = this.#bloco(inicio.bloco);
    const ultimo = this.#bloco(fim.bloco);
    const depois = cortar(ultimo.trechos, fim.deslocamento);
    // Se nada sobrou da primeira linha, a última continua como era.
    const tipo = inicio.deslocamento === 0 && depois.length > 0 ? ultimo.tipo : primeiro.tipo;
    const trechos = juntar(cortar(primeiro.trechos, 0, inicio.deslocamento), depois);
    this.#trocarBlocos(inicio.bloco, fim.bloco, [{ tipo, trechos }], inicio, grupo);
  }

  /** Toda mudança passa por aqui, e só os blocos que mudaram são objetos novos. */
  #trocarBlocos(
    de: number,
    ate: number,
    novos: TextoFormatado,
    depois: Posicao | Selecao,
    grupo: "digitar" | "apagar" | null = null,
  ): void {
    if (grupo === null || grupo !== this.#grupo) {
      const selecao = this.#selecaoOriginal ?? this.#selecao;
      this.#passos.push({ blocos: this.#blocos, selecao });
      if (this.#passos.length > MAXIMO_DE_PASSOS) this.#passos.shift();
    }
    this.#desfeitos = [];
    this.#blocos = [...this.#blocos.slice(0, de), ...novos, ...this.#blocos.slice(ate + 1)];
    this.#posicionar("foco" in depois ? depois : cursor(depois));
    this.#grupo = grupo;
  }

  #posicionar({ ancora, foco }: Selecao): void {
    this.#selecao = { ancora: this.#limitar(ancora), foco: this.#limitar(foco) };
    this.#proximoNegrito = null;
    this.#grupo = null;
    // Ao sair do que estava digitando, o @ volta a ser um caractere comum.
    if (this.#arroba && !vemDepoisNaLinha(this.#selecao.foco, this.#arroba)) this.#arroba = null;
  }

  #limitar({ bloco, deslocamento }: Posicao): Posicao {
    const indice = Math.min(bloco, this.#blocos.length - 1);
    return { bloco: indice, deslocamento: Math.min(deslocamento, tamanho(this.#bloco(indice))) };
  }

  /** Os índices das linhas que a seleção alcança. Terminar no começo de uma não a inclui. */
  #linhasDaSelecao(): number[] {
    const { inicio, fim } = this.#intervalo();
    const ultima = fim.bloco > inicio.bloco && fim.deslocamento === 0 ? fim.bloco - 1 : fim.bloco;
    return Array.from({ length: ultima - inicio.bloco + 1 }, (_, indice) => inicio.bloco + indice);
  }

  #intervalo(): { inicio: Posicao; fim: Posicao; vazia: boolean } {
    const { ancora, foco } = this.#selecao;
    const invertida =
      foco.bloco < ancora.bloco ||
      (foco.bloco === ancora.bloco && foco.deslocamento < ancora.deslocamento);
    return {
      inicio: invertida ? foco : ancora,
      fim: invertida ? ancora : foco,
      vazia: iguais(ancora, foco),
    };
  }

  #bloco(indice: number): Bloco {
    return this.#blocos[indice]!;
  }

  #fimDo(bloco: number): Posicao {
    return { bloco, deslocamento: tamanho(this.#bloco(bloco)) };
  }

  /** O texto logo antes, até o começo da linha ou um link. */
  #textoAntes({ bloco, deslocamento }: Posicao): string {
    const trecho = cortar(this.#bloco(bloco).trechos, 0, deslocamento).at(-1);
    return trecho && "texto" in trecho ? trecho.texto : "";
  }

  /** O negrito do caractere anterior ou, no começo da linha, o do primeiro. */
  #negritoEm({ bloco, deslocamento }: Posicao): boolean {
    const { trechos } = this.#bloco(bloco);
    return (cortar(trechos, 0, deslocamento).at(-1) ?? trechos[0])?.negrito ?? false;
  }

  #comNegrito(trecho: Trecho): Trecho {
    return comNegrito(trecho, this.negrito);
  }
}

function cursor(posicao: Posicao): Selecao {
  return { ancora: posicao, foco: posicao };
}

function iguais(a: Posicao, b: Posicao): boolean {
  return a.bloco === b.bloco && a.deslocamento === b.deslocamento;
}

function vemDepoisNaLinha(posicao: Posicao, outra: Posicao): boolean {
  return posicao.bloco === outra.bloco && posicao.deslocamento > outra.deslocamento;
}

function comNegrito(trecho: Trecho, negrito: boolean): Trecho {
  const conteudo = "link" in trecho ? { link: trecho.link } : { texto: trecho.texto };
  return negrito ? { ...conteudo, negrito } : conteudo;
}

function largura(trecho: Trecho): number {
  return "link" in trecho ? 1 : trecho.texto.length;
}

function tamanho({ trechos }: Bloco): number {
  return trechos.reduce((soma, trecho) => soma + largura(trecho), 0);
}

function cortar(trechos: readonly Trecho[], de: number, ate = Infinity): Trecho[] {
  const cortados: Trecho[] = [];
  let inicio = 0;
  for (const trecho of trechos) {
    const fim = inicio + largura(trecho);
    if (fim > de && inicio < ate) {
      cortados.push(
        "link" in trecho
          ? trecho
          : { ...trecho, texto: trecho.texto.slice(Math.max(de - inicio, 0), ate - inicio) },
      );
    }
    inicio = fim;
  }
  return cortados;
}

/** Une textos vizinhos de mesmo negrito, para cada texto ter uma só forma de ser guardado. */
function juntar(...partes: (readonly Trecho[])[]): Trecho[] {
  const juntos: Trecho[] = [];
  for (const trecho of partes.flat()) {
    const anterior = juntos.at(-1);
    if ("texto" in trecho && !trecho.texto) continue;
    if (
      anterior &&
      "texto" in anterior &&
      "texto" in trecho &&
      anterior.negrito === trecho.negrito
    ) {
      juntos[juntos.length - 1] = { ...anterior, texto: anterior.texto + trecho.texto };
    } else {
      juntos.push(trecho);
    }
  }
  return juntos;
}

function recortar(blocos: TextoFormatado, inicio: Posicao, fim: Posicao): Bloco[] {
  return blocos.slice(inicio.bloco, fim.bloco + 1).map(({ tipo, trechos }, indice) => ({
    tipo,
    trechos: cortar(
      trechos,
      indice === 0 ? inicio.deslocamento : 0,
      inicio.bloco + indice === fim.bloco ? fim.deslocamento : Infinity,
    ),
  }));
}

/** Acentos separados e emojis compostos contam como um caractere só. */
function ultimoCaractere(trechos: readonly Trecho[]): number {
  const trecho = trechos.at(-1)!;
  if ("link" in trecho) return 1;
  return caracteres.segment(trecho.texto).containing(trecho.texto.length - 1)!.segment.length;
}

function primeiroCaractere(trechos: readonly Trecho[]): number {
  const trecho = trechos[0]!;
  if ("link" in trecho) return 1;
  return caracteres.segment(trecho.texto).containing(0)!.segment.length;
}
