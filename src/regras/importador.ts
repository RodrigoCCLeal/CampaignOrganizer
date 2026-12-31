import { arquivosOpcionais, citadosNa, type Textos } from "./arquivos-da-campanha";
import type { Biblioteca } from "./biblioteca";
import type { Bibliotecas } from "./bibliotecas";
import { ARQUIVO_DA_CAMPANHA, interpretarCampanha, type Campanha } from "./campanha";
import type { CampanhaAberta, Substituida } from "./campanha-aberta";
import { ordemAlfabetica } from "./colecao";
import {
  conteudoDiferente,
  resolverConteudo,
  type ConteudoDiferente,
  type ConteudoResolvido,
  type EscolhaDoConteudo,
} from "./conteudo-recebido";
import { maiuscula } from "./escrita";
import type { Gravador } from "./gravador";
import { extensaoDe } from "./imagens";
import { trocarTextos } from "./json";
import { lerExportado, type Exportado } from "./leitor-do-exportado";
import { explicarFalha } from "./mensagens";
import { nomeDaCopia } from "./nome-da-copia";
import { ErroDeArmazenamento, pastaDeCampanha, type Pasta, type Portas } from "./portas";
import type { Recentes } from "./recentes";
import { falha, sucesso, type Falha, type Resultado } from "./resultado";

export interface CampanhaExistente {
  readonly nome: string;
  readonly pasta: string;
}

/** O que o Mestre precisa saber e responder antes de importar. */
export interface ExameDoExportado {
  /** O da Campanha que está no arquivo. */
  readonly nome: string;
  /** A mesma Campanha, neste computador: é preciso escolher entre substituir e criar uma cópia. */
  readonly existentes: readonly CampanhaExistente[];
  /** Se houver algum, é preciso escolher o que fazer com eles. */
  readonly conteudoDiferente: readonly ConteudoDiferente[];
  /** Os nomes dos que a Campanha usa e não estão neste computador. Não impedem a importação. */
  readonly pacotesAusentes: readonly string[];
  /** Quantas a Campanha usa e não vieram no arquivo. */
  readonly imagensAusentes: number;
  /** Por que a pasta dada não pode receber a Campanha; `null` se pode ou se nenhuma foi dada. */
  readonly problemaDaPasta: string | null;
}

export type ResultadoDoExame = { readonly ok: true; readonly exame: ExameDoExportado } | Falha;

export interface EscolhasDaImportacao {
  readonly destino: {
    /**
     * "nova" só vale se a Campanha não existir neste computador. "copia" ganha identidade e
     * nome próprios. "substituir" é na pasta de uma das existentes.
     */
    readonly tipo: "nova" | "copia" | "substituir";
    readonly pasta: string;
  };
  readonly conteudoDiferente?: EscolhaDoConteudo;
}

/**
 * Traz uma Campanha de um arquivo exportado. O arquivo é conferido inteiro antes de qualquer
 * mudança, e uma falha no meio desfaz o que já tinha sido posto.
 */
export class Importador {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #bibliotecas: Bibliotecas;
  readonly #campanha: CampanhaAberta;
  readonly #recentes: Recentes;

