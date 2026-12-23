// O único lugar da ferramenta que grava: só dentro da pasta de trabalho, que o Git ignora.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";

export function abrirPasta(raiz) {
  const localizar = (caminho) => {
    const completo = resolve(raiz, caminho);
    const relativo = relative(raiz, completo);
    if (relativo === "" || relativo.startsWith("..") || isAbsolute(relativo)) {
      throw new Error(`“${caminho}” fica fora de ${raiz}`);
    }
    return completo;
  };
  return {
    localizar,
    ler(caminho) {
      try {
        return readFileSync(localizar(caminho), "utf8");
      } catch (erro) {
        if (erro.code === "ENOENT") return null;
        throw erro;
      }
    },
    /** Escreve ao lado e depois substitui: interromper no meio não estraga o que havia. */
    gravar(caminho, conteudo) {
      const completo = localizar(caminho);
      mkdirSync(dirname(completo), { recursive: true });
      writeFileSync(`${completo}.tmp`, conteudo);
      renameSync(`${completo}.tmp`, completo);
    },
  };
}
