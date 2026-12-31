/** O que é igual em qualquer Sistema ao mostrar um Encontro: quem está nele. */
import type { EncontroDoSistema, FontesDosParticipantes } from "./definicao-de-sistema";
import type { Encontro } from "./encontro";
import type { ConteudoDoResumo } from "./links";
import type { Personagem } from "./personagem";
import type { Bloco, Trecho } from "./texto-formatado";
import type { SecaoDoItem } from "./tipos-da-biblioteca";

/** O que o Sistema recebe de um Encontro. */
export interface QuemEstaNoEncontro extends Pick<Encontro, "inimigos" | "npcs" | "pcsDeFora"> {
  /** Todos os da Campanha, em ordem alfabética, participem ou não. */
  readonly pcs: readonly Personagem[];
}

/** O que um Encontro usa do resto do aplicativo. */
export interface FontesDoEncontro {
  readonly participantes: FontesDosParticipantes;
  /** Em ordem alfabética. */
  pcs(): readonly Personagem[];
}

/** Para consultar o Encontro sem sair do Mapa ou do texto que o cita. */
export function resumirEncontro(
  encontro: Encontro,
  { resumir }: EncontroDoSistema,
  { participantes, pcs: todosOsPcs }: FontesDoEncontro,
): ConteudoDoResumo {
  const { inimigos, npcs, pcsDeFora, anotacoes } = encontro;
  const pcs = todosOsPcs();
  const { dados, secoes } = resumir({ inimigos, npcs, pcsDeFora, pcs }, participantes);
  const nomesDosPcs = pcs.filter(({ id }) => !pcsDeFora.includes(id)).map(({ nome }) => nome);
  // Quem virou PC já está entre eles.
  const soNpcs = npcs.filter(({ npc }) => !pcs.some(({ id }) => id === npc));
  return {
    dados: [
      ...dados,
      ...(nomesDosPcs.length > 0 ? [{ rotulo: "PCs", valor: nomesDosPcs.join(", ") }] : []),
    ],
    secoes: [
      ...secaoEmLista("Adversários", [
        ...inimigos.map(({ inimigo, quantidade }) =>
          quantidade > 1 ? [{ texto: escreverQuantos(quantidade) }, { link: inimigo }] : [{ link: inimigo }],
        ),
        ...soNpcs.filter(({ aliado }) => !aliado).map(({ npc }) => [{ link: npc }]),
      ]),
      ...secaoEmLista(
        "Aliados",
        soNpcs.filter(({ aliado }) => aliado).map(({ npc }) => [{ link: npc }]),
      ),
      ...secoes,
    ],
    imagem: null,
    texto: anotacoes,
    tituloDoTexto: "Anotações",
  };
}

/** Como "3 × Goblin, Strahd". */
export function nomearAdversarios(
  { inimigos, npcs }: Encontro,
  { nomeDoLink, personagem }: Pick<FontesDosParticipantes, "nomeDoLink" | "personagem">,
): string {
  return [
    ...inimigos.map(({ inimigo, quantidade }) => escreverQuantos(quantidade) + nomeDoLink(inimigo)),
    // Como em `resumirEncontro`, sem quem virou PC.
    ...npcs
      .filter(({ npc, aliado }) => !aliado && personagem(npc)?.tipo !== "pc")
      .map(({ npc }) => nomeDoLink(npc)),
  ].join(", ");
}

function escreverQuantos(quantidade: number): string {
  return quantidade > 1 ? `${quantidade} × ` : "";
}

/** Uma lista só com o título não aparece. */
export function secaoEmLista(titulo: string, linhas: readonly (readonly Trecho[])[]): readonly SecaoDoItem[] {
  if (linhas.length === 0) return [];
  const texto = linhas.map((trechos): Bloco => ({ tipo: "lista", trechos }));
  return [{ titulo, texto, itens: [] }];
}
