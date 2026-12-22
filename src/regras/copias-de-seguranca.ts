import {
  arquivosDaCampanha,
  interpretarArquivos,
  lerArquivos,
  mesmosTextos,
  type ArquivosLidos,
  type ConteudoDaCampanha,
  type Textos,
} from "./arquivos-da-campanha";
import { ehObjeto, interpretar, serializar } from "./formato";
import { explicarFalha } from "./mensagens";
import { ehTextoInvalido, pastaDeCampanha, type Pasta, type Portas } from "./portas";
import { falha, sucesso, type Falha, type Resultado } from "./resultado";

export const LIMITE_DE_COPIAS = 3;
const VERSAO_DO_FORMATO = 1;

/** O registro de uma restauração que já não tem volta: existe até ela terminar. */
const RESTAURACAO = "restauracao.json";
const NOME_DE_COPIA = /^([1-9]\d{0,8})\.json$/;
const NOME_DOS_ANTERIORES = /^anterior-([1-9]\d{0,8})$/;

/** Uma cópia de segurança, para o Mestre escolher qual restaurar. */
export type CopiaDeSeguranca =
  | {
      readonly id: string;
      readonly problema: null;
      /** Em ISO 8601. */
      readonly feitaEm: string;
      /** O nome que a Campanha tinha. */
      readonly nome: string;
      /** Quantos havia, sem contar os da Lixeira. */
      readonly notas: number;
      readonly personagens: number;
      readonly mapas: number;
      readonly encontros: number;
    }
  /** Não pode ser restaurada; `problema` diz por quê. */
  | { readonly id: string; readonly problema: string };

export type ResultadoDeListarCopias =
  | { readonly ok: true; readonly copias: readonly CopiaDeSeguranca[] }
  | Falha;

/** Todos os arquivos da Campanha em um momento, como estavam em disco. */
interface Estado {
  readonly feitaEm: string;
  readonly arquivos: Textos;
}

interface Restauracao {
  readonly alvo: Estado;
  /** O estado de antes, a guardar como cópia; `null` se ele não abria. */
  readonly anterior: Estado | null;
}

export interface EstadoLido {
  readonly ok: true;
  readonly estado: Estado;
  readonly conteudo: ConteudoDaCampanha;
}

/** O que está sendo feito com a Campanha, para as mensagens. */
export interface Operacao {
  readonly naoFeita: string;
  readonly inacabada: string;
}

export const restauracaoDeCopia: Operacao = {
  naoFeita: "A cópia de segurança não foi restaurada",
  inacabada: "A restauração da cópia de segurança",
};

export const substituicao: Operacao = {
  naoFeita: "A Campanha não foi substituída",
  inacabada: "A substituição da Campanha",
};

/** O registro não diz qual das duas parou no meio. */
const operacaoInterrompida: Operacao = {
  naoFeita: "A restauração de uma cópia, ou a substituição da Campanha, foi desfeita",
  inacabada: "A restauração de uma cópia, ou a substituição da Campanha,",
};

export type Restaurada =
  /** `guardadosEm` é a subpasta dos arquivos que não abriam; `null` se não foi preciso. */
  | { readonly situacao: "restaurada"; readonly guardadosEm: string | null }
  /** Nada mudou na Campanha. */
  | { readonly situacao: "intacta"; readonly falha: Falha }
  /** Há arquivos de dois estados: a Campanha não pode ser usada até `retomar` dar certo. */
  | { readonly situacao: "pela-metade"; readonly falha: Falha };

export type Retomada =
  | { readonly situacao: "nada-pendente" }
  | { readonly situacao: "concluida" }
  /** Não coube no disco, mas não tinha mexido em nada: a Campanha está como antes dela. */
  | { readonly situacao: "desfeita"; readonly falha: Falha }
  /** O registro não diz mais o que fazer: só restaurar uma cópia resolve. */
  | { readonly situacao: "registro-danificado"; readonly falha: Falha }
  | { readonly situacao: "falhou"; readonly falha: Falha };

