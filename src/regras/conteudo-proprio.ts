import { ArquivoDeDados } from "./arquivo-de-dados";
import type { BibliotecaDoSistema, DefinicaoDeSistema } from "./definicao-de-sistema";
import { escreverProblema, inteiro, juntarProblemas, objeto, problemasDe, texto, type Regra } from "./esquema";
import { ehObjeto } from "./formato";
import { preencher, type Campo, type Rascunho } from "./formulario";
import type { Gravador } from "./gravador";
import { congelar } from "./imutavel";
import { regraDoItem } from "./pacote";
import type { Portas } from "./portas";
import { montarDoRascunho } from "./preenchimento";
import { falha, type Falha, type Resultado } from "./resultado";
import { idNaBiblioteca, PREFIXO_DO_PROPRIO, type ItemGuardado } from "./tipos-da-biblioteca";

/**
 * Um item da Biblioteca cadastrado pelo Mestre. Tem o formato dos itens de Pacote,
 * mas traz a própria origem, porque não está em nenhum.
 */
export interface ItemProprio extends ItemGuardado {
  /** De onde o Mestre o tirou, se foi de um livro. */
  readonly referencia: { readonly livro?: string; readonly pagina?: number };
  /** O que exige a licença do item de que este é cópia. */
  readonly atribuicao?: string;
}

function regraDoItemProprio(biblioteca: BibliotecaDoSistema): Regra {
  return regraDoItem(
    biblioteca,
    { referencia: objeto({}, { livro: texto, pagina: inteiro(1) }) },
    { atribuicao: texto },
  );
}

/** Confere um item que veio de fora. O que é aceito não muda mais; `null` se não serve. */
export function lerItemProprio(biblioteca: BibliotecaDoSistema, valor: unknown): ItemProprio | null {
  if (problemasDe(regraDoItemProprio(biblioteca), valor).length > 0) return null;
  const item = valor as ItemProprio;
  return item.chave.startsWith(PREFIXO_DO_PROPRIO) ? congelar(item) : null;
}

/** O Conteúdo próprio de um Sistema, na pasta de dados: serve a todas as Campanhas dele. */
export class ConteudoProprio {
  readonly #arquivo: ArquivoDeDados<{ readonly itens: readonly unknown[] }>;
  readonly #nomeDoArquivo: string;
  readonly #regra: Regra;
  #itens: readonly ItemProprio[] = [];
  /** O que estava no arquivo e não serve. Volta para ele a cada gravação, para não se perder. */
  #recusados: readonly unknown[] = [];

  constructor(portas: Portas, gravador: Gravador, { sistema, biblioteca }: DefinicaoDeSistema) {
    this.#regra = regraDoItemProprio(biblioteca);
    this.#nomeDoArquivo = `conteudo-proprio-${sistema.id}`;
    this.#arquivo = new ArquivoDeDados(portas.armazenamento, gravador, {
      nome: this.#nomeDoArquivo,
      versao: 1,
      descricao: "o Conteúdo próprio",
      ler: ({ itens }) => (Array.isArray(itens) ? { itens } : null),
      insubstituivel: { vazio: { itens: [] }, novoId: () => portas.ids.novo() },
      avisos: {
        danificado:
          "O arquivo do Conteúdo próprio está danificado, e o que havia nele não aparece na Biblioteca.",
        versaoMaisNova: `O Conteúdo próprio foi salvo por uma versão mais nova do aplicativo. ${SEM_ALTERAR}`,
        ilegivel: SEM_ALTERAR,
      },
    });
  }

  get itens(): readonly ItemProprio[] {
    return this.#itens;
  }

  /** Por que nada pode ser cadastrado nem alterado; `null` se pode. */
  get impedimento(): Falha | null {
    return this.#arquivo.impedimento;
  }

  /** Um item que não serve não esconde os outros. */
  async carregar(): Promise<Resultado> {
    const itens: ItemProprio[] = [];
    const recusados: unknown[] = [];
    const avisos: string[] = [];
    const leitura = await this.#arquivo.carregar((lido) => {
      const chaves = new Set<string>();
      for (const item of lido.itens) {
        const problemas = problemasDe(this.#regra, item);
        // Só depois de conferido: antes, os campos podem ser qualquer coisa.
        const identidade = problemas.length === 0 ? idNaBiblioteca(item as ItemProprio) : null;
        if (identidade !== null && !chaves.has(identidade)) {
          chaves.add(identidade);
          itens.push(congelar(item as ItemProprio));
          continue;
        }
        recusados.push(item);
        const nome = ehObjeto(item) && typeof item.nome === "string" ? `“${item.nome}”` : "sem nome";
        const problema = problemas[0] ? escreverProblema(problemas[0]) : "repetido";
        avisos.push(`${nome} (${problema})`);
      }
    });
    this.#itens = itens;
    this.#recusados = recusados;
    if (avisos.length === 0) return leitura;
    return falha(
      "arquivo-danificado",
      `Há Conteúdo próprio danificado, que não aparece na Biblioteca: ${juntarProblemas(avisos)}. Ele continua guardado em "${this.#nomeDoArquivo}.json", na pasta de dados do aplicativo.`,
    );
  }

  acrescentar(item: ItemProprio): void {
    this.#gravar([...this.#itens, item]);
  }

  trocar(antigo: ItemProprio, novo: ItemProprio): void {
    this.#gravar(this.#itens.map((item) => (item === antigo ? novo : item)));
  }

  /**
   * Põe todos de uma vez, no lugar dos que tiverem o mesmo identificador. Devolve como
   * desfazer, sem mexer no que tiver mudado depois.
   */
  receber(novos: readonly ItemProprio[]): () => void {
    const antes = new Map(this.#itens.map((item) => [idNaBiblioteca(item), item]));
    const recebidos = new Map(novos.map((item) => [idNaBiblioteca(item), item]));
    this.#gravar([
      ...this.#itens.map((item) => recebidos.get(idNaBiblioteca(item)) ?? item),
      ...novos.filter((item) => !antes.has(idNaBiblioteca(item))),
    ]);
    return () =>
      this.#gravar(
        this.#itens.flatMap((item) => {
          const id = idNaBiblioteca(item);
          return recebidos.get(id) === item ? (antes.get(id) ?? []) : item;
        }),
      );
  }

  #gravar(itens: readonly ItemProprio[]): void {
    this.#itens = itens;
    this.#arquivo.gravar({ itens: [...itens, ...this.#recusados] });
  }
}

