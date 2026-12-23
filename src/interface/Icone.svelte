<script lang="ts" module>
  /** Desenhos próprios, em uma grade de 24 × 24, só com traços. */
  const desenhos = {
    inicio: "M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-6h4v6",
    personagens: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c.6-4 3.4-6 7.5-6s6.9 2 7.5 6",
    mapas: "M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20ZM9 4v13.5M15 6.5V20",
    notas: "M6 3.5h8.5L18.5 7.5v13H6ZM14 3.5V8h4.5M9 12h6.5M9 16h6.5",
    encontros: "M4 4l11.5 11.5M20 4 8.5 15.5M13 18l5-5M11 18l-5-5M16 16l4 4M8 16l-4 4",
    combate: "M12 3.5 19 6v5.5c0 4.5-2.8 7.4-7 9-4.2-1.6-7-4.5-7-9V6ZM12 8v8M8.5 11h7",
    biblioteca: "M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2ZM12 6.5v14",
    lixeira: "M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 10.5v6M14 10.5v6",
    claro: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
    escuro: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z",
    voltar: "M10 6l-6 6 6 6M4 12h16",
    barra: "M3.5 5h17v14h-17ZM14.5 5v14",
    aproximar: "M12 5v14M5 12h14",
    afastar: "M5 12h14",
    ajustar: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
    abrir: "M10 5H5v14h14v-5M14 4.5h5.5V10M19 5l-8.5 8.5",
    buscar: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.25 15.25 20 20",
    dado: "M12 2.75 20 7.25v9.5L12 21.25 4 16.75v-9.5ZM12 7.5l4.75 8h-9.5ZM12 2.75V7.5M4 7.25l3.25 8.25M20 7.25l-3.25 8.25M12 21.25V15.5",
    subir: "M12 19V5M6 11l6-6 6 6",
    descer: "M12 5v14M6 13l6 6 6-6",
    fechar: "M6 6l12 12M18 6 6 18",
    negrito: "M7.5 4.5h5.5a3.6 3.6 0 0 1 0 7.2H7.5ZM7.5 11.7h6.5a3.9 3.9 0 0 1 0 7.8H7.5ZM9 4.5v15",
    titulo: "M6 5v14M18 5v14M6 12h12",
    ponto: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
    casa: "M4 11.5 12 4.5l8 7M6.5 9.5V19.5h11V9.5M10.5 19.5v-5h3v5",
    torre: "M7 20.5V10L5.5 8V4h3v2h2V4h3v2h2V4h3v4L17 10v10.5ZM10.5 20.5V16a1.5 1.5 0 0 1 3 0v4.5",
    porta: "M6 20.5V9a6 6 0 0 1 12 0v11.5ZM14.5 13.5h.01",
    pessoa: "M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5ZM5 20c.5-3.8 3.2-5.5 7-5.5s6.5 1.7 7 5.5",
    caveira: "M8.5 16.5A7 7 0 1 1 15.5 16.5V19.5h-7ZM9.25 11h.01M14.75 11h.01M12 17v2.5",
    alerta: "M12 4.5 20.5 19h-17ZM12 10v4M12 16.5h.01",
    espadas: "M5 5l10.5 10.5M19 5 8.5 15.5M13.5 18l4.5-4.5M10.5 18 6 13.5M16 16l3 3M8 16l-3 3",
    bau: "M4 11V9.5A3.5 3.5 0 0 1 7.5 6h9A3.5 3.5 0 0 1 20 9.5V19H4V11h16M12 10v3.5",
    bandeira: "M6.5 21V4.5M6.5 5h11l-2.5 3.75 2.5 3.75h-11",
    estrela: "M12 4l2.4 5.1 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.8l5.6-.7Z",
    lista: "M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01",
  };

  export type NomeDeIcone = keyof typeof desenhos;
</script>

<script lang="ts">
  let { nome }: { nome: NomeDeIcone } = $props();
</script>

<!-- Só decora: o botão que o contém precisa ter texto ou aria-label. -->
<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={desenhos[nome]} /></svg>

<style>
  svg {
    display: block;
    flex-shrink: 0;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
