import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno e a profissional Larissa)
import type { Browser, Page } from "@playwright/test";

// Os dados vêm do playwright.config.ts (só para o teste), os mesmos que o reset usa.
const GESTOR_EMAIL = process.env.LIDA_GESTOR_EMAIL ?? "";
const GESTOR_SENHA = process.env.LIDA_GESTOR_SENHA ?? "";
const PROFISSIONAL_NOME = process.env.LIDA_PROFISSIONAL_NOME ?? "";
const PROFISSIONAL_EMAIL = process.env.LIDA_PROFISSIONAL_EMAIL ?? "";
const PROFISSIONAL_SENHA = process.env.LIDA_PROFISSIONAL_SENHA ?? "";

async function preencherEntrada(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

async function entrar(page: Page, email: string, senha: string) {
  await preencherEntrada(page, email, senha);
  await expect(page).toHaveURL(/\/inicio$/);
}

async function desativar(page: Page, nome: string) {
  await page.getByRole("button", { name: `Ações de ${nome}` }).click();
  await page.getByRole("menuitem", { name: "Desativar acesso" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Desativar acesso" }).click();
  await expect(page.getByRole("row").filter({ hasText: nome })).toContainText("Inativo");
}

// Contexto novo do navegador: a pessoa que tenta entrar não é o gestor logado.
async function comoOutraPessoa(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL });
  return { context, page: await context.newPage() };
}

test("AC-13.1 — Pessoa desativada não entra", async ({ page, browser, baseURL }) => {
  // Dado que Larissa está ativa no time
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await page.goto("/time");
  const linha = page.getByRole("row").filter({ hasText: PROFISSIONAL_NOME });
  await expect(linha).toContainText("Ativo");
  // Quando desativo Larissa
  await desativar(page, PROFISSIONAL_NOME);
  // Então Larissa aparece como inativa na lista do time
  await expect(linha).toContainText("Inativo");
  // E ao tentar entrar Larissa vê a mensagem de que o acesso foi desativado
  const { context, page: outra } = await comoOutraPessoa(browser, baseURL);
  await preencherEntrada(outra, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
  await expect(outra.getByRole("alert").filter({ hasText: "Acesso desativado" })).toBeVisible();
  await expect(outra).toHaveURL(/\/entrar$/);
  await context.close();
});

test("AC-13.2 — Reativa uma pessoa", async ({ page, browser, baseURL }) => {
  // Dado que Larissa está inativa
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await page.goto("/time");
  await desativar(page, PROFISSIONAL_NOME);
  // Quando reativo Larissa
  await page.getByRole("button", { name: `Ações de ${PROFISSIONAL_NOME}` }).click();
  await page.getByRole("menuitem", { name: "Reativar acesso" }).click();
  const linha = page.getByRole("row").filter({ hasText: PROFISSIONAL_NOME });
  await expect(linha).toContainText("Ativo");
  await expect(linha).not.toContainText("Inativo");
  // Então Larissa consegue entrar no Lida de novo
  const { context, page: outra } = await comoOutraPessoa(browser, baseURL);
  await preencherEntrada(outra, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
  await expect(outra).toHaveURL(/\/inicio$/);
  await context.close();
});

test("AC-13.3 — Gestor não se desativa", async ({ page }) => {
  // Dado que sou o único gestor ativo
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  // Quando abro as opções da minha própria pessoa no time
  await page.goto("/time");
  await expect(page.getByRole("row").filter({ hasText: "Bruno Carvalho" })).toBeVisible();
  // Então não vejo a opção de desativar
  await expect(page.getByRole("button", { name: "Ações de Bruno Carvalho" })).toHaveCount(0);
});
