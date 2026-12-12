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

// O cliente Acme com o projeto Portal ativo, cadastrados pela UI.
async function cadastrarAcmeComPortal(page: Page) {
  await page.goto("/clientes");
  await page.getByLabel("Nome do cliente").fill("Acme");
  await page.getByRole("button", { name: "Cadastrar o primeiro cliente", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Cliente Acme cadastrado." })).toBeVisible();
  await page.getByRole("link", { name: "Acme", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Acme" })).toBeVisible();
  await page.getByLabel("Nome do projeto").fill("Portal");
  await page.getByRole("button", { name: /^Cadastrar (o primeiro )?projeto$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Projeto Portal cadastrado." })).toBeVisible();
}

async function arquivarPortalPeloMenu(page: Page) {
  await page.goto("/projetos");
  await page.getByRole("button", { name: "Ações de Portal" }).click();
  await page.getByRole("menuitem", { name: "Arquivar projeto" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Portal foi arquivado." })).toBeVisible();
}

test("AC-17.1 — Arquiva projeto", async ({ page }) => {
  // Dado que o projeto Portal está ativo
  await entrarComoGestor(page);
  await cadastrarAcmeComPortal(page);
  // Quando arquivo o projeto Portal
  await arquivarPortalPeloMenu(page);
  // Então Portal some da lista de projetos ativos
  await expect(page.getByRole("tab", { name: /^Ativos/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("row").filter({ hasText: "Portal" })).toHaveCount(0);
  // E Portal aparece no filtro de arquivados
  await page.getByRole("tab", { name: /^Arquivados/ }).click();
  await expect(page.getByRole("table", { name: "Projetos arquivados" }).getByRole("row").filter({ hasText: "Portal" })).toHaveCount(1);
});

test("AC-17.2 — Arquivar cliente arquiva os projetos", async ({ page }) => {
  // Dado que o cliente Acme tem o projeto Portal ativo
  await entrarComoGestor(page);
  await cadastrarAcmeComPortal(page);
  // Quando arquivo o cliente Acme
  await page.goto("/clientes");
  await page.getByRole("button", { name: "Ações de Acme" }).click();
  await page.getByRole("menuitem", { name: "Arquivar cliente" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Arquivar cliente/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Acme foi arquivado com 1 projeto." })).toBeVisible();
  // Então Acme e Portal aparecem como arquivados
  await page.getByRole("tab", { name: /^Arquivados/ }).click();
  const acme = page.getByRole("table", { name: "Clientes arquivados" }).getByRole("row").filter({ hasText: "Acme" });
  await expect(acme).toHaveCount(1);
  await expect(acme).toContainText("Arquivado com Portal");
  await page.goto("/projetos?filtro=arquivados");
  const portal = page.getByRole("table", { name: "Projetos arquivados" }).getByRole("row").filter({ hasText: "Portal" });
  await expect(portal).toHaveCount(1);
  await expect(portal).toContainText("arquivado com o cliente");
});

test("AC-17.3 — Desarquiva", async ({ page }) => {
  // Dado que o projeto Portal está arquivado
  await entrarComoGestor(page);
  await cadastrarAcmeComPortal(page);
  await arquivarPortalPeloMenu(page);
  // Quando desarquivo o projeto Portal
  await page.goto("/projetos?filtro=arquivados");
  await page.getByRole("button", { name: "Desarquivar Portal" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Portal voltou para os projetos ativos." })).toBeVisible();
  // Então Portal volta para a lista de projetos ativos
  await page.getByRole("tab", { name: /^Ativos/ }).click();
  await expect(page.getByRole("rowgroup", { name: "Projetos de Acme" }).getByRole("row").filter({ hasText: "Portal" })).toHaveCount(1);
});
