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

async function cadastrar(page: Page, nome: string, botao: string) {
  await page.getByLabel("Nome do cliente").fill(nome);
  await page.getByRole("button", { name: botao, exact: true }).click();
}

test("AC-14.1 — Cadastra um cliente", async ({ page }) => {
  // Dado que sou gestor
  await entrarComoGestor(page);
  await page.goto("/clientes");
  // Quando cadastro o cliente Acme
  await cadastrar(page, "Acme", "Cadastrar o primeiro cliente");
  // Então Acme aparece na lista de clientes
  await expect(page.getByRole("status").filter({ hasText: "Cliente Acme cadastrado." })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Acme" })).toHaveCount(1);
});

test("AC-14.2 — Nome repetido", async ({ page }) => {
  // Dado que o cliente Acme já existe
  await entrarComoGestor(page);
  await page.goto("/clientes");
  await cadastrar(page, "Acme", "Cadastrar o primeiro cliente");
  await expect(page.getByRole("row").filter({ hasText: "Acme" })).toHaveCount(1);
  // Quando tento cadastrar outro cliente chamado Acme
  await cadastrar(page, "  acme ", "Cadastrar cliente");
  // Então vejo a mensagem de que já existe um cliente com esse nome
  await expect(page.getByRole("alert").filter({ hasText: "Já existe um cliente chamado Acme" })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Acme" })).toHaveCount(1);
});

test("AC-14.3 — Nenhum cliente", async ({ page }) => {
  // Dado que não há clientes cadastrados
  await entrarComoGestor(page);
  // Quando abro a lista de clientes
  await page.goto("/clientes");
  // Então vejo a mensagem de que ainda não há clientes
  await expect(page.getByText("Ainda não há clientes")).toBeVisible();
  // E vejo a opção de cadastrar o primeiro
  await expect(page.getByRole("button", { name: "Cadastrar o primeiro cliente" })).toBeVisible();
});
