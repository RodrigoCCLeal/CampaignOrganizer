<script lang="ts">
  import type { EscolhaDoConteudo, EscolhasDaImportacao, ExameDoExportado } from "../regras";
  import Confirmacao from "./Confirmacao.svelte";
  import { escolherExportado, escolherPasta } from "./nativo";
  import { obterRegras } from "./regras";

  /** `ocupado` também é de quem mostra este botão: uma ação por vez. */
  let { ocupado = $bindable() }: { ocupado: boolean } = $props();

  const { acoes } = obterRegras();
  const id = $props.id();

  let confirmacao: Confirmacao;
  let origem = "";
  let exame = $state.raw<ExameDoExportado | null>(null);
  let pasta = $state("");
  /** O que fazer se a Campanha já existe: a pasta da que será substituída, ou uma cópia. */
  let resposta = $state<{ substituir: string } | "copia" | null>(null);
  let conteudo = $state<EscolhaDoConteudo | null>(null);
  let importando = $state(false);
  /** Antes de o diálogo abrir. */
  let erro = $state("");
  let erroNoDialogo = $state("");

  const existe = $derived((exame?.existentes.length ?? 0) > 0);
  const pedePasta = $derived(!existe || resposta === "copia");

  /** Devolve a mensagem de erro ou texto vazio. */
  async function executar(acao: () => Promise<string>): Promise<string> {
    ocupado = true;
    try {
      return await acao();
    } catch (motivo) {
      return `Houve um erro inesperado: ${motivo instanceof Error ? motivo.message : String(motivo)}`;
    } finally {
      ocupado = false;
    }
  }

  async function examinar(): Promise<string> {
    const resultado = await acoes.examinarExportado(origem, pasta || undefined);
    if (!resultado.ok) return resultado.erro.mensagem;
    exame = resultado.exame;
    return "";
  }

  async function comecar(): Promise<void> {
    erro = "";
    erro = await executar(async () => {
      const escolhido = await escolherExportado();
      if (escolhido === null) return "";
      origem = escolhido;
      pasta = erroNoDialogo = "";
      resposta = conteudo = null;
      const problema = await examinar();
      if (!problema) confirmacao.abrir();
      return problema;
    });
  }

  async function escolherDestino(): Promise<void> {
    erroNoDialogo = await executar(async () => {
      const escolhida = await escolherPasta("Escolha a pasta da Campanha importada");
      if (escolhida === null) return erroNoDialogo;
      pasta = escolhida;
      // A pasta pode ter a mesma Campanha, sem que o aplicativo soubesse.
      return examinar();
    });
  }

  function destino(): EscolhasDaImportacao["destino"] {
    if (existe && typeof resposta === "object" && resposta) {
      return { tipo: "substituir", pasta: resposta.substituir };
    }
    return { tipo: resposta === "copia" ? "copia" : "nova", pasta };
  }

  /** Dando certo, a tela inteira recomeça com a Campanha importada. */
  async function importar(): Promise<void> {
    importando = true;
    erroNoDialogo = "";
    erroNoDialogo = await executar(async () => {
      const resultado = await acoes.importarCampanha(origem, {
        destino: destino(),
        ...(conteudo && { conteudoDiferente: conteudo }),
      });
      return resultado.ok ? "" : resultado.erro.mensagem;
    });
    importando = false;
  }

  const opcoesDoConteudo: { valor: EscolhaDoConteudo; rotulo: string; ajuda: string }[] = [
    {
      valor: "manter",
      rotulo: "Manter o deste computador",
      ajuda: "A Campanha importada passa a usar o que já está na Biblioteca.",
    },
    {
      valor: "substituir",
      rotulo: "Usar o do arquivo",
      ajuda: "Substitui o da Biblioteca e muda em todas as Campanhas.",
    },
    {
      valor: "manter-os-dois",
      rotulo: "Ficar com os dois",
      ajuda:
        "O do arquivo entra na Biblioteca como “(cópia)”, com o que depende dele, e só a Campanha importada o usa.",
    },
  ];
