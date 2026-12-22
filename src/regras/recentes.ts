import type { Campanha } from "./campanha";
import { ehObjeto, interpretar, serializar } from "./formato";
import type { Gravador } from "./gravador";
import { explicarFalha } from "./mensagens";
import { ehTextoInvalido, type Pasta, type Portas } from "./portas";
import { falha, sucesso, type Resultado } from "./resultado";

const DADOS: Pasta = { tipo: "dados" };
const ARQUIVO = "recentes.json";
const ARQUIVO_DANIFICADO = "recentes-danificado.json";
const VERSAO_DO_FORMATO = 1;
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
  readonly #gravador: Gravador;
  readonly #aoMudar: () => void;
  #lista: readonly CampanhaRecente[] = [];
  /** Falso quando há em disco uma lista que não foi lida e não pode ser perdida. */
  #podeGravar = true;

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#aoMudar = aoMudar;
  }

  get lista(): readonly CampanhaRecente[] {
    return this.#lista;
  }

  async carregar(): Promise<Resultado> {
    let texto: string | null;
    try {
      texto = await this.#portas.armazenamento.lerTexto(DADOS, ARQUIVO);
    } catch (erro) {
      if (ehTextoInvalido(erro)) return danificada;
      this.#podeGravar = false;
      return falha(
        "falha-de-leitura",
        `Não foi possível ler a lista de Campanhas recentes: ${explicarFalha(erro, DADOS)} ${COMO_ABRIR}`,
      );
    }
    if (texto === null) return sucesso;

    const lido = interpretar(texto, VERSAO_DO_FORMATO);
    if (lido.situacao === "versao-mais-nova") {
      this.#podeGravar = false;
      return falha(
        "versao-mais-nova",
        `A lista de Campanhas recentes foi salva por uma versão mais nova do aplicativo e não será alterada. ${COMO_ABRIR}`,
      );
    }
    const lista = lido.situacao === "valido" ? lido.dados.campanhas : null;
    if (!Array.isArray(lista) || !lista.every(ehRecente)) {
      this.#agendar(ARQUIVO_DANIFICADO, texto);
      return danificada;
    }
    this.#lista = lista;
    this.#aoMudar();
    return sucesso;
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
    if (this.#podeGravar) {
      this.#agendar(ARQUIVO, serializar(VERSAO_DO_FORMATO, { campanhas: lista }));
    }
  }

  #agendar(arquivo: string, conteudo: string): void {
    this.#gravador.agendar({
      pasta: DADOS,
      arquivo,
      conteudo,
      descricao: "a lista de Campanhas recentes",
    });
  }
}

const COMO_ABRIR = 'Suas Campanhas continuam nas pastas delas: use "Abrir pasta".';

const danificada = falha(
  "arquivo-danificado",
  `A lista de Campanhas recentes estava danificada e recomeçou vazia. ${COMO_ABRIR}`,
);

function ehRecente(valor: unknown): valor is CampanhaRecente {
  return (
    ehObjeto(valor) &&
    typeof valor.pasta === "string" &&
    typeof valor.nome === "string" &&
    typeof valor.abertaEm === "string" &&
    !Number.isNaN(Date.parse(valor.abertaEm))
  );
}
