import {
  criarModuloDeRegras,
  ErroDeArmazenamento,
  type Armazenamento,
  type CodigoDeErroDeArmazenamento,
  type ModuloDeRegras,
  type Pasta,
} from "../../src/regras";

/** Disco em memória. Sobrevive ao módulo de regras, como o disco sobrevive ao app. */
export class ArmazenamentoEmMemoria implements Armazenamento {
  readonly #pastas = new Map<string, Map<string, string>>([["dados", new Map()]]);
  readonly #falhas = new Map<string, CodigoDeErroDeArmazenamento>();
  #segurando: (() => void)[] | null = null;
  /** Conteúdo de cada gravação concluída, na ordem. */
  readonly gravacoes: { caminho: string; conteudo: string }[] = [];

  criarPasta(caminho: string): void {
    this.#pastas.set(caminho, new Map());
  }

  removerPasta(caminho: string): void {
    this.#pastas.delete(caminho);
  }

  /** O que está "em disco", para conferir ou preparar um arquivo sem passar pelo app. */
  conteudo(pasta: string, arquivo: string): string | undefined {
    return this.#pastas.get(pasta)?.get(arquivo);
  }

  colocar(pasta: string, arquivo: string, conteudo: string): void {
    this.#pastas.get(pasta)?.set(arquivo, conteudo);
  }

  /** Toda gravação na pasta falha até `normalizarGravacao`. */
  falharAoGravar(pasta: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhas.set(`gravar ${pasta}`, codigo);
  }

  normalizarGravacao(pasta: string): void {
    this.#falhas.delete(`gravar ${pasta}`);
  }

  falharAoLer(pasta: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhas.set(`ler ${pasta}`, codigo);
  }

  /** Disco lento: as gravações só andam quando `soltarGravacoes` for chamado. */
  segurarGravacoes(): void {
    this.#segurando = [];
  }

  soltarGravacoes(): void {
    const seguradas = this.#segurando ?? [];
    this.#segurando = null;
    for (const soltar of seguradas) soltar();
  }

  async lerTexto(pasta: Pasta, arquivo: string): Promise<string | null> {
    return this.#acessar("ler", pasta).get(arquivo) ?? null;
  }

  async gravarTexto(pasta: Pasta, arquivo: string, conteudo: string): Promise<void> {
    if (this.#segurando) {
      const fila = this.#segurando;
      await new Promise<void>((soltar) => fila.push(soltar));
    }
    this.#acessar("gravar", pasta).set(arquivo, conteudo);
    this.gravacoes.push({ caminho: arquivo, conteudo });
  }

  #acessar(operacao: "ler" | "gravar", pasta: Pasta): Map<string, string> {
    const nome = pasta.tipo === "dados" ? "dados" : pasta.caminho;
    const arquivos = this.#pastas.get(nome);
    if (!arquivos) throw new ErroDeArmazenamento("pasta-inexistente");
    const falha = this.#falhas.get(`${operacao} ${nome}`);
    if (falha) throw new ErroDeArmazenamento(falha);
    return arquivos;
  }
}

/** Abre o app sobre um disco. Chamar de novo com o mesmo disco equivale a reabrir o app. */
export async function abrirApp(
  armazenamento: ArmazenamentoEmMemoria,
  agora = "2026-01-10T20:00:00.000Z",
): Promise<ModuloDeRegras> {
  const regras = montarApp(armazenamento, agora);
  await regras.acoes.iniciar();
  return regras;
}

let proximoId = 1;

/** O app ainda sem `iniciar`, para os testes que conferem o resultado dessa ação. */
export function montarApp(
  armazenamento: ArmazenamentoEmMemoria,
  agora = "2026-01-10T20:00:00.000Z",
): ModuloDeRegras {
  return criarModuloDeRegras({
    armazenamento,
    relogio: { agora: () => new Date(agora) },
    ids: { novo: () => `id-${proximoId++}` },
  });
}
