// A linha de comando da conversão dos livros: `npm run livros -- <comando>`.
// Aqui ficam só o disco, a leitura do PDF e o que aparece no terminal.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { runnerImport } from "vite";
import { abrirPasta } from "./disco.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const projeto = resolve(aqui, "../..");
const pastaDosLivros = join(projeto, "livros");
const pasta = abrirPasta(join(pastaDosLivros, "conversao"));

const { module: nucleo } = await runnerImport(join(aqui, "index.ts"), {
  configFile: false,
  logLevel: "error",
});
const { criarConversao, descreverLote, descreverSuspeita, ErroDeConversao, livros, reunioes, sistemasDosLivros } =
  nucleo;

const conversao = criarConversao({
  arquivos: pasta,
  livros,
  reunioes,
  sistemas: sistemasDosLivros,
  pacotesDoAplicativo: [readFileSync(join(projeto, "pacotes", "srd-5.1.json"), "utf8")],
  agora: () => new Date(),
});

const dizer = (...linhas) => console.log(linhas.join("\n"));

function numero(texto, nome) {
  if (texto === undefined) return undefined;
  const valor = Number(texto);
  if (Number.isInteger(valor)) return valor;
  throw new ErroDeConversao(`${nome} deve ser um número inteiro.`);
}

function lerPdf(livro, ...argumentos) {
  const [comando, ...resto] = argumentos;
  const { error, status, stdout, stderr } = spawnSync(
    "python",
    ["-I", join(aqui, "extrair.py"), comando, join(pastaDosLivros, livro.pdf), ...resto],
    { maxBuffer: 2 ** 30, env: { ...process.env, PYTHONIOENCODING: "utf-8" } },
  );
  if (error) throw new ErroDeConversao(`O Python não abriu: ${error.message}`);
  if (status !== 0) throw new ErroDeConversao(stderr.toString("utf8").trim());
  return stdout;
}

/** Pontos por polegada das imagens para o OCR: a letra dos livros fica com uns 30 pontos de altura. */
const DEFINICAO_DO_OCR = "300";
/** As imagens vão ao OCR em grupos, para não juntar o livro inteiro na memória. */
const PAGINAS_POR_VEZ = 10;
const IDIOMA_DO_OCR = { pt: "pt-BR", en: "en-US" };

/** O que o reconhecimento de texto do Windows lê nas páginas do PDF. Nada vai para o disco nem para a rede. */
function reconhecer(livro, paginas) {
  const imagens = paginas.map((pagina) =>
    lerPdf(livro, "imagem", String(pagina), DEFINICAO_DO_OCR).toString("base64"),
  );
  const { error, status, stdout, stderr } = spawnSync(
    "powershell",
    ["-NoProfile", "-NonInteractive", "-File", join(aqui, "reconhecer.ps1"), "-Idioma", IDIOMA_DO_OCR[livro.idioma]],
    { input: `${imagens.join("\n")}\n`, maxBuffer: 2 ** 30, encoding: "utf8" },
  );
  if (error) throw new ErroDeConversao(`O PowerShell não abriu: ${error.message}`);
  if (status !== 0) throw new ErroDeConversao(`O OCR falhou: ${stderr.trim()}`);
  const lidas = stdout.trim().split(/\r?\n/).map((linha) => JSON.parse(linha));
  if (lidas.length !== paginas.length) {
    throw new ErroDeConversao(`O OCR devolveu ${lidas.length} de ${paginas.length} páginas.`);
  }
  return lidas.map((lida, indice) => ({ pdf: paginas[indice], ...lida }));
}

function acharLivro(id) {
  const livro = livros.find((outro) => outro.id === id);
  if (livro) return livro;
  throw new ErroDeConversao(`Não há o livro “${id}”. Veja os livros com: npm run livros -- livros`);
}

function mostrarConferencia({ faltando, problemas, suspeitas }) {
  if (faltando.length > 0) dizer(`Faltam ${faltando.length}: ${faltando.join(", ")}`);
  if (problemas.length > 0) {
    dizer(`Problemas (${problemas.length}):`);
    dizer(...problemas.map(({ item, texto }) => `  ${item ?? "lote"}: ${texto}`));
  }
  if (suspeitas.length > 0) {
    dizer(`Suspeitas (${suspeitas.length}), para corrigir ou aceitar com um motivo:`);
    dizer(...suspeitas.map((suspeita) => `  ${descreverSuspeita(suspeita)}`));
  }
  if (faltando.length + problemas.length + suspeitas.length === 0) dizer("Nada a resolver.");
}

function avisarDosSemLote(livro) {
  const quantos = conversao.semLote(livro).length;
  if (quantos > 0) dizer(`${quantos} itens da lista ainda não têm lote: rode dividir ${livro}.`);
}

