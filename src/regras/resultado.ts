/** O que uma ação devolve. Falhas previstas nunca são lançadas como exceção. */
export type Resultado = { readonly ok: true } | Falha;

export interface Falha {
  readonly ok: false;
  readonly erro: Erro;
}

/** Criar um item devolve o identificador dele, para a tela poder abri-lo. */
export type ResultadoDaCriacao = { readonly ok: true; readonly id: string } | Falha;

/** `mensagem` diz ao Mestre o que foi feito. */
export type ResultadoComMensagem = { readonly ok: true; readonly mensagem: string } | Falha;

export interface Erro {
  readonly codigo: CodigoDeErro;
  /** Texto pronto para o Mestre: o que aconteceu e o que fazer. */
  readonly mensagem: string;
}

export type CodigoDeErro =
  | "dados-invalidos"
  | "nenhuma-campanha-aberta"
  | "item-nao-encontrado"
  | "conteudo-base"
  | "campanha-ja-existe"
  | "campanha-nao-encontrada"
  | "arquivo-danificado"
  | "pacote-invalido"
  | "versao-mais-nova"
  | "falha-de-leitura"
  | "falha-de-gravacao";

export const sucesso: Resultado = { ok: true };

export function falha(codigo: CodigoDeErro, mensagem: string): Falha {
  return { ok: false, erro: { codigo, mensagem } };
}

export const nenhumaCampanhaAberta = falha("nenhuma-campanha-aberta", "Nenhuma Campanha está aberta.");

export const itemNaoEncontrado = falha(
  "item-nao-encontrado",
  "Este item não existe mais na Campanha.",
);

export const foraDaLixeira = falha("item-nao-encontrado", "Este item não está mais na Lixeira.");

export const foraDoCombate = falha("item-nao-encontrado", "Este Participante não está mais no Combate.");

export const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");

export const semFichaCompleta = falha("dados-invalidos", "Este Personagem não usa uma Ficha completa.");

/** Uma falha só, com as mensagens de todas. */
export function juntar(...resultados: ({ readonly ok: true } | Falha)[]): Resultado {
  const erros = resultados.flatMap((resultado) => (resultado.ok ? [] : [resultado.erro]));
  const [primeiro] = erros;
  if (!primeiro) return sucesso;
  const mensagem = erros.map((erro) => erro.mensagem).join(" ");
  return { ok: false, erro: { codigo: primeiro.codigo, mensagem } };
}
