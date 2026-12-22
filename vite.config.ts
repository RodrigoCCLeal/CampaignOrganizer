import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";
import tauri from "./src-tauri/tauri.conf.json";

export default defineConfig({
  plugins: [svelte()],
  clearScreen: false,
  // Usado só em desenvolvimento, e acessível só deste computador.
  server: {
    host: "127.0.0.1",
    port: 1420,
    strictPort: true,
    // Em desenvolvimento, é o Vite que serve a página; sem isto não haveria CSP.
    headers: { "Content-Security-Policy": tauri.app.security.devCsp },
    watch: { ignored: ["**/src-tauri/**", "**/livros/**"] },
  },
  test: { include: ["testes/**/*.test.ts"] },
});