/**
 * As cópias de segurança, na subpasta `copias` de cada Campanha. Cada uma é um só
 * arquivo, com o texto de todos os JSON da Campanha: como a gravação de um arquivo
 * é inteira ou nenhuma, não existe cópia pela metade. O nome é um número que só
 * cresce, porque o relógio do computador pode voltar.
 */
export class Copias {
  readonly #portas: Portas;

  constructor(portas: Portas) {
    this.#portas = portas;
  }

  /** Se há algo que `copias` guarda de uma Campanha, inteiro ou não. */
  async existem(pasta: Pasta): Promise<boolean> {
    return (await this.#portas.armazenamento.listarCopias(pasta)).length > 0;
  }

  /**
   * Da última a sair para a primeira. A restaurada por último vem antes das outras,
   * mesmo que tenha data anterior.
   */
  async listar(caminho: string): Promise<ResultadoDeListarCopias> {
    const pasta = pastaDeCampanha(caminho);
    try {
      const copias: CopiaDeSeguranca[] = [];
      for (const numero of await this.#numeros(pasta)) {
        const lida = await this.#ler(caminho, numero);
        copias.push(lida.ok ? resumir(numero, lida) : { id: `${numero}`, problema: lida.erro.mensagem });
      }
      // As danificadas saem primeiro.
      copias.sort((a, b) => Number(a.problema !== null) - Number(b.problema !== null));
      return { ok: true, copias };
    } catch (erro) {
      return falha(
        "falha-de-leitura",
        `Não foi possível ver as cópias de segurança: ${explicarFalha(erro, pasta)}`,
      );
    }
  }

  /**
   * Guarda o estado em que a Campanha foi encontrada ao abrir, se ele for diferente
   * do da última cópia. As que passarem do limite saem com `eliminarExcedentes`.
   */
  async guardarSeMudou(caminho: string, textos: Textos): Promise<Resultado> {
    const pasta = pastaDeCampanha(caminho);
    try {
      const numeros = await this.#numeros(pasta);
      const [ultima] = await this.#maisRecentes(pasta, numeros, 1);
      if (!ultima || !mesmosTextos(ultima.arquivos, textos)) {
        await this.#gravar(pasta, proximo(numeros), this.#estadoAgora(textos));
      }
    } catch (erro) {
      return falha(
        "falha-de-gravacao",
        `A Campanha foi aberta, mas a cópia de segurança desta vez não foi feita: ${explicarFalha(erro, pasta)} As cópias anteriores foram mantidas. Para tentar de novo, feche e abra a Campanha.`,
      );
    }
    return sucesso;
  }

  /** Confere a cópia inteira, sem mudar nada. */
  async escolher(caminho: string, id: string): Promise<EstadoLido | Falha> {
    if (!NOME_DE_COPIA.test(`${id}.json`)) return copiaInexistente;
    return this.#ler(caminho, Number(id));
  }

  /**
   * Põe a Campanha no estado `alvo` e guarda o de antes. Nada muda na Campanha até o
   * registro ser gravado, de uma vez, com os dois estados; dali em diante, uma queda
   * ou falha é resolvida por `retomar`. Nenhuma outra gravação pode acontecer na
   * pasta enquanto isso.
   */
  async restaurar(caminho: string, alvo: Estado, operacao: Operacao): Promise<Restaurada> {
    const pasta = pastaDeCampanha(caminho);
    const pendente = await this.retomar(caminho);
    if (pendente.situacao === "falhou" || pendente.situacao === "desfeita") {
      return { situacao: "intacta", falha: pendente.falha };
    }

    let guardadosEm: string | null = null;
    let restauracao: Restauracao;
    let lidos: ArquivosLidos;
    try {
      lidos = await lerArquivos(this.#portas.armazenamento, pasta);
    } catch (erro) {
      const { codigo, mensagem } = nadaMudou(erro, pasta, operacao).erro;
      return {
        situacao: "intacta",
        falha: falha(
          codigo,
          `${mensagem} O estado atual precisa ser guardado antes. Se um arquivo da Campanha não puder mais ser lido, mova-o para fora da pasta e tente de novo.`,
        ),
      };
    }
    try {
      const abre =
        pendente.situacao !== "registro-danificado" &&
        interpretarArquivos(lidos, caminho).situacao === "valido";
      const existentes = [...Object.keys(lidos.textos), ...lidos.ilegiveis];
      if (!abre && existentes.length > 0) guardadosEm = await this.#guardarAParte(pasta, existentes);
      restauracao = { alvo, anterior: abre ? this.#estadoAgora(lidos.textos) : null };
      await this.#portas.armazenamento.gravarCopia(
        pasta,
        RESTAURACAO,
        serializar(VERSAO_DO_FORMATO, restauracao),
      );
    } catch (erro) {
      return { situacao: "intacta", falha: nadaMudou(erro, pasta, operacao) };
    }
    const fim = await this.#concluir(caminho, restauracao, operacao);
    return fim ?? { situacao: "restaurada", guardadosEm };
  }

  /** Termina uma restauração interrompida. Chame antes de ler os arquivos da Campanha. */
  async retomar(caminho: string): Promise<Retomada> {
    const pasta = pastaDeCampanha(caminho);
    let texto: string | null;
    try {
      texto = await this.#portas.armazenamento.lerCopia(pasta, RESTAURACAO);
    } catch (erro) {
      if (ehTextoInvalido(erro)) return registroDanificado;
      return {
        situacao: "falhou",
        falha: falha(
          "falha-de-leitura",
          `Não foi possível conferir se há uma restauração interrompida: ${explicarFalha(erro, pasta)}`,
        ),
      };
    }
    if (texto === null) return { situacao: "nada-pendente" };

    const lido = interpretar(texto, VERSAO_DO_FORMATO);
    if (lido.situacao === "versao-mais-nova") return restauracaoMaisNova;
    if (lido.situacao === "danificado") return registroDanificado;
    const alvo = estadoDe(lido.conteudo.alvo);
    const anterior = lido.conteudo.anterior === null ? null : estadoDe(lido.conteudo.anterior);
    if (!alvo || anterior === undefined) return registroDanificado;
    for (const estado of anterior ? [alvo, anterior] : [alvo]) {
      const conferido = conferir(estado, caminho);
      if (conferido.situacao === "versao-mais-nova") return restauracaoMaisNova;
      if (conferido.situacao !== "valido") return registroDanificado;
    }

    const fim = await this.#concluir(caminho, { alvo, anterior }, operacaoInterrompida);
    if (!fim) return { situacao: "concluida" };
    return { situacao: fim.situacao === "intacta" ? "desfeita" : "falhou", falha: fim.falha };
  }

  /**
   * Os passos depois do registro. Repetir todos, a partir de qualquer ponto em que
   * tenham parado, dá no mesmo. Devolve `null` se chegou ao fim.
   */
  async #concluir(
    caminho: string,
    { alvo, anterior }: Restauracao,
    operacao: Operacao,
  ): Promise<Exclude<Restaurada, { situacao: "restaurada" }> | null> {
    const { armazenamento } = this.#portas;
    const pasta = pastaDeCampanha(caminho);
    // As cópias primeiro: se não couberem, a Campanha ainda está intacta.
    let guardada: number | null = null;
    try {
      if (anterior) guardada = await this.#guardarAnterior(pasta, anterior);
      await this.#promover(pasta, alvo);
    } catch (erro) {
      return this.#desistir(caminho, anterior, guardada, erro, operacao);
    }

    try {
      for (const arquivo of arquivosDaCampanha) {
        const texto = alvo.arquivos[arquivo];
        if (texto === undefined) await armazenamento.apagarArquivo(pasta, arquivo);
        else await armazenamento.gravarTexto(pasta, arquivo, texto);
      }
      // Se ficasse, a próxima abertura repetiria a restauração por cima do trabalho novo.
      await armazenamento.apagarCopia(pasta, RESTAURACAO);
    } catch (erro) {
      return pelaMetade(erro, pasta, operacao);
    }
    await this.eliminarExcedentes(caminho, alvo);
    return null;
  }

  /**
   * Entre as duas mais recentes, o estado continua guardado depois de `#promover`.
   * Devolve o número da cópia, ou `null` se não foi preciso fazer uma.
   */
  async #guardarAnterior(pasta: Pasta, anterior: Estado): Promise<number | null> {
    const numeros = await this.#numeros(pasta);
    const recentes = await this.#maisRecentes(pasta, numeros, 2);
    if (recentes.some(({ arquivos }) => mesmosTextos(arquivos, anterior.arquivos))) return null;
    const numero = proximo(numeros);
    await this.#gravar(pasta, numero, anterior);
    return numero;
  }

