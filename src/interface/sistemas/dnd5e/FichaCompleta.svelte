<script lang="ts">
  import type { FichaCompletaDescrita, MudancaDaFichaCompleta } from "../../../regras";
  import CampoDeNumero from "../../CampoDeNumero.svelte";
  import CampoDeOpcao from "../../CampoDeOpcao.svelte";
  import CaracteristicaDaFicha from "../../CaracteristicaDaFicha.svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";
  import AtaquesDaFicha from "./AtaquesDaFicha.svelte";
  import CaracteristicasOpcionais from "./CaracteristicasOpcionais.svelte";
  import DecisoesDaFicha from "./DecisoesDaFicha.svelte";
  import EstadoAtual from "./EstadoAtual.svelte";
  import { abrirCriacaoGuiada } from "./guia-da-criacao";
  import InventarioDaFicha from "./InventarioDaFicha.svelte";
  import MagiasDaFicha from "./MagiasDaFicha.svelte";
  import ValorCalculado from "./ValorCalculado.svelte";
  import XpDoPc from "./XpDoPc.svelte";

  interface Props {
    id: string;
    ficha: FichaCompletaDescrita;
    aoSubirDeNivel: () => void;
  }

  let { id, ficha, aoSubirDeNivel }: Props = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const xp = $derived(ler((consultas) => consultas.xp(id)));
  const opcoes = $derived(ler((consultas) => consultas.opcoesDaFichaCompleta(id)));
  /** As de um item do inventário ficam junto dele. */
  const decisoes = $derived(ficha.decisoes.filter(({ alvo }) => alvo.linha === undefined));
  const base = $props.id();
  let erro = $state("");

  function mudar(mudanca: MudancaDaFichaCompleta): void {
    const resultado = acoes.alterarFichaCompleta(id, mudanca);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }
</script>

