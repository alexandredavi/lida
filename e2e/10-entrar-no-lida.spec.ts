import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno)
import type { Page } from "@playwright/test";

// Os dados do gestor vêm do playwright.config.ts (só para o teste), os mesmos que o reset usa.
const EMAIL = process.env.LIDA_GESTOR_EMAIL ?? "";
const SENHA = process.env.LIDA_GESTOR_SENHA ?? "";

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

test("AC-10.1 — Entra com credenciais válidas", async ({ page }) => {
  // Dado que sou o gestor Bruno com conta ativa no Lida
  expect(EMAIL).not.toBe("");
  // Quando entro com o meu e-mail e a minha senha
  await entrar(page, EMAIL, SENHA);
  // Então vejo a página inicial do Lida
  await expect(page).toHaveURL(/\/inicio$/);
  // E vejo o meu nome no topo da página
  await expect(page.getByRole("banner")).toContainText("Bruno Carvalho");
});

test("AC-10.2 — Credenciais inválidas não entram", async ({ page }) => {
  // Dado que estou na tela de entrada
  // Quando informo uma senha errada
  await entrar(page, EMAIL, "senha-errada-do-teste");
  // Então vejo a mensagem de que e-mail ou senha estão incorretos
  // (filtra pelo texto: o Next também tem um role="alert", o anunciador de rota)
  await expect(page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos" })).toBeVisible();
  // E continuo na tela de entrada
  await expect(page).toHaveURL(/\/entrar$/);
});

test("AC-10.3 — Página interna exige entrada", async ({ page }) => {
  // Dado que não entrei no Lida (contexto novo do navegador, sem cookie)
  // Quando abro o endereço de uma página interna
  await page.goto("/inicio");
  // Então sou levado para a tela de entrada
  await expect(page).toHaveURL(/\/entrar$/);
});

test("AC-10.4 — Sai do Lida", async ({ page }) => {
  // Dado que entrei no Lida
  await entrar(page, EMAIL, SENHA);
  await expect(page).toHaveURL(/\/inicio$/);
  // Quando escolho sair
  await page.getByRole("button", { name: "Sair" }).click();
  // Então volto para a tela de entrada
  await expect(page).toHaveURL(/\/entrar$/);
  // E ao voltar para a página anterior continuo na tela de entrada
  await page.goBack();
  await expect(page).toHaveURL(/\/entrar$/);
});