  /**
   * A cópia restaurada passa a ser a última: vai ficar igual ao que está em disco e
   * não pode ser a primeira a sair.
   */
  async #promover(pasta: Pasta, alvo: Estado): Promise<void> {
    const numeros = await this.#numeros(pasta);
    const [ultima] = await this.#maisRecentes(pasta, numeros, 1);
    if (ultima && mesmosTextos(ultima.arquivos, alvo.arquivos)) return;
    await this.#gravar(pasta, proximo(numeros), alvo);
  }

  /**
   * As cópias não couberam. Se a Campanha ainda está no estado de antes, a restauração
   * é desfeita sem deixar nada pendente, nem a cópia `guardada`, que na próxima
   * abertura tiraria o lugar de outra.
   */
  async #desistir(
    caminho: string,
    anterior: Estado | null,
    guardada: number | null,
    motivo: unknown,
    operacao: Operacao,
  ): Promise<Exclude<Restaurada, { situacao: "restaurada" }>> {
    const { armazenamento } = this.#portas;
    const pasta = pastaDeCampanha(caminho);
    try {
      const { textos, ilegiveis } = await lerArquivos(armazenamento, pasta);
      if (anterior && ilegiveis.length === 0 && mesmosTextos(textos, anterior.arquivos)) {
        await armazenamento.apagarCopia(pasta, RESTAURACAO);
        if (guardada !== null) {
          await armazenamento.apagarCopia(pasta, arquivoDa(guardada)).catch(() => undefined);
        }
        return { situacao: "intacta", falha: nadaMudou(motivo, pasta, operacao) };
      }
    } catch {
      // Continua pendente, e a próxima abertura resolve.
    }
    return pelaMetade(motivo, pasta, operacao);
  }

  /**
   * Um estado que não abre não ocupa a vaga de uma cópia boa, mas também não se perde:
   * os arquivos vão, byte a byte, para uma subpasta que o app nunca apaga.
   */
  async #guardarAParte(pasta: Pasta, arquivos: readonly string[]): Promise<string> {
    const { armazenamento } = this.#portas;
    const usados = numerosDe(await armazenamento.listarCopias(pasta), NOME_DOS_ANTERIORES);
    const nome = `anterior-${proximo(usados)}`;
    await armazenamento.guardarArquivos(pasta, arquivos, nome);
    return `copias/${nome}`;
  }

  /**
   * Primeiro as repetições de `alvo`, depois as danificadas e então as mais antigas.
   * O que não puder sair agora sai na próxima vez. Confere todas, o que demora em uma
   * Campanha grande: ao abrir, deixe para depois que ela aparecer.
   */
  async eliminarExcedentes(caminho: string, alvo: Estado | null = null): Promise<void> {
    const pasta = pastaDeCampanha(caminho);
    try {
      const numeros = await this.#numeros(pasta);
      if (!alvo && numeros.length <= LIMITE_DE_COPIAS) return;

      const repetidas: number[] = [];
      const danificadas: number[] = [];
      const outras: number[] = [];
      for (const numero of [...numeros].reverse()) {
        const lida = await this.#ler(caminho, numero);
        const repetida =
          alvo && numero !== numeros[0] && lida.ok && mesmosTextos(lida.estado.arquivos, alvo.arquivos);
        if (repetida) repetidas.push(numero);
        else if (!lida.ok && lida.erro.codigo === "arquivo-danificado") danificadas.push(numero);
        else outras.push(numero);
      }
      const excesso = Math.max(0, danificadas.length + outras.length - LIMITE_DE_COPIAS);
      for (const numero of [...repetidas, ...[...danificadas, ...outras].slice(0, excesso)]) {
        await this.#portas.armazenamento.apagarCopia(pasta, arquivoDa(numero));
      }
    } catch {
      // Uma cópia a mais não prejudica o Mestre.
    }
  }

  /** Do maior para o menor: da última cópia feita para a primeira. */
  async #numeros(pasta: Pasta): Promise<readonly number[]> {
    return numerosDe(await this.#portas.armazenamento.listarCopias(pasta), NOME_DE_COPIA);
  }

  /** Até `quantas`, sem as danificadas. Falha se alguma não puder ser lida. */
  async #maisRecentes(
    pasta: Pasta,
    numeros: readonly number[],
    quantas: number,
  ): Promise<readonly Estado[]> {
    const boas: Estado[] = [];
    for (const numero of numeros) {
      if (boas.length === quantas) break;
      const texto = await this.#lerTexto(pasta, numero);
      const lida = texto === null ? null : interpretarEstado(texto);
      if (lida?.situacao === "valido") boas.push(lida.estado);
    }
    return boas;
  }

  /** `null` se a cópia não existir ou não contiver texto. */
  async #lerTexto(pasta: Pasta, numero: number): Promise<string | null> {
    try {
      return await this.#portas.armazenamento.lerCopia(pasta, arquivoDa(numero));
    } catch (erro) {
      if (ehTextoInvalido(erro)) return null;
      throw erro;
    }
  }

  async #ler(caminho: string, numero: number): Promise<EstadoLido | Falha> {
    const pasta = pastaDeCampanha(caminho);
    let texto: string | null;
    try {
      texto = await this.#portas.armazenamento.lerCopia(pasta, arquivoDa(numero));
    } catch (erro) {
      if (ehTextoInvalido(erro)) return copiaDanificada;
      return falha(
        "falha-de-leitura",
        `Não foi possível ler esta cópia de segurança: ${explicarFalha(erro, pasta)}`,
      );
    }
    if (texto === null) return copiaInexistente;
    const lida = interpretarEstado(texto);
    const conferido = lida.situacao === "valido" ? conferir(lida.estado, caminho) : lida;
    if (conferido.situacao === "versao-mais-nova") return copiaMaisNova;
    if (lida.situacao !== "valido" || conferido.situacao !== "valido") return copiaDanificada;
    return { ok: true, estado: lida.estado, conteudo: conferido.conteudo };
  }

  #gravar(pasta: Pasta, numero: number, estado: Estado): Promise<void> {
    return this.#portas.armazenamento.gravarCopia(
      pasta,
      arquivoDa(numero),
      serializar(VERSAO_DO_FORMATO, estado),
    );
  }

  #estadoAgora(arquivos: Textos): Estado {
    return { feitaEm: this.#portas.relogio.agora().toISOString(), arquivos };
  }
}

