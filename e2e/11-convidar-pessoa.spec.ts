import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno e a profissional Larissa)
import type { Page } from "@playwright/test";

// Os dados vêm do playwright.config.ts (só para o teste), os mesmos que o reset usa.
const GESTOR_EMAIL = process.env.LIDA_GESTOR_EMAIL ?? "";
const GESTOR_SENHA = process.env.LIDA_GESTOR_SENHA ?? "";
const PROFISSIONAL_EMAIL = process.env.LIDA_PROFISSIONAL_EMAIL ?? "";
const PROFISSIONAL_SENHA = process.env.LIDA_PROFISSIONAL_SENHA ?? "";

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio$/);
}

async function convidar(page: Page, nome: string, email: string) {
  await page.getByLabel("Nome").fill(nome);
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar convite" }).click();
}

test("AC-11.1 — Convida um profissional", async ({ page }) => {
  // Dado que sou gestor
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await page.goto("/time");
  // Quando convido ana@empresa.com como profissional (o papel já começa em Profissional)
  await convidar(page, "Ana Beatriz Lopes", "ana@empresa.com");
  // Então Ana aparece na lista do time com o status Convite pendente
  await expect(page.getByRole("status").filter({ hasText: "Convite enviado" })).toContainText(
    "Convite enviado para ana@empresa.com",
  );
  const linhaDaAna = page.getByRole("row").filter({ hasText: "Ana Beatriz Lopes" });
  await expect(linhaDaAna).toContainText("Convite pendente");
  // E um e-mail de convite é enviado para ana@empresa.com
  // (a mensagem de sucesso só aparece depois do envio; o conteúdo do e-mail é coberto no teste de unidade)
});

test("AC-11.2 — E-mail já cadastrado", async ({ page }) => {
  // Dado que a Larissa já faz parte do time (criada pelo reset do harness)
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await page.goto("/time");
  await expect(page.getByText("2 pessoas ativas")).toBeVisible();
  // Quando convido o e-mail dela de novo
  await convidar(page, "Outra Pessoa", PROFISSIONAL_EMAIL);
  // Então vejo a mensagem de que esse e-mail já está no time
  const aviso = page.getByRole("alert").filter({ hasText: "já está no time" });
  await expect(aviso).toContainText("já está no time");
  // E nenhum convite novo é enviado
  await expect(aviso).toContainText("Nenhum convite foi enviado");
  await expect(page.getByText("convite pendente")).toHaveCount(0);
  await expect(page.getByRole("status")).not.toContainText("Convite enviado");
});

test("AC-11.3 — Profissional não convida", async ({ page }) => {
  // Dado que entrei como profissional
  await entrar(page, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
  // Quando abro a área do time
  await page.goto("/time");
  await expect(page.getByRole("heading", { name: "Time", level: 1 })).toBeVisible();
  // Então não vejo a opção de convidar pessoas
  await expect(page.getByRole("button", { name: "Enviar convite" })).toHaveCount(0);
  await expect(page.getByText("fale com um gestor")).toBeVisible();
});

test("AC-11.4 — Time só com o gestor", async ({ page, request }) => {
  // Dado que sou o único membro do time (o reset sem a profissional deixa só o gestor)
  const reset = await request.post("/api/e2e/reset?sem-profissional=1");
  expect(reset.ok()).toBe(true);
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  // Quando abro a área do time
  await page.goto("/time");
  // Então vejo só o meu nome
  const linhas = page.getByRole("rowgroup").nth(1).getByRole("row");
  await expect(linhas).toHaveCount(1);
  await expect(linhas.first()).toContainText("Bruno Carvalho");
  // E vejo um convite para chamar a primeira pessoa
  await expect(page.getByText("Convide a primeira pessoa").first()).toBeVisible();
});