  constructor(
    portas: Portas,
    gravador: Gravador,
    bibliotecas: Bibliotecas,
    campanha: CampanhaAberta,
    recentes: Recentes,
  ) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#bibliotecas = bibliotecas;
    this.#campanha = campanha;
    this.#recentes = recentes;
  }

  /** A do Sistema da Campanha que está no arquivo, que pode não ser o da aberta. */
  #bibliotecaDe({ conteudo }: Exportado): Biblioteca {
    return this.#bibliotecas.de(conteudo.campanha.sistema.id);
  }

  /** Não muda nada. */
  async examinar(origem: string, pasta: string | null): Promise<ResultadoDoExame> {
    const lido = await lerExportado(this.#portas.armazenamento, origem);
    if (!lido.ok) return lido;
    const { exportado } = lido;
    const { campanha } = exportado.conteudo;
    const existentes = await this.#existentes(campanha.id, pasta);
    const serve =
      pasta === null || existentes.some((existente) => existente.pasta === pasta)
        ? sucesso
        : await this.#campanha.conferirPastaLivre(pasta);
    return {
      ok: true,
      exame: {
        nome: campanha.nome,
        existentes,
        conteudoDiferente: conteudoDiferente(this.#bibliotecaDe(exportado), exportado.exportacao.conteudoProprio),
        pacotesAusentes: this.#pacotesAusentes(exportado),
        imagensAusentes: exportado.imagensAusentes,
        problemaDaPasta: serve.ok ? null : serve.erro.mensagem,
      },
    };
  }

  /** A Campanha fica aberta. */
  async importar(
    origem: string,
    { destino, conteudoDiferente: escolha }: EscolhasDaImportacao,
  ): Promise<Resultado> {
    // Lê tudo de novo: o arquivo ou o que há neste computador pode ter mudado depois do exame.
    const lido = await lerExportado(this.#portas.armazenamento, origem);
    if (!lido.ok) return lido;
    const { exportado } = lido;
    const { conteudoProprio } = exportado.exportacao;
    const biblioteca = this.#bibliotecaDe(exportado);
    const existentes = await this.#existentes(exportado.conteudo.campanha.id, destino.pasta);
    const serve = await this.#conferirDestino(destino, existentes);
    if (!serve.ok) return serve;
    if (!escolha && conteudoDiferente(biblioteca, conteudoProprio).length > 0) {
      return faltaEscolherConteudo;
    }
    const salva = await this.#campanha.salvar();
    if (!salva.ok) return falha(salva.erro.codigo, `${NAO_IMPORTADA} ${salva.erro.mensagem}`);

    const conteudo = resolverConteudo(biblioteca, conteudoProprio, escolha ?? "manter");
    const desfazer: (() => Promise<unknown>)[] = [];
    const posta = await this.#porNoLugar(origem, exportado, destino, existentes, conteudo, desfazer);
    if (!posta.ok) {
      // Do último para o primeiro. O que não der para desfazer não impede o resto.
      if (!posta.pelaMetade) {
        for (const passo of desfazer.reverse()) await passo().catch(() => undefined);
      }
      return posta;
    }
    this.#campanha.informar(this.#resumir(exportado, destino.tipo, posta.guardadosEm));
    return sucesso;
  }

  /** Acrescenta a `desfazer` cada passo que deu certo ou que pode ter ficado pelo meio. */
  async #porNoLugar(
    origem: string,
    exportado: Exportado,
    { tipo, pasta: caminho }: EscolhasDaImportacao["destino"],
    existentes: readonly CampanhaExistente[],
    conteudo: ConteudoResolvido,
    desfazer: (() => Promise<unknown>)[],
  ): Promise<Substituida> {
    const { textos, imagens } = exportado;
    const { armazenamento, ids } = this.#portas;
    const pasta = pastaDeCampanha(caminho);
    try {
      const novosNomes = new Map<string, string>();
      if (imagens.length > 0) {
        const pedidas = imagens.map((imagem) => ({
          imagem,
          reserva: `imagens/${ids.novo()}.${extensaoDe(imagem)}`,
        }));
        const extraidas = await armazenamento.extrairImagens(origem, pasta, pedidas);
        desfazer.push(async () => {
          for (const { arquivo, nova } of extraidas) {
            if (nova) await armazenamento.apagarImagem(pasta, arquivo);
          }
        });
        extraidas.forEach(({ arquivo }, indice) => {
          const pedida = imagens[indice]!;
          if (arquivo !== pedida) novosNomes.set(pedida.toLowerCase(), arquivo);
        });
      }

      if (conteudo.itens.length > 0) {
        const desfazerConteudo = this.#bibliotecaDe(exportado).receberProprios(conteudo.itens);
        if (typeof desfazerConteudo !== "function") {
          const { codigo, mensagem } = desfazerConteudo.erro;
          return falha(codigo, `${NAO_IMPORTADA} ${mensagem}`);
        }
        const dados: Pasta = { tipo: "dados" };
        desfazer.push(async () => {
          desfazerConteudo();
          await this.#gravador.concluir(dados);
        });
        const gravado = await this.#gravador.concluir(dados);
        if (!gravado.ok) return falha(gravado.erro.codigo, `${NAO_IMPORTADA} ${gravado.erro.mensagem}`);
      }

      const trocar = (texto: string) =>
        novosNomes.get(texto.toLowerCase()) ?? conteudo.trocarId(texto);
      const finais = reescrever(textos, trocar, tipo === "copia" ? this.#comoCopia(existentes) : null);
      if (tipo === "substituir") {
        // Extrair pode demorar, e o que o Mestre mudou enquanto isso também vai para as cópias.
        const salva = await this.#campanha.salvar();
        if (!salva.ok) return falha(salva.erro.codigo, `${NAO_IMPORTADA} ${salva.erro.mensagem}`);
        return await this.#campanha.substituir(caminho, finais);
      }
      // O arquivo principal por último: sem ele, a pasta ainda não é uma Campanha.
      for (const arquivo of [...arquivosOpcionais, ARQUIVO_DA_CAMPANHA]) {
        const texto = finais[arquivo];
        if (texto === undefined) continue;
        await armazenamento.gravarTexto(pasta, arquivo, texto);
        if (arquivo !== ARQUIVO_DA_CAMPANHA) {
          desfazer.push(() => armazenamento.apagarArquivo(pasta, arquivo));
        }
      }
    } catch (erro) {
      if (erro instanceof ErroDeArmazenamento && erro.codigo === "imagem-invalida") {
        return imagemInvalida;
      }
      return falha("falha-de-gravacao", `${NAO_IMPORTADA} ${maiuscula(explicarFalha(erro, pasta))}`);
    }
    const aberta = await this.#campanha.abrir(caminho);
    if (aberta.ok) return { ok: true, guardadosEm: null };
    // Já está inteira na pasta: não há o que desfazer.
    const { codigo, mensagem } = aberta.erro;
    const mensagemInteira = `A Campanha foi importada para "${caminho}", mas não abriu. ${mensagem} Depois, use "Abrir pasta".`;
    return { ...falha(codigo, mensagemInteira), pelaMetade: true };
  }

  /** Nas pastas que o app conhece e na de destino. A aberta vale como está na memória. */
  async #existentes(id: string, destino: string | null): Promise<readonly CampanhaExistente[]> {
    const aberta = this.#campanha.atual;
    const pastas = new Set([
      ...(aberta ? [aberta.pasta] : []),
      ...this.#recentes.lista.map(({ pasta }) => pasta),
      ...(destino ? [destino] : []),
    ]);
    const existentes: CampanhaExistente[] = [];
    for (const pasta of pastas) {
      const campanha = pasta === aberta?.pasta ? aberta : await this.#identificar(pasta);
      if (campanha?.id === id) existentes.push({ nome: campanha.nome, pasta });
    }
    return existentes;
  }

  /** `null` se não há uma Campanha na pasta ou se não dá para saber qual é. */
  async #identificar(caminho: string): Promise<Campanha | null> {
    try {
      const texto = await this.#portas.armazenamento.lerTexto(
        pastaDeCampanha(caminho),
        ARQUIVO_DA_CAMPANHA,
      );
      const lida = texto === null ? null : interpretarCampanha(texto, caminho);
      return lida?.situacao === "valido" ? lida.conteudo : null;
    } catch {
      return null;
    }
  }

  async #conferirDestino(
    { tipo, pasta }: EscolhasDaImportacao["destino"],
    existentes: readonly CampanhaExistente[],
  ): Promise<Resultado> {
    if (tipo === "substituir") {
      return existentes.some((existente) => existente.pasta === pasta) ? sucesso : naoEstaNaPasta;
    }
    const [existente] = existentes;
    if (tipo === "nova" && existente) {
      return falha(
        "campanha-ja-existe",
        `Esta Campanha já existe neste computador, em "${existente.pasta}". Escolha entre substituí-la e criar uma cópia.`,
      );
    }
    if (!pasta) return falha("dados-invalidos", "Escolha a pasta da Campanha importada.");
    return this.#campanha.conferirPastaLivre(pasta);
  }

  #comoCopia(existentes: readonly CampanhaExistente[]): IdentidadeDaCopia {
    const nomes = [...existentes, ...this.#recentes.lista].map(({ nome }) => nome);
    return { id: this.#portas.ids.novo(), nomear: (nome) => nomeDaCopia(nome, nomes) };
  }

  /** Também os que só os itens citam: o arquivo pode ter sido feito por outro programa. */
  #pacotesAusentes(exportado: Exportado): readonly string[] {
    const { exportacao, conteudo } = exportado;
    const biblioteca = this.#bibliotecaDe(exportado);
    const citados = citadosNa(conteudo).flatMap(({ pacote }) => pacote ?? []);
    const ausentes = [...exportacao.pacotes, ...citados].filter(
      ({ id }) => !biblioteca.temPacote(id),
    );
    return [...new Map(ausentes.map(({ id, nome }) => [id, nome])).values()].sort(
      ordemAlfabetica.compare,
    );
  }

  #resumir(
    exportado: Exportado,
    tipo: EscolhasDaImportacao["destino"]["tipo"],
    guardadosEm: string | null,
  ): string {
    const pacotes = this.#pacotesAusentes(exportado);
    const { imagensAusentes } = exportado;
    return [
      tipo !== "substituir"
        ? "A Campanha foi importada."
        : guardadosEm === null
          ? "A Campanha foi substituída pela do arquivo. A de antes está entre as cópias de segurança: para voltar a ela, restaure-a."
          : `A Campanha foi substituída pela do arquivo. Os arquivos de antes, que não abriam, foram guardados na pasta da Campanha, em "${guardadosEm}".`,
      pacotes.length > 0 &&
        `Faltam neste computador os Pacotes de que ela precisa: ${pacotes.join(", ")}. Importe-os na Biblioteca para usar o que vem deles.`,
      imagensAusentes > 0 &&
        (imagensAusentes === 1
          ? "1 imagem usada nela não veio no arquivo."
          : `${imagensAusentes} imagens usadas nela não vieram no arquivo.`),
    ]
      .filter(Boolean)
      .join(" ");
  }
}

