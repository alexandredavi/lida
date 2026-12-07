import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno)
import type { Page } from "@playwright/test";

const GESTOR_EMAIL = process.env.LIDA_GESTOR_EMAIL ?? "";
const GESTOR_SENHA = process.env.LIDA_GESTOR_SENHA ?? "";

async function entrarComoGestor(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(GESTOR_EMAIL);
  await page.getByLabel("Senha").fill(GESTOR_SENHA);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio$/);
}

async function cadastrarClienteAcme(page: Page) {
  await page.goto("/clientes");
  await page.getByLabel("Nome do cliente").fill("Acme");
  await page.getByRole("button", { name: "Cadastrar o primeiro cliente", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Cliente Acme cadastrado." })).toBeVisible();
}

async function abrirClienteAcme(page: Page) {
  await page.getByRole("link", { name: "Acme", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Acme" })).toBeVisible();
}

test("AC-15.1 — Cadastra projeto no cliente", async ({ page }) => {
  // Dado que o cliente Acme existe
  await entrarComoGestor(page);
  await cadastrarClienteAcme(page);
  await abrirClienteAcme(page);
  // Quando cadastro o projeto Portal no cliente Acme
  await page.getByLabel("Nome do projeto").fill("Portal");
  await page.getByRole("button", { name: /^Cadastrar (o primeiro )?projeto$/ }).click();
  // Então Portal aparece na lista de projetos de Acme
  await expect(page.getByRole("status").filter({ hasText: "Projeto Portal cadastrado." })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Portal" })).toHaveCount(1);
});

test("AC-15.2 — Projeto sem cliente é interno", async ({ page }) => {
  // Dado que estou cadastrando um projeto
  await entrarComoGestor(page);
  await page.goto("/projetos");
  // Quando salvo o projeto Treinamento sem escolher o cliente
  await page.getByLabel("Nome do projeto").fill("Treinamento");
  await page.getByRole("button", { name: /^Cadastrar (o primeiro )?projeto$/ }).click();
  // Então Treinamento aparece na lista de projetos internos
  await expect(page.getByRole("status").filter({ hasText: "Projeto Treinamento cadastrado como projeto interno." })).toBeVisible();
  await expect(page.getByRole("rowgroup", { name: "Projetos internos" }).getByRole("row").filter({ hasText: "Treinamento" })).toHaveCount(1);
});

test("AC-15.3 — Cliente sem projetos", async ({ page }) => {
  // Dado que o cliente Acme não tem projetos
  await entrarComoGestor(page);
  await cadastrarClienteAcme(page);
  // Quando abro o cliente Acme
  await abrirClienteAcme(page);
  // Então vejo a mensagem de que Acme ainda não tem projetos
  await expect(page.getByText("Acme ainda não tem projetos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cadastrar o primeiro projeto" })).toBeVisible();
});
