import { mount } from "svelte";
import { criarModuloDeRegras } from "../regras";
import App from "./App.svelte";
import "./estilos.css";

const alvo = document.getElementById("app");
if (!alvo) throw new Error("O elemento #app não existe em index.html.");

mount(App, { target: alvo, props: { regras: criarModuloDeRegras() } });