{#if ficha.descricao}<p><em>{ficha.descricao}</em></p>{/if}
{#if xp}<XpDoPc {id} {xp} {aoSubirDeNivel} />{/if}
{#each ficha.ausentes as ausente (ausente)}<p class="aviso">{ausente}</p>{/each}
{#if ficha.pendencias.length > 0}
  <div class="aviso informacao">
    <div class="inteira">
      <p>Falta para a Ficha ficar pronta:</p>
      <ul class="pendencias">
        {#each ficha.passos.filter(({ pendencias }) => pendencias.length > 0) as { passo, nome, pendencias } (passo)}
          <li>
            <span><strong>{nome}:</strong> {pendencias.join(" ")}</span>
            <button
              type="button"
              aria-label={`Completar ${nome}`}
              onclick={() => abrirCriacaoGuiada(navegacao, passo)}>Completar</button
            >
          </li>
        {/each}
      </ul>
    </div>
  </div>
{/if}

{#if ficha.fixadosSemUso.length > 0}
  <div class="aviso informacao">
    <div>
      <p>Alterados à mão, mas este Personagem não os tem agora. Voltam a valer se ele os tiver:</p>
      <ul>
        {#each ficha.fixadosSemUso as { chave, rotulo, escrito } (chave)}
          <li>
            {rotulo}: <strong>{escrito}</strong>
            <button
              type="button"
              aria-label={`Retirar ${rotulo}`}
              onclick={() => mudar({ fixados: { [chave]: null } })}>Retirar</button
            >
          </li>
        {/each}
      </ul>
    </div>
  </div>
{/if}

{#if ficha.decisoesSemUso.length > 0}
  <div class="aviso informacao">
    <div>
      <p>Escolhas que não valem mais, porque o item que as pedia mudou:</p>
      <ul>
        {#each ficha.decisoesSemUso as { alvo, rotulo, escrito } (alvo)}
          <li>
            {rotulo}: <strong>{escrito}</strong>
            <button
              type="button"
              aria-label={`Retirar ${rotulo}`}
              onclick={() => mudar({ decisoes: [{ ...alvo, opcoes: [] }] })}>Retirar</button
            >
          </li>
        {/each}
      </ul>
    </div>
  </div>
{/if}

{#if opcoes}
  <div class="escolhas">
    <CampoDeOpcao
      rotulo="Raça"
      opcoes={opcoes.racas}
      escolhida={ficha.escolhas.raca}
      aoMudar={(raca) => mudar({ raca })}
    />
    {#if opcoes.subRacas.length > 0}
      <CampoDeOpcao
        rotulo="Sub-raça"
        opcoes={opcoes.subRacas}
        escolhida={ficha.escolhas.subRaca}
        aoMudar={(subRaca) => mudar({ subRaca })}
      />
    {/if}
    <CampoDeOpcao
      rotulo="Classe"
      opcoes={opcoes.classes}
      escolhida={ficha.escolhas.classe}
      aoMudar={(classe) => mudar({ classe })}
    />
    {#if opcoes.subclasses.length > 0}
      <CampoDeOpcao
        rotulo="Subclasse"
        opcoes={opcoes.subclasses}
        escolhida={ficha.escolhas.subclasse}
        aoMudar={(subclasse) => mudar({ subclasse })}
      />
    {/if}
    <CampoDeOpcao
      rotulo="Antecedente"
      opcoes={opcoes.antecedentes}
      escolhida={ficha.escolhas.antecedente}
      aoMudar={(antecedente) => mudar({ antecedente })}
    />
    <CampoDeOpcao
      rotulo="Nível"
      opcoes={opcoes.niveis}
      escolhida={ficha.escolhas.nivel}
      aoMudar={(nivel) => mudar({ nivel })}
    />
  </div>
{/if}
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

{#if opcoes && decisoes.length > 0}
  <section aria-labelledby={`${base}-escolhas`}>
    <h3 id={`${base}-escolhas`}>Escolhas</h3>
    <DecisoesDaFicha
      {decisoes}
      opcoes={opcoes.decisoes}
      aoDecidir={(decisao) => acoes.alterarFichaCompleta(id, { decisoes: [decisao] })}
    />
  </section>
{/if}

{#if ficha.caracteristicasOpcionais.length > 0}
  <section aria-labelledby={`${base}-opcionais`}>
    <h3 id={`${base}-opcionais`}>Características opcionais</h3>
    <CaracteristicasOpcionais
      opcionais={ficha.caracteristicasOpcionais}
      aoLigar={(caracteristicasOpcionais) => mudar({ caracteristicasOpcionais })}
    />
  </section>
{/if}

<EstadoAtual {id} estado={ficha.estado} usos={ficha.usos} />

<section aria-labelledby={`${base}-principais`}>
  <h3 id={`${base}-principais`}>Valores principais</h3>
  <p class="discreto">Abra um valor para ver de onde ele vem ou alterá-lo à mão.</p>
  <div class="colunas">
    {#each [ficha.pv, ficha.ca, ficha.iniciativa, ficha.proficiencia, ...ficha.deslocamentos] as valor (valor.chave)}
      <ValorCalculado {id} {valor} rola={valor === ficha.iniciativa} />
    {/each}
  </div>
</section>

<section aria-labelledby={`${base}-ataques`}>
  <h3 id={`${base}-ataques`}>Ataques</h3>
  <AtaquesDaFicha {id} ataques={ficha.ataques} />
</section>

<section aria-labelledby={`${base}-atributos`}>
  <h3 id={`${base}-atributos`}>Atributos e salvaguardas</h3>
  <p class="discreto">
    Digite cada valor como foi rolado ou distribuído, sem os aumentos da raça, da classe e dos talentos.
  </p>
  <div class="colunas atributos">
    {#each ficha.atributos as { atributo, nome, valor, modificador, salvaguarda } (atributo)}
      <div role="group" aria-label={nome}>
        <CampoDeNumero
          rotulo={`${nome}, valor digitado`}
          valor={ficha.escolhas.atributos[atributo]}
          aoMudar={(digitado) =>
            acoes.alterarFichaCompleta(id, { atributos: { [atributo]: digitado } })}
        />
        <ValorCalculado {id} {valor} rotulo="Valor final" />
        <ValorCalculado {id} valor={modificador} rotulo="Modificador" />
        <ValorCalculado {id} valor={salvaguarda} rotulo="Salvaguarda" rola />
      </div>
    {/each}
  </div>
</section>

<section aria-labelledby={`${base}-pericias`}>
  <h3 id={`${base}-pericias`}>Perícias</h3>
  <div class="colunas">
    {#each ficha.pericias as valor (valor.chave)}<ValorCalculado {id} {valor} rola />{/each}
  </div>
</section>

<section aria-labelledby={`${base}-magias`}>
  <h3 id={`${base}-magias`}>Magias</h3>
  <MagiasDaFicha {id} {ficha} />
</section>

{#if opcoes}
  <section aria-labelledby={`${base}-inventario`}>
    <h3 id={`${base}-inventario`}>Inventário</h3>
    <InventarioDaFicha {id} {ficha} {opcoes} />
  </section>
{/if}

{#if ficha.recursos.length > 0}
  <section aria-labelledby={`${base}-recursos`}>
    <h3 id={`${base}-recursos`}>Recursos</h3>
    <div class="colunas">
      {#each ficha.recursos as { chave, nome, usos, recupera } (chave)}
        <ValorCalculado {id} valor={usos} rotulo={`${nome}, usos por ${recupera}`} />
      {/each}
    </div>
  </section>
{/if}

{#if ficha.listas.length > 0}
  <section aria-labelledby={`${base}-listas`}>
    <h3 id={`${base}-listas`}>Defesas, bônus e proficiências</h3>
    <div class="colunas grupos">
      {#each ficha.listas as { titulo, itens } (titulo)}
        <div>
          <h4>{titulo}</h4>
          <ul>
            {#each itens as { nome, origem } (nome)}
              <li>{nome} <span class="discreto">({origem})</span></li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </section>
{/if}

{#if ficha.caracteristicas.length > 0}
  <section aria-labelledby={`${base}-caracteristicas`}>
    <h3 id={`${base}-caracteristicas`}>Características</h3>
    <p class="discreto">
      O que vale só em certas situações, como vantagem em um teste, está nestes textos e não entra
      nos números.
    </p>
    <div class="colunas grupos">
      {#each ficha.caracteristicas as { titulo, itens }, indice (`${indice} ${titulo}`)}
        <div>
          <h4>{titulo}</h4>
          <!-- Com o nome na chave, um texto aberto não abre o que tomar o lugar dele. -->
          {#each itens as { nome, texto }, indice (`${indice} ${nome}`)}
            <CaracteristicaDaFicha {nome} {texto} />
          {/each}
        </div>
      {/each}
    </div>
  </section>
{/if}

{#if ficha.foraDoCalculo.length > 0}
  <section aria-labelledby={`${base}-fora`}>
    <h3 id={`${base}-fora`}>Fora do cálculo</h3>
    <p class="discreto">Um valor que algo desta lista mudaria aparece como “parcial”.</p>
    <ul>
      {#each ficha.foraDoCalculo as { origem, texto }, indice (indice)}
        <li><strong>{origem}:</strong> {texto}</li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  h3,
  h4,
  p {
    margin: 0;
  }

  .escolhas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 1rem;
  }

  .colunas {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    align-items: start;
    gap: 0 1.5rem;
  }

  .atributos,
  .grupos {
    row-gap: 1.25rem;
  }

  ul {
    margin: 0;
    padding-left: 1.25rem;
    overflow-wrap: anywhere;
  }

  .inteira {
    flex: 1;
    min-width: 0;
  }

  .pendencias {
    display: grid;
    gap: 0.5rem;
    margin-top: 0.5rem;
    padding: 0;
    list-style: none;
  }

  .pendencias li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .pendencias span {
    min-width: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
