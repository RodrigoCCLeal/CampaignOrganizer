import { ArquivoDeDados } from "./arquivo-de-dados";
import type { Gravador } from "./gravador";
import type { Portas } from "./portas";
import type { Resultado } from "./resultado";

export type Tema = "escuro" | "claro";

/** O que o Mestre escolheu para o aplicativo, seja qual for a Campanha. */
export class Preferencias {
  readonly #arquivo: ArquivoDeDados<{ readonly tema: Tema }>;
  readonly #aoMudar: () => void;
  #tema: Tema = "escuro";

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#aoMudar = aoMudar;
    this.#arquivo = new ArquivoDeDados(portas.armazenamento, gravador, {
      nome: "preferencias",
      versao: 1,
      descricao: "as preferências",
      ler: ({ tema }) => (ehTema(tema) ? { tema } : null),
      avisos: {
        danificado: "As preferências estavam danificadas, e o aplicativo voltou ao tema escuro.",
        versaoMaisNova: `As preferências foram salvas por uma versão mais nova do aplicativo e não serão alteradas. ${NAO_SERA_LEMBRADA}`,
        ilegivel: NAO_SERA_LEMBRADA,
      },
    });
  }

  get tema(): Tema {
    return this.#tema;
  }

  carregar(): Promise<Resultado> {
    return this.#arquivo.carregar(({ tema }) => {
      this.#tema = tema;
      this.#aoMudar();
    });
  }

  escolherTema(tema: Tema): void {
    if (tema === this.#tema) return;
    this.#tema = tema;
    this.#aoMudar();
    this.#arquivo.gravar({ tema });
  }
}

const NAO_SERA_LEMBRADA =
  "O aplicativo abriu no tema escuro, e a escolha feita agora vale só até ele ser fechado.";

function ehTema(valor: unknown): valor is Tema {
  return valor === "escuro" || valor === "claro";
}
