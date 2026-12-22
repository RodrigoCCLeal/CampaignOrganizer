import { expect, test } from "vitest";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

test("a tela inicial recebe o nome do aplicativo", () => {
  const regras = montarApp(new ArmazenamentoEmMemoria());

  expect(regras.consultas.aplicativo().nome).toBe("Campaign Organizer");
});
