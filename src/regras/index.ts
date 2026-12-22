/**
 * Interface pública do módulo de regras. A interface gráfica e os testes usam
 * só o que é exportado aqui.
 */
import type { Campanha } from "./campanha";
import { CampanhaAberta, type MudancaDeCampanha, type NovaCampanha } from "./campanha-aberta";
import { interpretarCopia, serializarCopia } from "./copia";
import { Gravador, type Gravacao } from "./gravador";
import { extensoesDeImagem } from "./imagens";
import { Links, type ItemDaCampanha } from "./links";
import type { Nota } from "./nota";
import { Notas, type FiltroDeNotas, type MudancaDeNota, type NovaNota } from "./notas";
import type { Personagem } from "./personagem";
import {
  Personagens,
  type FiltroDePersonagens,
  type MudancaDePersonagem,
  type NovoPersonagem,
} from "./personagens";
import type { Portas } from "./portas";
import { Preferencias, type Tema } from "./preferencias";
import { Recentes, type CampanhaRecente } from "./recentes";
import { sucesso, type Resultado, type ResultadoDaCriacao } from "./resultado";
import { sistemas, type Sistema } from "./sistemas";
import type { TextoFormatado } from "./texto-formatado";

export type { Campanha, Evolucao } from "./campanha";
export type { MudancaDeCampanha, NovaCampanha } from "./campanha-aberta";
export { EdicaoDeTexto, type Posicao, type Selecao } from "./edicao-de-texto";
export type { Gravacao } from "./gravador";
export type { ItemDaCampanha, TipoDeItem } from "./links";
export type { Nota } from "./nota";
export type { FiltroDeNotas, MudancaDeNota, NovaNota } from "./notas";
export type { Personagem, TipoDePersonagem } from "./personagem";
export type { FiltroDePersonagens, MudancaDePersonagem, NovoPersonagem } from "./personagens";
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
export type { CodigoDeErro, Erro, Resultado, ResultadoDaCriacao } from "./resultado";
export type { Sistema } from "./sistemas";
export {
  textoSimples,
  type Bloco,
  type TextoFormatado,
  type TipoDeBloco,
  type Trecho,
} from "./texto-formatado";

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
  criarNota(nova: NovaNota): ResultadoDaCriacao;
  alterarNota(id: string, mudanca: MudancaDeNota): Resultado;
  /**
   * Copia a imagem para a pasta da Campanha e passa a usá-la na Nota. `origem` é
   * o caminho de um arquivo que o Mestre escolheu no diálogo do sistema.
   */
  escolherImagemDaNota(id: string, origem: string): Promise<Resultado>;
  criarPersonagem(novo: NovoPersonagem): ResultadoDaCriacao;
  alterarPersonagem(id: string, mudanca: MudancaDePersonagem): Resultado;
  /** Cria outro, independente do original. */
  duplicarPersonagem(id: string): ResultadoDaCriacao;
  /** Como `escolherImagemDaNota`. */
  escolherImagemDoPersonagem(id: string, origem: string): Promise<Resultado>;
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
  /** As da Campanha aberta, em ordem alfabética. */
  notas(filtro?: FiltroDeNotas): readonly Nota[];
  nota(id: string): Nota | null;
  /** As etiquetas em uso, em ordem alfabética, para o filtro e as sugestões. */
  etiquetasDasNotas(): readonly string[];
  /** Os da Campanha aberta, em ordem alfabética. */
  personagens(filtro?: FiltroDePersonagens): readonly Personagem[];
  personagem(id: string): Personagem | null;
  /** Qualquer item, para abrir um link; `null` se ele não existir. */
  item(id: string): ItemDaCampanha | null;
  /** O que um link mostra: o nome atual do item ou um aviso de que ele não existe. */
  nomeDoLink(id: string): string;
  /** Poucos itens com a busca no nome, do mais provável para o menos. */
  sugestoesDeLink(busca: string): readonly ItemDaCampanha[];
  /** Os itens com um link para este, em ordem alfabética. */
  citacoes(id: string): readonly ItemDaCampanha[];
  /** O texto sem formatação, com o nome atual no lugar de cada link. */
  textoPuro(texto: TextoFormatado): string;
  /** Para a área de transferência: o texto com a formatação e os links. */
  copia(texto: TextoFormatado): string;
  /** `null` se o conteúdo não for uma `copia` feita nesta Campanha. */
  textoDaCopia(conteudo: string): TextoFormatado | null;
  /** Extensões aceitas, sem ponto, para o diálogo de escolha. */
  extensoesDeImagem(): readonly string[];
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
  const notas = new Notas(portas, gravador, avisar);
  const personagens = new Personagens(portas, gravador, avisar);
  const links = new Links([notas.fonte, personagens.fonte]);
  const campanha = new CampanhaAberta(portas, gravador, { notas, personagens }, avisar);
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
      criarNota: (nova) => notas.criar(nova),
      alterarNota: (id, mudanca) => notas.alterar(id, mudanca),
      escolherImagemDaNota: (id, origem) => naFila(() => notas.escolherImagem(id, origem)),
      criarPersonagem: (novo) => personagens.criar(novo),
      alterarPersonagem: (id, mudanca) => personagens.alterar(id, mudanca),
      duplicarPersonagem: (id) => personagens.duplicar(id),
      escolherImagemDoPersonagem: (id, origem) =>
        naFila(() => personagens.escolherImagem(id, origem)),
      escolherTema: (tema) => preferencias.escolherTema(tema),
      salvarPendencias: () => naFila(() => gravador.concluir()),
    },
    consultas: {
      aplicativo: () => ({ nome: "Campaign Organizer" }),
      sistemas: () => sistemas,
      campanhaAberta: () => campanha.atual,
      campanhasRecentes: () => recentes.lista,
      notas: (filtro) => notas.listar(filtro),
      nota: (id) => notas.achar(id),
      etiquetasDasNotas: () => notas.etiquetas(),
      personagens: (filtro) => personagens.listar(filtro),
      personagem: (id) => personagens.achar(id),
      item: (id) => links.item(id),
      nomeDoLink: (id) => links.nomeDoLink(id),
      sugestoesDeLink: (busca) => links.sugestoes(busca),
      citacoes: (id) => links.citacoes(id),
      textoPuro: (texto) => links.textoPuro(texto),
      copia: (texto) => serializarCopia(texto, campanha.atual?.id ?? null),
      textoDaCopia: (conteudo) => interpretarCopia(conteudo, campanha.atual?.id ?? null),
      extensoesDeImagem: () => extensoesDeImagem,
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
