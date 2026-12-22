import { flushSync, mount } from "svelte";
import { criarModuloDeRegras } from "../regras";
import App from "./App.svelte";
import "./estilos.css";
import { mostrarJanela, portas } from "./nativo";

const alvo = document.getElementById("app");
if (!alvo) throw new Error("O elemento #app não existe em index.html.");

// A janela nasce escondida e só aparece com o tema do Mestre já aplicado.
const regras = criarModuloDeRegras(portas);
const inicio = await regras.acoes.iniciar();
mount(App, {
  target: alvo,
  props: { regras, avisoInicial: inicio.ok ? "" : inicio.erro.mensagem },
});
flushSync();
await mostrarJanela();