function arquivoDa(numero: number): string {
  return `${numero}.json`;
}

/** Do maior para o menor. */
function numerosDe(nomes: readonly string[], forma: RegExp): readonly number[] {
  return nomes
    .flatMap((nome) => forma.exec(nome)?.[1] ?? [])
    .map(Number)
    .sort((a, b) => b - a);
}

function proximo([maior = 0]: readonly number[]): number {
  return maior + 1;
}

function interpretarEstado(
  texto: string,
):
  | { readonly situacao: "valido"; readonly estado: Estado }
  | { readonly situacao: "danificado" | "versao-mais-nova" } {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;
  const estado = estadoDe(lido.conteudo);
  return estado ? { situacao: "valido", estado } : { situacao: "danificado" };
}

function estadoDe(valor: unknown): Estado | undefined {
  if (!ehObjeto(valor) || !ehObjeto(valor.arquivos)) return undefined;
  const { feitaEm, arquivos } = valor;
  if (typeof feitaEm !== "string" || Number.isNaN(Date.parse(feitaEm))) return undefined;
  if (!ehTextos(arquivos)) return undefined;
  return { feitaEm, arquivos };
}

function ehTextos(arquivos: Readonly<Record<string, unknown>>): arquivos is Textos {
  return Object.values(arquivos).every((texto) => typeof texto === "string");
}