interface IdentidadeDaCopia {
  readonly id: string;
  readonly nomear: (nome: string) => string;
}

/** Um texto em que nada muda fica exatamente como veio. Os outros já foram conferidos. */
function reescrever(
  textos: Textos,
  trocar: (texto: string) => string,
  copia: IdentidadeDaCopia | null,
): Textos {
  return Object.fromEntries(
    Object.entries(textos).map(([arquivo, texto]) => {
      const antes = JSON.parse(texto) as Record<string, unknown>;
      let depois = trocarTextos(antes, trocar) as Record<string, unknown>;
      if (copia && arquivo === ARQUIVO_DA_CAMPANHA) {
        depois = { ...depois, id: copia.id, nome: copia.nomear(String(antes.nome)) };
      }
      const mudou = JSON.stringify(antes) !== JSON.stringify(depois);
      return [arquivo, mudou ? `${JSON.stringify(depois, null, 2)}\n` : texto];
    }),
  );
}

const NAO_IMPORTADA = "A Campanha não foi importada.";

const imagemInvalida = falha(
  "arquivo-danificado",
  `${NAO_IMPORTADA} Há no arquivo uma imagem danificada ou que não é PNG, JPEG, WebP nem GIF.`,
);
const naoEstaNaPasta = falha(
  "campanha-nao-encontrada",
  "A Campanha a substituir não está mais nesta pasta. Escolha de novo o que fazer.",
);
const faltaEscolherConteudo = falha(
  "dados-invalidos",
  "Há Conteúdo próprio diferente do que está neste computador. Escolha o que fazer com ele.",
);
