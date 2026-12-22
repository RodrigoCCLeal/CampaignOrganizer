/**
 * Interface pública do módulo de regras. A interface gráfica e os testes usam
 * só o que é exportado aqui.
 */
import type { Campanha } from "./campanha";
import { CampanhaAberta, type MudancaDeCampanha, type NovaCampanha } from "./campanha-aberta";
import { Gravador, type Gravacao } from "./gravador";
import type { Portas } from "./portas";
import { Preferencias, type Tema } from "./preferencias";
import { Recentes, type CampanhaRecente } from "./recentes";
import { sucesso, type Resultado } from "./resultado";
import { sistemas, type Sistema } from "./sistemas";

export type { Campanha, Evolucao } from "./campanha";
export type { MudancaDeCampanha, NovaCampanha } from "./campanha-aberta";
export type { Gravacao } from "./gravador";
export {
  ErroDeArmazenamento,
  type Armazenamento,
  type CodigoDeErroDeArmazenamento,
  type GeradorDeIds,
  type Pasta,
  type Portas,
  type Relogio,
} from "./portas";
export type { Tema } from "./preferencias";
export type { CampanhaRecente } from "./recentes";
export type { CodigoDeErro, Erro, Resultado } from "./resultado";
export type { Sistema } from "./sistemas";

export interface Aplicativo {
  readonly nome: string;
}

/**
 * O que o Mestre faz. Falhas previstas voltam no `Resultado`, com mensagem
 * pronta. As mudanças valem na hora e são gravadas em segundo plano; o andamento
 * está em `consultas.gravacao()`.
 */
export interface Acoes {
  /**
   * Carrega o que fica na pasta de dados. É a primeira ação ao abrir o app. Uma
   * falha é só um aviso: o app funciona com o que pôde ser lido.
   */
  iniciar(): Promise<Resultado>;
  /** Não substitui uma Campanha que já exista na pasta. */
  criarCampanha(nova: NovaCampanha): Promise<Resultado>;
  abrirCampanha(pasta: string): Promise<Resultado>;
  alterarCampanha(mudanca: MudancaDeCampanha): Resultado;
  /** Se algo não puder ser salvo, só fecha com `descartarNaoSalvo`. */
  fecharCampanha(opcoes?: { readonly descartarNaoSalvo?: boolean }): Promise<Resultado>;
  /** Vale na hora e é lembrado neste computador. */
  escolherTema(tema: Tema): void;
  /** Espera o que está em andamento e tenta de novo as gravações que falharam. */
  salvarPendencias(): Promise<Resultado>;
}

/** O que a tela mostra. Os valores devolvidos são imutáveis. */
export interface Consultas {
  aplicativo(): Aplicativo;
  sistemas(): readonly Sistema[];
  campanhaAberta(): Campanha | null;
  /** Da mais recente para a mais antiga. A pasta pode não existir mais. */
  campanhasRecentes(): readonly CampanhaRecente[];
  /** Escuro até o Mestre escolher outro. */
  tema(): Tema;
  gravacao(): Gravacao;
}

export interface ModuloDeRegras {
  readonly acoes: Acoes;
  readonly consultas: Consultas;
  /** Chama `aoMudar` sempre que alguma consulta puder ter mudado. Devolve como parar. */
  observar(aoMudar: () => void): () => void;
}

export function criarModuloDeRegras(portas: Portas): ModuloDeRegras {
  const observadores = new Set<() => void>();
  const avisar = () => {
    for (const observador of observadores) observador();
  };
  const gravador = new Gravador(portas.armazenamento, avisar);
  const campanha = new CampanhaAberta(portas, gravador, avisar);
  const recentes = new Recentes(portas, gravador, avisar);
  const preferencias = new Preferencias(portas, gravador, avisar);

  // As ações demoradas acontecem uma de cada vez, na ordem em que foram pedidas.
  let ultimaDaFila: Promise<unknown> = Promise.resolve();
  function naFila(acao: () => Promise<Resultado>): Promise<Resultado> {
    const resultado = ultimaDaFila.then(acao);
    ultimaDaFila = resultado.catch(() => undefined);
    return resultado;
  }

  async function registrar(abrirOuCriar: () => Promise<Resultado>): Promise<Resultado> {
    const resultado = await abrirOuCriar();
    if (resultado.ok && campanha.atual) recentes.registrarAbertura(campanha.atual);
    return resultado;
  }

  return {
    acoes: {
      iniciar: () => naFila(async () =>
          juntar(await recentes.carregar(), await preferencias.carregar()),
        ),
      criarCampanha: (nova) => naFila(() => registrar(() => campanha.criar(nova))),
      abrirCampanha: (pasta) => naFila(() => registrar(() => campanha.abrir(pasta))),
      alterarCampanha: (mudanca) => {
        const resultado = campanha.alterar(mudanca);
        if (campanha.atual) recentes.atualizarNome(campanha.atual);
        return resultado;
      },
      fecharCampanha: (opcoes) => naFila(() => campanha.fechar(opcoes)),
      escolherTema: (tema) => preferencias.escolherTema(tema),
      salvarPendencias: () => naFila(() => gravador.concluir()),
    },
    consultas: {
      aplicativo: () => ({ nome: "Campaign Organizer" }),
      sistemas: () => sistemas,
      campanhaAberta: () => campanha.atual,
      campanhasRecentes: () => recentes.lista,
      tema: () => preferencias.tema,
      gravacao: () => gravador.situacao(),
    },
    observar(aoMudar) {
      observadores.add(aoMudar);
      return () => observadores.delete(aoMudar);
    },
  };
}

/** Uma falha só, com as mensagens de todas. */
function juntar(...resultados: Resultado[]): Resultado {
  const erros = resultados.flatMap((resultado) => (resultado.ok ? [] : [resultado.erro]));
  const [primeiro] = erros;
  if (!primeiro) return sucesso;
  const mensagem = erros.map((erro) => erro.mensagem).join(" ");
  return { ok: false, erro: { codigo: primeiro.codigo, mensagem } };
}
