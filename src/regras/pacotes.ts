import { numero } from "./escrita";
import { explicarFalha } from "./mensagens";
import { lerPacote, sistemaDeclarado, type Pacote, type PacoteLido } from "./pacote";
import { ehTextoInvalido, type Pasta, type Portas } from "./portas";
import {
  falha,
  juntar,
  sucesso,
  type Erro,
  type Falha,
  type Resultado,
  type ResultadoComMensagem,
} from "./resultado";
import { acharDefinicao } from "./sistemas";
import { simplificar } from "./texto";

const DADOS: Pasta = { tipo: "dados" };

/**
 * Os Pacotes carregados. Os importados ficam na pasta de dados, um arquivo para cada, com o
 * texto que o Mestre importou.
 */
export class Pacotes {
  readonly #portas: Portas;
  #doAplicativo: readonly Pacote[] = [];
  /** Pelo identificador. */
  readonly #importados = new Map<string, Pacote>();
  /** O Sistema dos que estão na pasta de dados e não puderam ser carregados, pelo nome do arquivo. */
  readonly #recusados = new Map<string, string>();

  constructor(portas: Portas) {
    this.#portas = portas;
  }

  /**
   * Do que mais vale para o que menos vale, quando trazem o mesmo item: os livros, do
   * publicado por último para o mais antigo, e depois o que vem no aplicativo. Só os de um Sistema:
   * nunca há disputa entre os de Sistemas diferentes.
   */
  doSistema(sistema: string): readonly Pacote[] {
    return [...[...this.#importados.values()].sort(porPublicacao), ...this.#doAplicativo].filter(
      (pacote) => pacote.sistema === sistema,
    );
  }

  async carregar(): Promise<Resultado> {
    const lidos = this.#portas.pacotesDoAplicativo.map(lerPacote);
    this.#doAplicativo = lidos.flatMap((lido) => (lido.ok ? [lido.pacote] : []));
    return juntar(...lidos, await this.#carregarImportados());
  }

  /** Um Pacote que não serve não impede os outros, e o arquivo dele fica como está. */
  async #carregarImportados(): Promise<Resultado> {
    let arquivos: readonly string[];
    try {
      arquivos = (await this.#portas.armazenamento.listarDados()).filter(ehDePacote);
    } catch (erro) {
      return falha(
        "falha-de-leitura",
        `Não foi possível ler os Pacotes importados: ${explicarFalha(erro, DADOS)} Os itens deles não aparecem na Biblioteca.`,
      );
    }
    const lidos: (Falha | { readonly ok: true })[] = [];
    for (const arquivo of arquivos) {
      const lido = await this.#lerImportado(arquivo);
      if (lido.ok) this.#importados.set(lido.pacote.id, lido.pacote);
      lidos.push(lido);
    }
    return juntar(...lidos);
  }

  async #lerImportado(arquivo: string): Promise<PacoteLido> {
    let texto: string | null = null;
    const recusar = ({ codigo, mensagem }: Erro) => {
      const sistema = sistemaDeclarado(texto ?? "");
      if (sistema !== null) this.#recusados.set(arquivo, sistema);
      // O de um Sistema desconhecido seria recusado de novo.
      const oQueFazer =
        sistema !== null && !acharDefinicao(sistema) ? "" : " Para substituí-lo, importe o Pacote de novo.";
      return falha(
        codigo,
        `${mensagem} O arquivo é "${arquivo}", na pasta de dados do aplicativo, e os itens dele não aparecem na Biblioteca.${oQueFazer}`,
      );
    };
    try {
      texto = await this.#portas.armazenamento.lerTexto(DADOS, arquivo);
    } catch (erro) {
      return recusar({ codigo: "falha-de-leitura", mensagem: `Um Pacote não foi carregado: ${explicarFalha(erro, DADOS)}` });
    }
    const lido = lerPacote(texto ?? "");
    if (!lido.ok) return recusar(lido.erro);
    // O nome do arquivo é o que garante um só Pacote por identificação.
    if (arquivoDe(lido.pacote.id) !== arquivo) {
      return recusar({
        codigo: "pacote-invalido",
        mensagem: `O Pacote "${lido.pacote.nome}" não foi carregado: o nome do arquivo não corresponde à identificação dele.`,
      });
    }
    const conferido = this.#conferirOrigem(lido.pacote);
    return conferido.ok ? conferido : recusar(conferido.erro);
  }

  /** O que vem no aplicativo não pode ser substituído nem imitado: ele vale menos que os livros. */
  #conferirOrigem(pacote: Pacote): PacoteLido {
    const imitado = this.#doAplicativo.find(
      (outro) =>
        outro.id === pacote.id ||
        (outro.sistema === pacote.sistema &&
          [pacote.nome, pacote.livro].some((texto) =>
            soLetrasENumeros(texto).startsWith(soLetrasENumeros(outro.livro)),
          )),
    );
    if (!imitado) return { ok: true, pacote };
    return falha(
      "pacote-invalido",
      `O Pacote "${pacote.nome}" não foi carregado: a identificação, o nome ou o livro dele é o de "${imitado.nome}", que já vem no aplicativo.`,
    );
  }

  /** A identificação nomeia o arquivo: o Pacote de um Sistema apagaria o de outro. */
  #conferirLugar({ id, nome, sistema }: Pacote): Resultado {
    const daqui = this.#importados.get(id);
    if ((daqui?.sistema ?? this.#recusados.get(arquivoDe(id)) ?? sistema) === sistema) return sucesso;
    const qual = daqui ? identificar(daqui) : `o do arquivo "${arquivoDe(id)}", na pasta de dados do aplicativo`;
    return falha(
      "pacote-invalido",
      `O Pacote "${nome}" não foi importado: a identificação dele, "${id}", já é a de um Pacote de outro Sistema, ${qual}, que seria perdido.`,
    );
  }

  /** Em caso de falha, nada muda, nem em disco. */
  async importar(origem: string): Promise<ResultadoComMensagem> {
    const { armazenamento } = this.#portas;
    let texto = "";
    try {
      // Alguns editores põem no começo esta marca, que não faz parte do JSON.
      texto = (await armazenamento.lerPacote(origem)).replace(/^\uFEFF/, "");
    } catch (erro) {
      // O que não é texto não é um Pacote, e a mensagem é a de `lerPacote`.
      if (!ehTextoInvalido(erro)) {
        return falha(
          "falha-de-leitura",
          `O Pacote não foi importado: ${explicarFalha(erro, DADOS)}`,
        );
      }
    }
    const lido = lerPacote(texto);
    if (!lido.ok) return lido;
    const conferido = this.#conferirOrigem(lido.pacote);
    if (!conferido.ok) return conferido;
    const cabe = this.#conferirLugar(lido.pacote);
    if (!cabe.ok) return cabe;
    // Direto, sem o `Gravador`: só vale o que já está em disco, e a falha é a desta ação.
    try {
      await armazenamento.gravarTexto(DADOS, arquivoDe(lido.pacote.id), texto);
    } catch (erro) {
      return falha(
        "falha-de-gravacao",
        `O Pacote "${lido.pacote.nome}" não foi importado, porque não pôde ser guardado: ${explicarFalha(erro, DADOS)}`,
      );
    }
    const anterior = this.#importados.get(lido.pacote.id);
    this.#importados.set(lido.pacote.id, lido.pacote);
    const quantos = lido.pacote.itens.length;
    return {
      ok: true,
      mensagem: `O Pacote ${identificar(lido.pacote)} foi importado, com ${numero.format(quantos)} ${quantos === 1 ? "item" : "itens"}${anterior ? `, no lugar de ${identificar(anterior)}` : ""}.`,
    };
  }
}

/** Com a mesma data, decide a identificação, para a ordem de importação nunca importar. */
function porPublicacao(a: Pacote, b: Pacote): number {
  if (a.publicadoEm !== b.publicadoEm) return a.publicadoEm > b.publicadoEm ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}

/** Para "SRD-5.1 completo" também ser reconhecido como "SRD 5.1". */
function soLetrasENumeros(texto: string): string {
  return simplificar(texto).replace(/[^\p{L}\p{N}]/gu, "");
}

function identificar({ nome, versao }: Pacote): string {
  return `"${nome}" (versão ${versao})`;
}

const PREFIXO = "pacote-";

function ehDePacote(arquivo: string): boolean {
  return arquivo.startsWith(PREFIXO) && arquivo.endsWith(".json");
}

function arquivoDe(id: string): string {
  return `${PREFIXO}${id}.json`;
}
