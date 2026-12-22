import { interpretar, serializar } from "./formato";
import { ehTextoFormatado, type TextoFormatado } from "./texto-formatado";

const VERSAO_DA_COPIA = 1;

/** O texto como vai para a área de transferência, que qualquer programa pode alterar. */
export function serializarCopia(texto: TextoFormatado, campanha: string | null): string {
  return serializar(VERSAO_DA_COPIA, { campanha, texto });
}

/** `null` se não for uma cópia válida ou se vier de outra Campanha, cujos links não valem aqui. */
export function interpretarCopia(
  conteudo: string,
  campanha: string | null,
): TextoFormatado | null {
  const lido = interpretar(conteudo, VERSAO_DA_COPIA);
  if (lido.situacao !== "valido" || lido.conteudo.campanha !== campanha) return null;
  return ehTextoFormatado(lido.conteudo.texto) ? lido.conteudo.texto : null;
}