</script>

<button type="button" disabled={ocupado} onclick={comecar}>Importar Campanha…</button>
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<Confirmacao
  bind:this={confirmacao}
  titulo={`Importar “${exame?.nome ?? ""}”`}
  acao={importando ? "Importando…" : "Importar"}
  {ocupado}
  aoConfirmar={importar}
>
  {#if exame}
    <div class="perguntas">
      {#if exame.pacotesAusentes.length > 0}
        <div>
          <p>A Campanha usa Pacotes que não estão neste computador:</p>
          <ul>
            {#each exame.pacotesAusentes as pacote (pacote)}<li>{pacote}</li>{/each}
          </ul>
          <p class="discreto">
            Ela abre assim mesmo. O que vem deles aparece como ausente até você importá-los na Biblioteca.
          </p>
        </div>
      {/if}
      {#if exame.imagensAusentes > 0}
        <p>
          {exame.imagensAusentes === 1
            ? "1 imagem usada nela não veio no arquivo."
            : `${exame.imagensAusentes} imagens usadas nela não vieram no arquivo.`}
        </p>
      {/if}

      {#if existe}
        <fieldset disabled={ocupado}>
          <legend>Esta Campanha já existe neste computador</legend>
          {#each exame.existentes as existente (existente.pasta)}
            <label>
              <input
                type="radio"
                name={`${id}-existente`}
                checked={typeof resposta === "object" && resposta?.substituir === existente.pasta}
                onchange={() => (resposta = { substituir: existente.pasta })}
              />
              <span>
                Substituir “{existente.nome}”
                <span class="discreto">
                  Em {existente.pasta}. A de agora fica guardada entre as cópias de segurança.
                </span>
              </span>
            </label>
          {/each}
          <label>
            <input
              type="radio"
              name={`${id}-existente`}
              checked={resposta === "copia"}
              onchange={() => (resposta = "copia")}
            />
            <span>
              Criar uma cópia
              <span class="discreto">Outra Campanha, em outra pasta. Uma não muda a outra.</span>
            </span>
          </label>
        </fieldset>
      {/if}

      {#if pedePasta}
        <div class="pasta">
          <span id={`${id}-pasta`}>Pasta</span>
          <output aria-labelledby={`${id}-pasta`}>{pasta || "Nenhuma pasta escolhida"}</output>
          <button type="button" disabled={ocupado} onclick={escolherDestino}>Escolher pasta…</button>
          {#if exame.problemaDaPasta}<p class="aviso" role="alert">{exame.problemaDaPasta}</p>{/if}
        </div>
      {/if}

      {#if exame.conteudoDiferente.length > 0}
        <fieldset disabled={ocupado}>
          <legend>Conteúdo próprio diferente do que está neste computador</legend>
          <ul>
            {#each exame.conteudoDiferente as item (item.id)}
              <li>
                {item.nome}
                <span class="discreto">
                  {item.detalhe}{item.nomeAqui !== item.nome ? `, aqui “${item.nomeAqui}”` : ""}
                </span>
              </li>
            {/each}
          </ul>
          {#each opcoesDoConteudo as { valor, rotulo, ajuda } (valor)}
            <label>
              <input type="radio" name={`${id}-conteudo`} bind:group={conteudo} value={valor} />
              <span>{rotulo} <span class="discreto">{ajuda}</span></span>
            </label>
          {/each}
        </fieldset>
      {/if}

      {#if erroNoDialogo}<p class="aviso" role="alert">{erroNoDialogo}</p>{/if}
    </div>
  {/if}
</Confirmacao>

<style>
  .perguntas,
  .pasta,
  fieldset {
    display: grid;
    gap: 1rem;
  }

  .pasta,
  fieldset {
    gap: 0.5rem;
    justify-items: start;
  }

  fieldset label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  p,
  ul {
    margin: 0;
  }

  ul {
    max-height: 8rem;
    overflow: auto;
    margin-block: 0.375rem;
    padding-left: 1.25rem;
  }

  label .discreto {
    display: block;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