/** Se o estado abriria nesta versão do app. */
function conferir({ arquivos }: Estado, caminho: string) {
  // Um tipo de item que só uma versão mais nova tem: restaurar sem ele o perderia.
  const desconhecido = Object.keys(arquivos).find((nome) => !arquivosDaCampanha.includes(nome));
  if (desconhecido !== undefined) {
    return { situacao: "versao-mais-nova", arquivo: desconhecido } as const;
  }
  return interpretarArquivos({ textos: arquivos, ilegiveis: [] }, caminho);
}

function resumir(numero: number, { estado, conteudo }: EstadoLido): CopiaDeSeguranca {
  const { campanha, itens } = conteudo;
  return {
    id: `${numero}`,
    problema: null,
    feitaEm: estado.feitaEm,
    nome: campanha.nome,
    notas: itens.notas.itens.length,
    personagens: itens.personagens.itens.length,
    mapas: itens.mapas.itens.length,
    encontros: itens.encontros.itens.length,
  };
}

const copiaInexistente = falha(
  "item-nao-encontrado",
  "Esta cópia de segurança não existe mais. Escolha outra.",
);
const copiaDanificada = falha(
  "arquivo-danificado",
  "Esta cópia de segurança está danificada e não pode ser restaurada.",
);
const copiaMaisNova = falha(
  "versao-mais-nova",
  "Esta cópia de segurança foi feita por uma versão mais nova do aplicativo. Atualize o aplicativo para restaurá-la.",
);

