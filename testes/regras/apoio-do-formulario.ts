import {
  camposVisiveis,
  emBranco,
  mudarCampo,
  valorInicial,
  type Campo,
  type DetalhesDoItem,
  type ModuloDeRegras,
  type Rascunho,
  type ResultadoDaCriacao,
  type TipoDaBiblioteca,
} from "../../src/regras";
import type { Objeto } from "./apoio-da-biblioteca";

/**
 * Preenche como o Mestre: na ordem dada, parte do que a tela mostra e só mexe em campos que
 * aparecem nela naquele momento.
 */
export function digitar(campos: readonly Campo[], atual: Rascunho, valores: Objeto): Rascunho {
  let novo = atual;
  for (const [chave, valor] of Object.entries(valores)) {
    const campo = camposVisiveis(campos, novo).find((outro) => outro.chave === chave);
    if (!campo) throw new Error(`o campo ${chave} não aparece`);
    let digitado = valor;
    if (campo.tipo === "grupo" && valor !== null) {
      const grupo = (novo[chave] ?? valorInicial(campo)) as Rascunho;
      digitado = digitar(campo.campos, grupo, valor as Objeto);
    } else if (campo.tipo === "lista") {
      digitado = (valor as Objeto[]).map((item) =>
        digitar(campo.campos, emBranco(campo.campos), item),
      );
    }
    novo = mudarCampo(campos, novo, chave, digitado);
  }
  return novo;
}

export function cadastrar(
  { acoes, consultas }: ModuloDeRegras,
  tipo: TipoDaBiblioteca,
  valores: Objeto,
): ResultadoDaCriacao {
  const campos = consultas.formularioDaBiblioteca(tipo);
  return acoes.cadastrarNaBiblioteca(
    tipo,
    digitar(campos, consultas.rascunhoDaBiblioteca(tipo), valores),
  );
}

/** O item que o cadastro cria; um erro aparece com a mensagem dele. */
export function cadastrado(
  regras: ModuloDeRegras,
  tipo: TipoDaBiblioteca,
  valores: Objeto,
): DetalhesDoItem {
  const criacao = cadastrar(regras, tipo, valores);
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return regras.consultas.itemDaBiblioteca(criacao.id)!;
}

/** Abre um item próprio no formulário, muda o rascunho e salva. */
export function editar(
  { acoes, consultas }: ModuloDeRegras,
  id: string,
  mudar: (rascunho: Rascunho) => Rascunho,
): void {
  const salvo = acoes.alterarNaBiblioteca(id, mudar(consultas.rascunhoDoItem(id)!));
  if (!salvo.ok) throw new Error(salvo.erro.mensagem);
}
