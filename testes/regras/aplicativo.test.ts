import { expect, test } from "vitest";
import { criarModuloDeRegras } from "../../src/regras";

test("a tela inicial recebe o nome do aplicativo", () => {
  const regras = criarModuloDeRegras();

  expect(regras.consultas.aplicativo().nome).toBe("Campaign Organizer");
});
