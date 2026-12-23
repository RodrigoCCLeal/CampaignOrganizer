<script lang="ts">
  import type { TipoDaBiblioteca } from "../regras";
  import CamposDoFormulario from "./CamposDoFormulario.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { RascunhoNaTela } from "./rascunho.svelte";
  import { obterRegras } from "./regras";
  import RodapeDoFormulario from "./RodapeDoFormulario.svelte";

  /** Um item novo da Biblioteca. O que já foi preenchido continua aqui se o Mestre sair e voltar. */
  let { tipo }: { tipo: TipoDaBiblioteca } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const rascunho = navegacao.lembrar("rascunho", new RascunhoNaTela());

  const valores = $derived(
    rascunho.valor ?? ler((consultas) => consultas.rascunhoDaBiblioteca(tipo)),
  );
  const campos = $derived(ler((consultas) => consultas.formularioDaBiblioteca(tipo, valores)));
  const rotulo = $derived(
    ler((consultas) => consultas.tiposDaBiblioteca()).find(({ valor }) => valor === tipo)?.rotulo,
  );
  let erro = $state("");

  function cadastrar(evento: SubmitEvent): void {
    evento.preventDefault();
    // Ao sair daqui, a propriedade deixa de valer.
    const cadastrado = tipo;
    const criacao = acoes.cadastrarNaBiblioteca(tipo, valores);
    erro = criacao.ok ? "" : criacao.erro.mensagem;
    if (!criacao.ok) return;
    rascunho.valor = null;
    navegacao.abrir("biblioteca", criacao.id);
    // Voltar leva à Biblioteca, não a um formulário vazio.
    navegacao.esquecer("cadastro", cadastrado);
  }
</script>

<form onsubmit={cadastrar} novalidate>
  <h1>Cadastrar: {rotulo}</h1>
  <p>
    Vira Conteúdo próprio e aparece em todas as Campanhas do mesmo Sistema. O que não couber em um
    campo pode ir para o texto.
  </p>
  <CamposDoFormulario
    {campos}
    {valores}
    aoMudar={(novos) => (rascunho.valor = acoes.completarRascunho(tipo, novos))}
  />
  <RodapeDoFormulario {erro}>
    <button type="submit" class="principal">Cadastrar</button>
  </RodapeDoFormulario>
</form>

<style>
  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    max-width: 60rem;
  }

  h1,
  p {
    margin-bottom: 0;
  }

  p {
    margin-top: 0;
  }
</style>
