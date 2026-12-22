/** O que uma ação devolve. Falhas previstas nunca são lançadas como exceção. */
export type Resultado = { readonly ok: true } | { readonly ok: false; readonly erro: Erro };

export interface Erro {
  readonly codigo: CodigoDeErro;
  /** Texto pronto para o Mestre: o que aconteceu e o que fazer. */
  readonly mensagem: string;
}

export type CodigoDeErro =
  | "dados-invalidos"
  | "nenhuma-campanha-aberta"
  | "campanha-ja-existe"
  | "campanha-nao-encontrada"
  | "arquivo-danificado"
  | "versao-mais-nova"
  | "falha-de-leitura"
  | "falha-de-gravacao";

export const sucesso: Resultado = { ok: true };

export function falha(codigo: CodigoDeErro, mensagem: string): { ok: false; erro: Erro } {
  return { ok: false, erro: { codigo, mensagem } };
}
