import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno e a profissional Larissa)
import type { Page } from "@playwright/test";

const GESTOR_EMAIL = process.env.LIDA_GESTOR_EMAIL ?? "";
const GESTOR_SENHA = process.env.LIDA_GESTOR_SENHA ?? "";
const PROFISSIONAL_NOME = process.env.LIDA_PROFISSIONAL_NOME ?? "";

async function entrarComoGestor(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(GESTOR_EMAIL);
  await page.getByLabel("Senha").fill(GESTOR_SENHA);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio$/);
}

async function cadastrarEAbrirPortal(page: Page) {
  await page.goto("/projetos");
  await page.getByLabel("Nome do projeto").fill("Portal");
  await page.getByRole("button", { name: /^Cadastrar (o primeiro )?projeto$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Portal" })).toBeVisible();
  await page.getByRole("link", { name: "Portal", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Portal" })).toBeVisible();
}

async function alocarLarissa(page: Page) {
  await page.getByRole("combobox", { name: "Pessoa" }).click();
  await page.getByRole("option", { name: new RegExp(PROFISSIONAL_NOME) }).click();
  await page.getByRole("button", { name: /^Alocar (no projeto|a primeira pessoa)$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: `${PROFISSIONAL_NOME} agora está em Portal` })).toBeVisible();
}

test("AC-16.1 — Aloca profissional", async ({ page }) => {
  // Dado que Larissa é profissional ativa e o projeto Portal existe
  await entrarComoGestor(page);
  await cadastrarEAbrirPortal(page);
  // Quando aloco Larissa no projeto Portal
  await alocarLarissa(page);
  // Então Larissa aparece entre as pessoas do projeto Portal
  await expect(page.getByRole("table", { name: "Pessoas em Portal" }).getByRole("row").filter({ hasText: PROFISSIONAL_NOME })).toHaveCount(1);
});

test("AC-16.2 — Remove alocação", async ({ page }) => {
  // Dado que Larissa está alocada no projeto Portal
  await entrarComoGestor(page);
  await cadastrarEAbrirPortal(page);
  await alocarLarissa(page);
  const linha = page.getByRole("table", { name: "Pessoas em Portal" }).getByRole("row").filter({ hasText: PROFISSIONAL_NOME });
  await expect(linha).toHaveCount(1);
  // Quando removo Larissa do projeto Portal
  await linha.getByRole("button", { name: "Remover" }).click();
  // Então Larissa não aparece mais entre as pessoas do projeto Portal
  await expect(page.getByRole("status").filter({ hasText: `${PROFISSIONAL_NOME} saiu de Portal` })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: PROFISSIONAL_NOME })).toHaveCount(0);
});

test("AC-16.3 — Pessoa inativa não é alocada", async ({ page }) => {
  // Dado que Larissa está inativa
  await entrarComoGestor(page);
  await page.goto("/time");
  await page.getByRole("button", { name: `Ações de ${PROFISSIONAL_NOME}` }).click();
  await page.getByRole("menuitem", { name: "Desativar acesso" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Desativar acesso" }).click();
  await expect(page.getByRole("row").filter({ hasText: PROFISSIONAL_NOME })).toContainText("Inativo");
  await cadastrarEAbrirPortal(page);
  // Quando escolho quem alocar no projeto Portal
  await page.getByRole("combobox", { name: "Pessoa" }).click();
  // Então Larissa não aparece entre as opções
  const lista = page.getByRole("listbox");
  await expect(lista).toBeVisible();
  await expect(lista).not.toContainText(PROFISSIONAL_NOME);
});
