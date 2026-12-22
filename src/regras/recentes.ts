import { ArquivoDeDados } from "./arquivo-de-dados";
import type { Campanha } from "./campanha";
import { ehObjeto } from "./formato";
import type { Gravador } from "./gravador";
import type { Portas } from "./portas";
import type { Resultado } from "./resultado";

const LIMITE = 10;

export interface CampanhaRecente {
  readonly pasta: string;
  readonly nome: string;
  /** Data e hora em ISO 8601. */
  readonly abertaEm: string;
}

/** As últimas Campanhas abertas neste computador, da mais recente para a mais antiga. */
export class Recentes {
  readonly #portas: Portas;
  readonly #arquivo: ArquivoDeDados<{ readonly campanhas: readonly CampanhaRecente[] }>;
  readonly #aoMudar: () => void;
  #lista: readonly CampanhaRecente[] = [];

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#portas = portas;
    this.#aoMudar = aoMudar;
    this.#arquivo = new ArquivoDeDados(portas.armazenamento, gravador, {
      nome: "recentes",
      versao: 1,
      descricao: "a lista de Campanhas recentes",
      ler: ({ campanhas }) =>
        Array.isArray(campanhas) && campanhas.every(ehRecente) ? { campanhas } : null,
      avisos: {
        danificado: `A lista de Campanhas recentes estava danificada e recomeçou vazia. ${COMO_ABRIR}`,
        versaoMaisNova: `A lista de Campanhas recentes foi salva por uma versão mais nova do aplicativo e não será alterada. ${COMO_ABRIR}`,
        ilegivel: COMO_ABRIR,
      },
    });
  }

  get lista(): readonly CampanhaRecente[] {
    return this.#lista;
  }

  carregar(): Promise<Resultado> {
    return this.#arquivo.carregar(({ campanhas }) => {
      this.#lista = campanhas;
      this.#aoMudar();
    });
  }

  registrarAbertura({ pasta, nome }: Campanha): void {
    const recente = { pasta, nome, abertaEm: this.#portas.relogio.agora().toISOString() };
    const outras = this.#lista.filter((outra) => outra.pasta !== pasta);
    this.#substituir([recente, ...outras].slice(0, LIMITE));
  }

  atualizarNome({ pasta, nome }: Campanha): void {
    const atual = this.#lista.find((recente) => recente.pasta === pasta);
    if (!atual || atual.nome === nome) return;
    this.#substituir(
      this.#lista.map((recente) => (recente === atual ? { ...recente, nome } : recente)),
    );
  }

  #substituir(lista: readonly CampanhaRecente[]): void {
    this.#lista = lista;
    this.#aoMudar();
    this.#arquivo.gravar({ campanhas: lista });
  }
}

const COMO_ABRIR = 'Suas Campanhas continuam nas pastas delas: use "Abrir pasta".';

function ehRecente(valor: unknown): valor is CampanhaRecente {
  return (
    ehObjeto(valor) &&
    typeof valor.pasta === "string" &&
    typeof valor.nome === "string" &&
    typeof valor.abertaEm === "string" &&
    !Number.isNaN(Date.parse(valor.abertaEm))
  );
}
