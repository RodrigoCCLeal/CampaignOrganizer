import { arrumarEtiquetas, mesmaEtiqueta } from "./etiquetas";
import type { Gravador } from "./gravador";
import { copiarParaCampanha } from "./imagens";
import { ARQUIVO_DAS_NOTAS, serializarNotas, type Nota } from "./nota";
import type { Pasta, Portas } from "./portas";
import {
  falha,
  nenhumaCampanhaAberta,
  sucesso,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";

export interface NovaNota {
  readonly titulo: string;
  readonly texto?: string;
  readonly etiquetas?: readonly string[];
}

export interface MudancaDeNota extends Partial<NovaNota> {
  /** Só para retirar. Escolher uma imagem é outra ação, porque a copia. */
  readonly imagem?: null;
}

export interface FiltroDeNotas {
  readonly etiqueta?: string;
}

/** As Notas da Campanha aberta. */
export class Notas {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #aoMudar: () => void;
  #pasta: Pasta | null = null;
  #lista: readonly Nota[] = [];

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#aoMudar = aoMudar;
  }

  /** Passa a cuidar das Notas de outra Campanha; `null` quando nenhuma fica aberta. */
  trocarCampanha(pasta: Pasta | null, lista: readonly Nota[]): void {
    this.#pasta = pasta;
    this.#substituir(lista);
  }

  achar(id: string): Nota | null {
    return this.#lista.find((nota) => nota.id === id) ?? null;
  }

  listar({ etiqueta }: FiltroDeNotas = {}): readonly Nota[] {
    if (etiqueta === undefined) return this.#lista;
    return this.#lista.filter((nota) => nota.etiquetas.some((sua) => mesmaEtiqueta(sua, etiqueta)));
  }

  /** Todas as etiquetas em uso. */
  etiquetas(): readonly string[] {
    return arrumarEtiquetas(this.#lista.flatMap((nota) => nota.etiquetas)).sort(ordem.compare);
  }

  criar({ titulo, texto = "", etiquetas = [] }: NovaNota): ResultadoDaCriacao {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    if (!titulo.trim()) return tituloObrigatorio;
    const id = this.#portas.ids.novo();
    const nota: Nota = {
      id,
      titulo: titulo.trim(),
      texto,
      etiquetas: arrumarEtiquetas(etiquetas),
      imagem: null,
    };
    this.#gravar(this.#pasta, [...this.#lista, nota]);
    return { ok: true, id };
  }

  /** Vale na hora; a gravação segue em segundo plano. */
  alterar(id: string, mudanca: MudancaDeNota): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const atual = this.achar(id);
    if (!atual) return notaNaoEncontrada;
    const titulo = (mudanca.titulo ?? atual.titulo).trim();
    if (!titulo) return tituloObrigatorio;

    this.#trocar(this.#pasta, atual, {
      ...atual,
      titulo,
      texto: mudanca.texto ?? atual.texto,
      etiquetas: arrumarEtiquetas(mudanca.etiquetas ?? atual.etiquetas),
      imagem: mudanca.imagem === null ? null : atual.imagem,
    });
    return sucesso;
  }

  /** A Campanha não pode ser trocada durante a cópia: use pela fila de ações. */
  async escolherImagem(id: string, origem: string): Promise<Resultado> {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    if (!this.achar(id)) return notaNaoEncontrada;
    const copia = await copiarParaCampanha(this.#portas, origem, this.#pasta);
    if (!copia.ok) return copia;

    // A Nota pode ter mudado durante a cópia.
    const atual = this.achar(id);
    if (!atual) return notaNaoEncontrada;
    this.#trocar(this.#pasta, atual, { ...atual, imagem: copia.imagem });
    return sucesso;
  }

  #trocar(pasta: Pasta, atual: Nota, nova: Nota): void {
    this.#gravar(pasta, this.#lista.map((nota) => (nota === atual ? nova : nota)));
  }

  #gravar(pasta: Pasta, lista: readonly Nota[]): void {
    this.#substituir(lista);
    this.#gravador.agendar({
      pasta,
      arquivo: ARQUIVO_DAS_NOTAS,
      conteudo: serializarNotas(this.#lista),
      descricao: "as Notas",
    });
  }

  #substituir(lista: readonly Nota[]): void {
    this.#lista = [...lista].sort((a, b) => ordem.compare(a.titulo, b.titulo));
    this.#aoMudar();
  }
}

/** Alfabética, sem separar maiúsculas e acentos, com "Sessão 2" antes de "Sessão 10". */
const ordem = new Intl.Collator("pt-BR", { numeric: true });

const tituloObrigatorio = falha("dados-invalidos", "Dê um título à Nota.");
const notaNaoEncontrada = falha("item-nao-encontrado", "Esta Nota não existe mais.");