/** Grava o que quem converte precisa ler, e diz onde. */
function prepararLote(livro, lote) {
  const termos = conversao.termosDoLote(livro, lote.id).map(({ ingles, portugues, tipo, evitar }) => {
    const nota = evitar ? ` (e não ${evitar.join(", ")})` : "";
    return `- ${ingles}${tipo ? ` [${tipo}]` : ""}: ${portugues}${nota}`;
  });
  const texto = [
    `Lote ${lote.id}: ${lote.itens.length} itens.`,
    ...lote.itens.map((id) => `- ${id}${lote.faltando.includes(id) ? "" : " (já escrito)"}`),
    "",
    "Termos do glossário:",
    ...termos,
    "",
    conversao.textoDoLote(livro, lote.id),
    "",
  ].join("\n");
  const caminho = `${livro}/lotes/${lote.id}.txt`;
  pasta.gravar(caminho, texto);
  dizer(
    descreverLote(lote),
    `  leia:    ${pasta.localizar(caminho)}`,
    `  escreva: ${pasta.localizar(`${livro}/lotes/${lote.id}.json`)}`,
  );
  if (lote.faltando.length > 0) dizer(`  faltam:  ${lote.faltando.join(", ")}`);
}

function contarPaginas(livro) {
  const { conferem, semNumero, divergem } = conversao.conferirPaginas(livro);
  dizer(
    `${livro}: o número impresso confere em ${conferem} páginas, difere em ${divergem.length} e não foi lido em ${semNumero}.`,
  );
  return divergem;
}