const SEM_ALTERAR =
  "Ele não será alterado: os itens dele não aparecem na Biblioteca, e nada pode ser cadastrado até ele poder ser lido.";

/** O formulário de um item inteiro. `dosDados` são os campos dos dados do tipo dele. */
export function camposDoItem(dosDados: readonly Campo[]): readonly Campo[] {
  return [
    { tipo: "texto", chave: "nome", rotulo: "Nome" },
    {
      tipo: "texto",
      chave: "nomeOriginal",
      rotulo: "Nome em inglês",
      ajuda: "Também serve para achar o item.",
      opcional: true,
    },
    {
      tipo: "grupo",
      chave: "dados",
      rotulo: "",
      campos: dosDados,
    },
    { tipo: "texto-formatado", chave: "texto", rotulo: "Texto" },
    {
      tipo: "grupo",
      chave: "referencia",
      rotulo: "Referência",
      campos: [
        { tipo: "texto", chave: "livro", rotulo: "Livro", opcional: true },
        { tipo: "numero", chave: "pagina", rotulo: "Página", opcional: true },
      ],
    },
  ];
}

export function copiarItem(
  {
    conteudo,
    referencia,
    atribuicao,
  }: {
    readonly conteudo: ItemGuardado;
    readonly referencia: ItemProprio["referencia"];
    readonly atribuicao: string | null;
  },
  chave: string,
  nome: string,
): ItemProprio {
  // O original já não muda mais, por isso a cópia pode usar os mesmos dados.
  return Object.freeze({
    ...conteudo,
    chave,
    nome,
    referencia,
    ...(atribuicao !== null && { atribuicao }),
  });
}

/** O contrário de `montarItem`, para editar. */
export function desmontarItem(
  campos: readonly Campo[],
  item: ItemProprio,
  /** Os dados dele na forma do formulário. */
  dados: Rascunho,
): Rascunho {
  const { tipo: _, chave: __, atribuicao: ___, nomeOriginal, ...editaveis } = item;
  // Quando é igual ao nome, foi o aplicativo que o preencheu.
  return preencher(campos, {
    ...editaveis,
    dados,
    ...(nomeOriginal !== item.nome && { nomeOriginal }),
  });
}

/** Confere o que o Mestre preencheu e monta o item. */
export function montarItem(
  biblioteca: BibliotecaDoSistema,
  campos: readonly Campo[],
  rascunho: Rascunho,
  { tipo, chave, atribuicao }: Pick<ItemProprio, "tipo" | "chave" | "atribuicao">,
): { readonly ok: true; readonly item: ItemProprio } | Falha {
  const { fechar, conferir } = biblioteca.cadastro;
  const montado = montarDoRascunho<ItemProprio>(
    campos,
    rascunho,
    regraDoItemProprio(biblioteca),
    (arrumado) => ({
      nomeOriginal: arrumado.nome,
      ...arrumado,
      dados: ehObjeto(arrumado.dados) ? fechar(arrumado.dados) : arrumado.dados,
      tipo,
      chave,
      atribuicao,
    }),
    ({ dados }) =>
      conferir(dados).map(({ lugar, texto }) => ({ lugar: ["dados", ...lugar], texto })),
  );
  return montado.ok ? { ok: true, item: montado.dados } : montado;
}
