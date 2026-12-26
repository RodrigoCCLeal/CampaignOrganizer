import { ArquivoDeDados } from "./arquivo-de-dados";
import { ehObjeto } from "./formato";
import type { Gravador } from "./gravador";
import type { ItemParaLigar } from "./links";
import type { Portas, Relogio } from "./portas";
import type { Resultado } from "./resultado";

/** Quantos a tela Início mostra. */
const MOSTRADOS = 10;
/** Os que passam de `MOSTRADOS` ocupam o lugar dos que forem para a Lixeira. */
const GUARDADOS = 30;
/** Tantas quantas a lista de Campanhas recentes. */
const CAMPANHAS = 10;
/** Em milissegundos. */
const UM_MINUTO = 60_000;

/** Um item aberto ou alterado há pouco. */
export type ItemRecente = ItemParaLigar & {
  /** A última vez em que o Mestre o abriu ou alterou, em ISO 8601. */
  readonly em: string;
};

interface Registro {
  readonly id: string;
  readonly em: string;
}

interface RecentesDaCampanha {
  /** O identificador dela, que continua o mesmo se a pasta mudar de lugar. */
  readonly campanha: string;
  /** Do último para o primeiro. */
  readonly itens: readonly Registro[];
}

/**
 * Os últimos itens que o Mestre abriu ou alterou em cada Campanha. Ficam na pasta de dados do
 * aplicativo, e não na da Campanha: consultar um item não é uma mudança nela, que pediria outra
 * cópia de segurança, e um problema neste arquivo não a impede de abrir.
 */
export class ItensRecentes {
  readonly #relogio: Relogio;
  readonly #arquivo: ArquivoDeDados<{ readonly campanhas: readonly RecentesDaCampanha[] }>;
  readonly #campanhaAberta: () => string | null;
  readonly #aoMudar: () => void;
  #campanhas: readonly RecentesDaCampanha[] = [];

  /** `campanhaAberta` devolve o identificador dela. */
  constructor(
    portas: Portas,
    gravador: Gravador,
    campanhaAberta: () => string | null,
    aoMudar: () => void,
  ) {
    this.#relogio = portas.relogio;
    this.#campanhaAberta = campanhaAberta;
    this.#aoMudar = aoMudar;
    this.#arquivo = new ArquivoDeDados(portas.armazenamento, gravador, {
      nome: "itens-recentes",
      versao: 1,
      descricao: "a lista de itens recentes",
      ler: ({ campanhas }) =>
        Array.isArray(campanhas) && campanhas.every(ehDeUmaCampanha) ? { campanhas } : null,
      avisos: {
        danificado: `A lista de itens recentes da tela Início estava danificada e recomeçou vazia. ${NADA_SE_PERDEU}`,
        versaoMaisNova: `A lista de itens recentes da tela Início foi salva por uma versão mais nova do aplicativo e não será alterada. ${NADA_SE_PERDEU}`,
        ilegivel: NADA_SE_PERDEU,
      },
    });
  }

  carregar(): Promise<Resultado> {
    return this.#arquivo.carregar(({ campanhas }) => {
      this.#campanhas = campanhas;
      this.#aoMudar();
    });
  }

  listar(achar: (id: string) => ItemParaLigar | null): readonly ItemRecente[] {
    return this.#registros()
      .flatMap(({ id, em }) => {
        const item = achar(id);
        return item ? [{ ...item, em }] : [];
      })
      .slice(0, MOSTRADOS);
  }

  registrar(ids: readonly string[]): void {
    const campanha = this.#campanhaAberta();
    if (campanha === null) return;
    const agora = this.#relogio.agora();
    if (this.#acabouDeRegistrar(ids, agora)) return;
    const em = agora.toISOString();
    const itens = [
      ...ids.map((id) => ({ id, em })),
      ...this.#registros().filter(({ id }) => !ids.includes(id)),
    ].slice(0, GUARDADOS);
    const outras = this.#campanhas.filter((outra) => outra.campanha !== campanha);
    this.#campanhas = [{ campanha, itens }, ...outras].slice(0, CAMPANHAS);
    this.#aoMudar();
    this.#arquivo.gravar({ campanhas: this.#campanhas });
  }

  /** Cada tecla em um texto é uma alteração: gravar a mesma ordem outra vez não serviria a nada. */
  #acabouDeRegistrar(ids: readonly string[], agora: Date): boolean {
    const primeiros = this.#registros().slice(0, ids.length);
    return ids.every((id, indice) => {
      const registro = primeiros[indice];
      if (registro?.id !== id) return false;
      const passou = agora.getTime() - Date.parse(registro.em);
      return passou >= 0 && passou < UM_MINUTO;
    });
  }

  #registros(): readonly Registro[] {
    const aberta = this.#campanhaAberta();
    return this.#campanhas.find(({ campanha }) => campanha === aberta)?.itens ?? [];
  }
}

const NADA_SE_PERDEU = "Os itens continuam nas Campanhas.";

function ehDeUmaCampanha(valor: unknown): valor is RecentesDaCampanha {
  return (
    ehObjeto(valor) &&
    typeof valor.campanha === "string" &&
    Array.isArray(valor.itens) &&
    valor.itens.every(ehRegistro) &&
    new Set(valor.itens.map(({ id }) => id)).size === valor.itens.length
  );
}

function ehRegistro(valor: unknown): valor is Registro {
  return (
    ehObjeto(valor) &&
    typeof valor.id === "string" &&
    typeof valor.em === "string" &&
    !Number.isNaN(Date.parse(valor.em))
  );
}