const registroDanificado = {
  situacao: "registro-danificado",
  falha: falha(
    "arquivo-danificado",
    `A restauração de uma cópia de segurança foi interrompida, e o registro dela (copias/${RESTAURACAO}) está danificado. Por isso a Campanha não foi aberta. Restaure uma das cópias para voltar a usá-la.`,
  ),
} as const;

const restauracaoMaisNova = {
  situacao: "falhou",
  falha: falha(
    "versao-mais-nova",
    "Uma versão mais nova do aplicativo começou a restaurar uma cópia de segurança desta Campanha e não terminou. Atualize o aplicativo para abri-la.",
  ),
} as const;

function nadaMudou(erro: unknown, pasta: Pasta, { naoFeita }: Operacao): Falha {
  return falha(
    "falha-de-gravacao",
    `${naoFeita}, e a Campanha continua como estava: ${explicarFalha(erro, pasta)}`,
  );
}

function pelaMetade(erro: unknown, pasta: Pasta, { inacabada }: Operacao) {
  return {
    situacao: "pela-metade",
    falha: falha(
      "falha-de-gravacao",
      `${inacabada} ainda não terminou: ${explicarFalha(erro, pasta)} Nada se perdeu. Resolva isso e abra a Campanha de novo: ela continua de onde parou.`,
    ),
  } as const;
}
