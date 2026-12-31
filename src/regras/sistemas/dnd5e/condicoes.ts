/**
 * O texto de cada condição, do SRD 5.1, em tradução própria e com as medidas em metros. A atribuição
 * que a licença exige é a do Pacote do SRD, que acompanha o app e está na tela da Biblioteca.
 */
import { condicoes, type Condicao } from "../../dnd5e";
import { maiuscula } from "../../escrita";
import { opcoesDe, type Opcao } from "../../formulario";
import type { TextoFormatado, TipoDeBloco } from "../../texto-formatado";

export interface CondicaoDescrita extends Opcao<Condicao> {
  readonly texto: TextoFormatado;
}

const bloco = (tipo: TipoDeBloco, texto: string) => ({ tipo, trechos: [{ texto }] });
const itens = (...linhas: readonly string[]): TextoFormatado =>
  linhas.map((linha) => bloco("lista", linha));

const FALHA_EM_FORCA_E_DESTREZA =
  "A criatura falha automaticamente em testes de resistência de Força e de Destreza.";
const VANTAGEM_CONTRA_ELA = "As jogadas de ataque contra a criatura têm vantagem.";
const CRITICO_DE_PERTO =
  "Qualquer ataque que acerte a criatura é um acerto crítico se o atacante estiver a até 1,5 m dela.";

const textos: Readonly<Record<Condicao, TextoFormatado>> = {
  agarrado: itens(
    "O deslocamento de uma criatura agarrada é 0, e ela não se beneficia de nenhum bônus no deslocamento.",
    "A condição termina se quem a agarra ficar incapacitado.",
    "Ela também termina se um efeito tirar a criatura agarrada do alcance de quem a agarra ou do efeito que a agarra, como quando ela é arremessada para longe pela magia onda trovejante.",
  ),
  amedrontado: itens(
    "Uma criatura amedrontada tem desvantagem em testes de habilidade e jogadas de ataque enquanto a fonte do medo dela estiver na sua linha de visão.",
    "A criatura não pode, por vontade própria, se aproximar da fonte do medo dela.",
  ),
  atordoado: itens(
    "Uma criatura atordoada está incapacitada (veja a condição), não pode se mover e só consegue falar com hesitação.",
    FALHA_EM_FORCA_E_DESTREZA,
    VANTAGEM_CONTRA_ELA,
  ),
  caido: itens(
    "A única forma de movimento de uma criatura caída é rastejar, a menos que ela se levante, o que encerra a condição.",
    "A criatura tem desvantagem nas jogadas de ataque.",
    "Uma jogada de ataque contra a criatura tem vantagem se o atacante estiver a até 1,5 m dela. Se não, tem desvantagem.",
  ),
  cego: itens(
    "Uma criatura cega não enxerga e falha automaticamente em qualquer teste de habilidade que dependa da visão.",
    "As jogadas de ataque contra a criatura têm vantagem, e as jogadas de ataque dela têm desvantagem.",
  ),
  enfeiticado: itens(
    "Uma criatura enfeitiçada não pode atacar quem a enfeitiçou nem escolhê-lo como alvo de habilidades ou efeitos mágicos prejudiciais.",
    "Quem a enfeitiçou tem vantagem em qualquer teste de habilidade para interagir socialmente com a criatura.",
  ),
  envenenado: itens(
    "Uma criatura envenenada tem desvantagem em jogadas de ataque e testes de habilidade.",
  ),
  exausto: [
    bloco(
      "paragrafo",
      "A exaustão tem seis níveis. Um efeito diz quantos níveis dá, e eles se somam aos que a criatura já tem. Ela sofre o efeito do nível em que está e os de todos os anteriores.",
    ),
    ...itens(
      "1º nível: desvantagem em testes de habilidade.",
      "2º nível: deslocamento reduzido à metade.",
      "3º nível: desvantagem em jogadas de ataque e testes de resistência.",
      "4º nível: máximo de pontos de vida reduzido à metade.",
      "5º nível: deslocamento reduzido a 0.",
      "6º nível: morte.",
    ),
    bloco(
      "paragrafo",
      "Terminar um descanso longo reduz a exaustão em 1 nível, desde que a criatura também tenha comido e bebido. Os efeitos terminam quando o nível fica abaixo de 1.",
    ),
  ],
  impedido: itens(
    "O deslocamento de uma criatura impedida é 0, e ela não se beneficia de nenhum bônus no deslocamento.",
    "As jogadas de ataque contra a criatura têm vantagem, e as jogadas de ataque dela têm desvantagem.",
    "A criatura tem desvantagem em testes de resistência de Destreza.",
  ),
  incapacitado: itens("Uma criatura incapacitada não pode realizar ações nem reações."),
  inconsciente: itens(
    "Uma criatura inconsciente está incapacitada (veja a condição), não pode se mover nem falar e não percebe o que há ao redor.",
    "A criatura larga o que estiver segurando e fica caída.",
    FALHA_EM_FORCA_E_DESTREZA,
    VANTAGEM_CONTRA_ELA,
    CRITICO_DE_PERTO,
  ),
  invisivel: itens(
    "É impossível ver uma criatura invisível sem a ajuda de magia ou de um sentido especial. Para se esconder, ela conta como em uma área totalmente obscurecida. A posição dela pode ser descoberta pelo barulho que fizer ou pelos rastros que deixar.",
    "As jogadas de ataque contra a criatura têm desvantagem, e as jogadas de ataque dela têm vantagem.",
  ),
  paralisado: itens(
    "Uma criatura paralisada está incapacitada (veja a condição) e não pode se mover nem falar.",
    FALHA_EM_FORCA_E_DESTREZA,
    VANTAGEM_CONTRA_ELA,
    CRITICO_DE_PERTO,
  ),
  petrificado: itens(
    "Uma criatura petrificada é transformada, com todos os objetos não mágicos que veste ou carrega, em uma substância sólida e inanimada, em geral pedra. O peso dela é multiplicado por dez, e ela para de envelhecer.",
    "A criatura está incapacitada (veja a condição), não pode se mover nem falar e não percebe o que há ao redor.",
    VANTAGEM_CONTRA_ELA,
    FALHA_EM_FORCA_E_DESTREZA,
    "A criatura tem resistência a todos os tipos de dano.",
    "A criatura é imune a veneno e a doença. Um veneno ou uma doença que já esteja no corpo dela fica suspenso, mas não é neutralizado.",
  ),
  surdo: itens(
    "Uma criatura surda não ouve e falha automaticamente em qualquer teste de habilidade que dependa da audição.",
  ),
};

const nomes = opcoesDe(condicoes, maiuscula) as readonly Opcao<Condicao>[];

export const condicoesDescritas: readonly CondicaoDescrita[] = nomes.map((opcao) => ({
  ...opcao,
  texto: textos[opcao.valor],
}));
