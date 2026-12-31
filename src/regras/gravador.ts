import { explicarFalha } from "./mensagens";
import type { Armazenamento, Pasta } from "./portas";
import { falha, sucesso, type Erro, type Resultado } from "./resultado";

/** Um arquivo a gravar, sempre inteiro. */
export interface Documento {
  readonly pasta: Pasta;
  readonly arquivo: string;
  readonly conteudo: string;
  /** Como o arquivo é chamado nas mensagens, com artigo: "a Campanha". */
  readonly descricao: string;
}

export type Gravacao =
  | { readonly situacao: "salva" }
  | { readonly situacao: "gravando" }
  | { readonly situacao: "falhou"; readonly erro: Erro };

interface Pendente {
  readonly chave: string;
  documento: Documento;
  erro: Erro | null;
  /** O que precisa estar em disco antes dele. */
  readonly espera: Set<Pendente>;
}

/**
 * Grava em segundo plano, um arquivo por vez. De cada documento fica pendente só
 * o conteúdo mais recente, a menos que `ordenar` precise também de um anterior;
 * então mudanças seguidas não se atropelam nem são gravadas fora de ordem. Um
 * documento que falhou continua pendente até dar certo, mudar de novo ou ser descartado.
 */
export class Gravador {
  readonly #armazenamento: Armazenamento;
  readonly #aoMudar: () => void;
  /** Na ordem em que foram agendados. */
  #pendentes: readonly Pendente[] = [];
  /** Por quem o próximo a ser agendado com esta chave espera. */
  readonly #ordens = new Map<string, Pendente>();
  #emAndamento: Promise<void> | null = null;
  #segurada: Pasta | null = null;

  constructor(armazenamento: Armazenamento, aoMudar: () => void) {
    this.#armazenamento = armazenamento;
    this.#aoMudar = aoMudar;
  }

  situacao(): Gravacao {
    const erro = primeiroErro(this.#pendentes);
    if (erro) return { situacao: "falhou", erro };
    return { situacao: this.#pendentes.length > 0 ? "gravando" : "salva" };
  }

  agendar(documento: Documento): void {
    const chave = chaveDe(documento);
    const antes = this.#ordens.get(chave);
    this.#ordens.delete(chave);
    for (const pendente of this.#pendentes) if (pendente.chave === chave) pendente.erro = null;
    const ultimo = this.#ultimo(chave);
    if (ultimo && !(antes && dependeDe(antes, ultimo))) {
      ultimo.documento = documento;
      if (antes) ultimo.espera.add(antes);
    } else {
      const espera = new Set([ultimo, antes].filter((pendente) => pendente !== undefined));
      this.#pendentes = [...this.#pendentes, { chave, documento, erro: null, espera }];
    }
    this.#aoMudar();
    this.#comecar();
  }

  /**
   * Até o que há para gravar em `primeiro` estar em disco, `segundo` espera, mesmo que `primeiro`
   * falhe. É para quando os dois mudam juntos e uma queda entre as gravações só pode deixar o
   * primeiro mudado. Chame com `primeiro` já agendado e `segundo` ainda não.
   *
   * Se `primeiro` já esperava por `segundo`, por uma mudança anterior no outro sentido, nenhum dos
   * dois poderia ir antes só com o conteúdo mais recente: o de `segundo` que já estava pendente vai
   * antes, e o novo fica para depois.
   */
  ordenar(pasta: Pasta, primeiro: string, segundo: string): void {
    const antes = this.#ultimo(chaveDe({ pasta, arquivo: primeiro }));
    if (antes) this.#ordens.set(chaveDe({ pasta, arquivo: segundo }), antes);
  }

  /**
   * O que for agendado para a pasta espera por `soltar`, a menos que seja descartado
   * antes. Chame sem nada pendente nela, e não chame `concluir` enquanto isso.
   */
  segurar(pasta: Pasta): void {
    this.#segurada = pasta;
  }

  soltar(): void {
    this.#segurada = null;
    this.#comecar();
  }

  /** Grava tudo o que falta (ou só o que falta em uma pasta), inclusive o que tinha falhado. */
  async concluir(pasta?: Pasta): Promise<Resultado> {
    const pendentes = () => this.#daPasta(pasta);
    for (const pendente of pendentes()) pendente.erro = null;
    this.#aoMudar();
    while (pendentes().some(podeGravar)) {
      await (this.#emAndamento ??= this.#esvaziar());
    }
    const erro = primeiroErro(pendentes());
    return erro ? { ok: false, erro } : sucesso;
  }

  descartar(pasta: Pasta): void {
    for (const pendente of this.#daPasta(pasta)) this.#retirar(pendente);
    this.#aoMudar();
  }

  #comecar(): void {
    if (!this.#emAndamento && this.#proximo()) this.#emAndamento = this.#esvaziar();
  }

  #proximo(): Pendente | undefined {
    const segurada = this.#segurada && nomeDa(this.#segurada);
    return this.#pendentes.find(
      (pendente) => podeGravar(pendente) && nomeDa(pendente.documento.pasta) !== segurada,
    );
  }

  /** Está em disco, ou não vai mais: quem esperava por ele já pode ir. */
  #retirar(pendente: Pendente): void {
    this.#pendentes = this.#pendentes.filter((outro) => outro !== pendente);
    for (const { espera } of this.#pendentes) espera.delete(pendente);
  }

  #ultimo(chave: string): Pendente | undefined {
    return this.#pendentes.findLast((pendente) => pendente.chave === chave);
  }

  #daPasta(pasta?: Pasta): readonly Pendente[] {
    return pasta
      ? this.#pendentes.filter(({ documento }) => nomeDa(documento.pasta) === nomeDa(pasta))
      : this.#pendentes;
  }

  async #esvaziar(): Promise<void> {
    for (;;) {
      const proximo = this.#proximo();
      if (!proximo) break;
      const { documento } = proximo;
      let erro: Erro | null = null;
      try {
        await this.#armazenamento.gravarTexto(
          documento.pasta,
          documento.arquivo,
          documento.conteudo,
        );
      } catch (motivo) {
        erro = falha(
          "falha-de-gravacao",
          `Não foi possível salvar ${documento.descricao}: ${explicarFalha(motivo, documento.pasta)} O que já estava salvo no disco foi mantido.`,
        ).erro;
      }
      // Se o documento mudou (ou foi descartado) durante a gravação, este desfecho não vale mais.
      if (this.#pendentes.includes(proximo) && proximo.documento === documento) {
        if (erro) proximo.erro = erro;
        else this.#retirar(proximo);
      }
      this.#aoMudar();
    }
    this.#emAndamento = null;
  }
}

function podeGravar({ erro, espera }: Pendente): boolean {
  return erro === null && espera.size === 0;
}

function dependeDe(pendente: Pendente, outro: Pendente): boolean {
  // Um `Set` percorrido enquanto cresce: cada um é visto uma vez só, por mais caminhos que levem a ele.
  const antes = new Set([pendente]);
  for (const visto of antes) for (const esperado of visto.espera) antes.add(esperado);
  return antes.has(outro);
}

function primeiroErro(pendentes: readonly Pendente[]): Erro | null {
  return pendentes.find(({ erro }) => erro !== null)?.erro ?? null;
}

function nomeDa(pasta: Pasta): string {
  return pasta.tipo === "dados" ? "dados" : `campanha ${pasta.caminho}`;
}

function chaveDe({ pasta, arquivo }: Pick<Documento, "pasta" | "arquivo">): string {
  return `${nomeDa(pasta)}\n${arquivo}`;
}
