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

/**
 * Grava em segundo plano, um arquivo por vez. Cada documento pendente guarda só
 * o conteúdo mais recente, então mudanças seguidas não se atropelam nem são
 * gravadas fora de ordem. Um documento que falhou continua pendente até dar
 * certo, mudar de novo ou ser descartado.
 */
export class Gravador {
  readonly #armazenamento: Armazenamento;
  readonly #aoMudar: () => void;
  readonly #pendentes = new Map<string, Documento>();
  readonly #falhas = new Map<string, Erro>();
  /** Quem espera, e por quem. */
  readonly #esperas = new Map<string, string>();
  #emAndamento: Promise<void> | null = null;
  #segurada: Pasta | null = null;

  constructor(armazenamento: Armazenamento, aoMudar: () => void) {
    this.#armazenamento = armazenamento;
    this.#aoMudar = aoMudar;
  }

  situacao(): Gravacao {
    const [erro] = this.#falhas.values();
    if (erro) return { situacao: "falhou", erro };
    return { situacao: this.#pendentes.size > 0 ? "gravando" : "salva" };
  }

  agendar(documento: Documento): void {
    const chave = chaveDe(documento);
    this.#pendentes.set(chave, documento);
    this.#falhas.delete(chave);
    this.#aoMudar();
    this.#comecar();
  }

  /**
   * Até o que há para gravar em `primeiro` estar em disco, `segundo` espera, mesmo que `primeiro`
   * falhe. É para quando os dois mudam juntos e uma queda entre as gravações só pode deixar o
   * primeiro mudado. Chame com `primeiro` já agendado e `segundo` ainda não.
   */
  ordenar(pasta: Pasta, primeiro: string, segundo: string): void {
    this.#esperas.set(chaveDe({ pasta, arquivo: segundo }), chaveDe({ pasta, arquivo: primeiro }));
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
    const chaves = () => this.#chavesPendentes(pasta);
    for (const chave of chaves()) this.#falhas.delete(chave);
    this.#aoMudar();
    while (chaves().some((chave) => this.#podeGravar(chave))) {
      await (this.#emAndamento ??= this.#esvaziar());
    }
    const erro = chaves()
      .map((chave) => this.#falhas.get(chave))
      .find((falha) => falha !== undefined);
    return erro ? { ok: false, erro } : sucesso;
  }

  descartar(pasta: Pasta): void {
    for (const chave of this.#chavesPendentes(pasta)) {
      this.#pendentes.delete(chave);
      this.#falhas.delete(chave);
      this.#esperas.delete(chave);
    }
    this.#aoMudar();
  }

  #comecar(): void {
    if (!this.#emAndamento && this.#proximo()) this.#emAndamento = this.#esvaziar();
  }

  #proximo(): [string, Documento] | undefined {
    const segurada = this.#segurada && nomeDa(this.#segurada);
    return [...this.#pendentes].find(
      ([chave, { pasta }]) => this.#podeGravar(chave) && nomeDa(pasta) !== segurada,
    );
  }

  #podeGravar(chave: string): boolean {
    return !this.#falhas.has(chave) && !this.#esperas.has(chave);
  }

  /** Está em disco: quem esperava por ele já pode ir. */
  #retirar(chave: string): void {
    this.#pendentes.delete(chave);
    for (const [segundo, primeiro] of this.#esperas) {
      if (primeiro === chave) this.#esperas.delete(segundo);
    }
  }

  #chavesPendentes(pasta?: Pasta): string[] {
    return [...this.#pendentes]
      .filter(([, documento]) => !pasta || nomeDa(documento.pasta) === nomeDa(pasta))
      .map(([chave]) => chave);
  }

  async #esvaziar(): Promise<void> {
    for (;;) {
      const proximo = this.#proximo();
      if (!proximo) break;
      const [chave, documento] = proximo;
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
      if (this.#pendentes.get(chave) === documento) {
        if (erro) this.#falhas.set(chave, erro);
        else this.#retirar(chave);
      }
      this.#aoMudar();
    }
    this.#emAndamento = null;
  }
}

function nomeDa(pasta: Pasta): string {
  return pasta.tipo === "dados" ? "dados" : `campanha ${pasta.caminho}`;
}

function chaveDe({ pasta, arquivo }: Pick<Documento, "pasta" | "arquivo">): string {
  return `${nomeDa(pasta)}\n${arquivo}`;
}
