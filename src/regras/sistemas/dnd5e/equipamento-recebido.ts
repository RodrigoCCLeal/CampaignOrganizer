import type { EquipamentoInicial } from "./equipamento-inicial";
import { maiuscula } from "../../escrita";
import { comCondicao, lista, objeto, texto } from "../../esquema";
import { inventario as doSistema, itensDoInventario } from "./inventario";
import type { BibliotecaDaFicha, FichaCompleta, FichaMudada, ItensDaFicha } from "./ficha-completa";
import { acrescentarAoInventario, mudarMoedas, mudarNoInventario } from "../../inventario";
import { falha } from "../../resultado";
import { idNaBiblioteca, identificadorDe } from "../../tipos-da-biblioteca";

/** Que o equipamento inicial de uma classe ou de um antecedente já foi resolvido. */
export interface EquipamentoRecebido {
  /** O identificador, na Biblioteca, de quem o dá. */
  readonly origem: string;
  /** O que foi recebido, como estava escrito. Vazio se o Mestre o dispensou. */
  readonly textos: readonly string[];
}

export interface EquipamentoInicialDescrito {
  readonly origem: string;
  /** Como "Guerreiro". */
  readonly nome: string;
  /** De cada linha, o Personagem recebe uma das opções. */
  readonly linhas: readonly (readonly string[])[];
  /** `null` enquanto está pendente; vazio se foi dispensado. */
  readonly recebido: readonly string[] | null;
}

export const regraDosRecebidos = comCondicao<readonly EquipamentoRecebido[]>(
  lista(objeto({ origem: identificadorDe("classe", "antecedente"), textos: lista(texto) })),
  (recebidos) =>
    new Set(recebidos.map(({ origem }) => origem)).size === recebidos.length
      ? []
      : ["não pode repetir uma origem"],
);

/** O da classe e o do antecedente de agora. */
function equipamentosDe({ classe, antecedente }: ItensDaFicha): readonly {
  readonly origem: string;
  readonly nome: string;
  readonly equipamento: EquipamentoInicial;
}[] {
  return [classe, antecedente].flatMap((item) =>
    item?.dados.equipamentoInicial?.length
      ? [{ origem: idNaBiblioteca(item), nome: item.nome, equipamento: item.dados.equipamentoInicial }]
      : [],
  );
}

export function descreverEquipamentoInicial(
  { equipamentosRecebidos }: FichaCompleta,
  itens: ItensDaFicha,
): readonly EquipamentoInicialDescrito[] {
  return equipamentosDe(itens).map(({ origem, nome, equipamento }) => ({
    origem,
    nome,
    linhas: equipamento.map(({ opcoes }) => opcoes.map(({ texto }) => maiuscula(texto))),
    recebido: equipamentosRecebidos.find((outro) => outro.origem === origem)?.textos ?? null,
  }));
}

/**
 * Põe no inventário a opção escolhida em cada linha, pela posição dela. `null` em uma linha serve
 * se ela só tem uma; no lugar de todas, dispensa o equipamento.
 */
export function receberEquipamentoInicial(
  ficha: FichaCompleta,
  origem: string,
  escolhidas: readonly (number | null)[] | null,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
  novoId: () => string,
): FichaMudada {
  const achado = equipamentosDe(itens).find((outro) => outro.origem === origem);
  if (!achado) return semEsseEquipamento;
  if (ficha.equipamentosRecebidos.some((outro) => outro.origem === origem)) {
    return falha("dados-invalidos", `O equipamento inicial de ${achado.nome} já foi recebido.`);
  }
  const { equipamento } = achado;
  const recebidas = (escolhidas ?? []).flatMap((escolhida, linha) => {
    const opcoes = equipamento[linha]?.opcoes ?? [];
    const opcao = opcoes[escolhida ?? (opcoes.length === 1 ? 0 : -1)];
    return opcao ? [opcao] : [];
  });
  if (escolhidas && (escolhidas.length !== equipamento.length || recebidas.length !== equipamento.length)) {
    return faltaEscolher;
  }

  const textos = recebidas.map(({ texto }) => maiuscula(texto));
  const daBiblioteca = itensDoInventario(biblioteca);
  let { inventario } = ficha;
  for (const { texto, itens: doInventario = [], moedas } of recebidas) {
    const naBiblioteca = doInventario
      .map(({ equipamento: chave, quantidade = 1 }) => ({
        item: idNaBiblioteca({ tipo: "equipamento", chave }),
        quantidade,
      }))
      .filter(({ item }) => biblioteca.conteudo(item) !== null);
    // O texto diz o que o aplicativo não tem como pôr: o que é à escolha ou não está na Biblioteca.
    const soTexto = naBiblioteca.length < doInventario.length || (doInventario.length === 0 && !moedas);
    const novas = [
      ...naBiblioteca.map(({ item, quantidade }) => ({ novo: { item }, quantidade })),
      ...(soTexto ? [{ novo: { nome: maiuscula(texto) }, quantidade: 1 }] : []),
    ];
    for (const { novo, quantidade } of novas) {
      const id = novoId();
      const posta = acrescentarAoInventario(inventario, novo, id, doSistema, daBiblioteca);
      const mudada = posta.ok
        ? mudarNoInventario(posta.inventario, id, { quantidade }, doSistema, daBiblioteca)
        : posta;
      if (!mudada.ok) return mudada;
      inventario = mudada.inventario;
    }
    if (moedas) {
      const { moeda, quantidade } = moedas;
      const tinha = inventario.moedas?.[moeda] ?? 0;
      const mudado = mudarMoedas(inventario, { [moeda]: tinha + quantidade }, doSistema.dinheiro);
      if (!mudado.ok) return mudado;
      inventario = mudado.inventario;
    }
  }
  const equipamentosRecebidos = [...ficha.equipamentosRecebidos, { origem, textos }];
  return { ok: true, ficha: { ...ficha, inventario, equipamentosRecebidos } };
}

/** Volta a ser algo por escolher. O que já está no inventário continua. */
export function reabrirEquipamentoInicial(ficha: FichaCompleta, origem: string): FichaMudada {
  const equipamentosRecebidos = ficha.equipamentosRecebidos.filter((outro) => outro.origem !== origem);
  return { ok: true, ficha: { ...ficha, equipamentosRecebidos } };
}

const semEsseEquipamento = falha("dados-invalidos", "Este Personagem não tem este equipamento inicial.");
const faltaEscolher = falha(
  "dados-invalidos",
  "De cada linha do equipamento inicial, escolha uma das opções.",
);