const comandos = {
  livros: {
    ajuda: "lista os livros de cada Sistema e o andamento de cada um",
    executar() {
      let anterior;
      for (const { sistema, id, titulo } of livros) {
        if (sistema !== anterior) dizer(`${sistemasDosLivros.find((outro) => outro.id === sistema).nome}:`);
        anterior = sistema;
        if (pasta.ler(`${id}/texto.json`) === null) dizer(`${id}: ${titulo}, sem o texto extraído`);
        else {
          const lotes = conversao.lotes(id);
          const prontos = lotes.filter(({ situacao }) => situacao === "pronto").length;
          dizer(`${id}: ${titulo}, ${prontos} de ${lotes.length} lotes prontos`);
          avisarDosSemLote(id);
        }
      }
    },
  },
  extrair: {
    uso: "<livro | todos>",
    ajuda: "extrai o texto do PDF, com a página de cada parte",
    executar(alvo) {
      for (const livro of alvo === "todos" ? livros : [acharLivro(alvo)]) {
        const { paginas } = JSON.parse(lerPdf(livro, "texto", ...(livro.quadrosNaMargem ? ["laterais"] : [])).toString("utf8"));
        try {
          conversao.guardarTexto(livro.id, paginas);
        } catch (erro) {
          // Um livro sem texto não impede de extrair os outros.
          if (!(erro instanceof ErroDeConversao)) throw erro;
          dizer(`${livro.id}: ${erro.message}`);
          continue;
        }
        const letras = paginas.reduce((soma, { linhas }) => soma + linhas.join("").length, 0);
        dizer(`${livro.id}: ${paginas.length} páginas, ${letras} letras`);
        contarPaginas(livro.id);
      }
    },
  },
  reconhecer: {
    uso: "<livro>",
    ajuda: "lê por OCR, neste computador, o texto de um PDF que é só imagem",
    executar(id) {
      const livro = acharLivro(id);
      const total = Number(lerPdf(livro, "paginas").toString("utf8"));
      const reconhecidas = [];
      while (reconhecidas.length < total) {
        const primeira = reconhecidas.length + 1;
        const quantas = Math.min(PAGINAS_POR_VEZ, total - reconhecidas.length);
        reconhecidas.push(...reconhecer(livro, Array.from({ length: quantas }, (_, n) => primeira + n)));
        dizer(`  ${reconhecidas.length} de ${total} páginas`);
      }
      conversao.guardarReconhecido(id, reconhecidas);
      contarPaginas(id);
    },
  },
  paginas: {
    uso: "<livro>",
    ajuda: "compara o número impresso em cada página com o esperado",
    executar(livro) {
      for (const { pdf, esperado, impresso } of contarPaginas(livro)) {
        dizer(`  PDF ${pdf}: esperada a ${esperado}, lido ${impresso}`);
      }
    },
  },
  pagina: {
    uso: "<livro> <página impressa>",
    ajuda: "mostra o texto de uma página, já corrigido",
    executar: (livro, pagina) => dizer(conversao.textoDaPagina(livro, numero(pagina, "A página"))),
  },
  imagem: {
    uso: "<livro> <página impressa>",
    ajuda: "grava a imagem de uma página, para conferir com os olhos",
    executar(id, pagina) {
      const livro = acharLivro(id);
      const caminho = `${id}/paginas/${String(numero(pagina, "A página")).padStart(3, "0")}.png`;
      pasta.gravar(caminho, lerPdf(livro, "imagem", String(Number(pagina) + livro.deslocamento)));
      dizer(pasta.localizar(caminho));
    },
  },
  dividir: {
    uso: "<livro> [--paginas N] [--itens N]",
    ajuda: "cria lotes para os itens de esperados.json que ainda não têm um",
    executar(livro, _, { paginas, itens }) {
      const limites = { paginas: numero(paginas, "--paginas"), itens: numero(itens, "--itens") };
      const novos = conversao.dividir(livro, limites);
      dizer(`${novos.length} lotes novos.`, ...novos.map(descreverLote));
    },
  },
  situacao: {
    uso: "<livro>",
    ajuda: "mostra a situação de cada lote",
    executar(livro) {
      const lotes = conversao.lotes(livro);
      dizer(...(lotes.length > 0 ? lotes.map(descreverLote) : ["Sem lotes: escreva esperados.json e divida."]));
      avisarDosSemLote(livro);
    },
  },
  proximo: {
    uso: "<livro>",
    ajuda: "prepara o primeiro lote que não está pronto",
    executar(livro) {
      const lote = conversao.proximo(livro);
      if (lote) prepararLote(livro, lote);
      else dizer("Não há lote por fazer.");
      avisarDosSemLote(livro);
    },
  },
  lote: {
    uso: "<livro> <lote>",
    ajuda: "prepara um lote escolhido",
    executar(livro, id) {
      const lote = conversao.lotes(livro).find((outro) => outro.id === id);
      if (!lote) throw new ErroDeConversao(`Não há o lote “${id}”.`);
      prepararLote(livro, lote);
    },
  },
  conferir: {
    uso: "<livro> <lote>",
    ajuda: "diz o que falta, os problemas e as suspeitas de um lote",
    executar: (livro, lote) => mostrarConferencia(conversao.conferirLote(livro, lote)),
  },
  concluir: {
    uso: "<livro> <lote>",
    ajuda: "confere e, sem nada a resolver, registra o lote como pronto",
    executar(livro, lote) {
      const conferencia = conversao.concluir(livro, lote);
      mostrarConferencia(conferencia);
      dizer(conferencia.concluido ? `${lote} está pronto.` : `${lote} NÃO foi concluído.`);
      if (!conferencia.concluido) process.exitCode = 1;
    },
  },
  aceitar: {
    uso: "<livro> <suspeita> <motivo>",
    ajuda: "registra que uma suspeita está certa como está",
    executar(livro, suspeita, { posicionais }) {
      conversao.aceitar(livro, suspeita, posicionais[3] ?? "");
      dizer("Aceita.");
    },
  },
  juntar: {
    uso: "<livro>",
    ajuda: "junta os lotes prontos em um Pacote; os PDFs de um livro só, como os de fizban, vão juntos",
    async executar(livro) {
      const { caminho, versao, itens, mudou, porFazer } = await conversao.juntar(livro);
      dizer(
        `${pasta.localizar(caminho)}: versão ${versao}, ${itens} itens${mudou ? "" : ", sem mudanças"}.`,
        porFazer.length === 0 ? "Todos os lotes entraram." : `Ficaram de fora: ${porFazer.join(", ")}`,
      );
      for (const parte of conversao.partesDe(livro)) avisarDosSemLote(parte);
    },
  },
  relatorio: {
    uso: "<livro> [--sorteio N]",
    ajuda: "confere o livro inteiro e grava o relatório",
    async executar(livro, _, { sorteio }) {
      const opcoes = sorteio === undefined ? {} : { sorteio: numero(sorteio, "--sorteio") };
      const relatorio = await conversao.relatorio(livro, opcoes);
      dizer(
        pasta.localizar(relatorio.caminho),
        `Faltando: ${relatorio.faltando.length}`,
        `Repetidos: ${relatorio.repetidos.length}`,
        `Problemas: ${relatorio.problemas.length}`,
        `Suspeitas: ${relatorio.suspeitas.length}`,
        `Citações sem item: ${relatorio.citacoesSemItem.length}`,
        `Correções não aplicadas: ${conversao.correcoes(livro).filter(({ problema }) => problema).length}`,
        `Amostra: ${relatorio.amostra.length}`,
      );
    },
  },
};

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      paginas: { type: "string" },
      itens: { type: "string" },
      sorteio: { type: "string" },
    },
  });
  const [nome, primeiro, segundo] = positionals;
  const comando = Object.hasOwn(comandos, nome ?? "") ? comandos[nome] : null;
  const pedidos = comando?.uso?.match(/<[^>]+>/g)?.length ?? 0;
  if (!comando || positionals.length - 1 !== pedidos) {
    dizer("Uso: npm run livros -- <comando>", "");
    for (const [cada, { uso = "", ajuda }] of Object.entries(comandos)) {
      dizer(`  ${`${cada} ${uso}`.trim()}`, `      ${ajuda}`);
    }
    process.exitCode = 1;
  } else {
    await comando.executar(primeiro, segundo, { ...values, posicionais: positionals });
  }
} catch (erro) {
  // Um defeito da ferramenta aparece inteiro.
  const esperado = erro instanceof ErroDeConversao || erro.code?.startsWith("ERR_PARSE_ARGS");
  console.error(esperado ? erro.message : erro);
  process.exitCode = 1;
}
