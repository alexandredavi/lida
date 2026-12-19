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

async function abrirValorHoraDeLarissaNoPortal(page: Page) {
  await page.goto("/projetos");
  await page.getByLabel("Nome do projeto").fill("Portal");
  await page.getByRole("button", { name: /^Cadastrar (o primeiro )?projeto$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Portal" })).toBeVisible();
  await page.getByRole("link", { name: "Portal", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Portal" })).toBeVisible();
  await page.getByRole("combobox", { name: "Pessoa" }).click();
  await page.getByRole("option", { name: new RegExp(PROFISSIONAL_NOME) }).click();
  await page.getByRole("button", { name: /^Alocar (no projeto|a primeira pessoa)$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: `${PROFISSIONAL_NOME} agora está em Portal` })).toBeVisible();
  await page.getByRole("link", { name: PROFISSIONAL_NOME }).click();
  await expect(page.getByRole("heading", { level: 1, name: PROFISSIONAL_NOME })).toBeVisible();
}

async function registrarValorPago(page: Page, valor: string, data: string) {
  await page.getByLabel("Valor pago por hora").fill(valor);
  await page.getByLabel("A partir de").fill(data);
  await page.getByRole("button", { name: /^(Definir valor hora|Registrar valor)$/ }).click();
}

test("AC-19.1 — Registra reajuste", async ({ page }) => {
  // Dado que Ana tem valor pago de R$ 80,00 no Portal desde 01/12/2026
  await entrarComoGestor(page);
  await abrirValorHoraDeLarissaNoPortal(page);
  await registrarValorPago(page, "80,00", "01/12/2026");
  await expect(page.getByRole("status").filter({ hasText: "Registrado: valor pago de R$ 80,00 a partir de 01/12/2026" })).toBeVisible();
  // Quando registro valor pago de R$ 90,00 a partir de 01/02/2027
  await registrarValorPago(page, "90,00", "01/02/2027");
  await expect(page.getByRole("status").filter({ hasText: "Registrado: valor pago de R$ 90,00 a partir de 01/02/2027" })).toBeVisible();
  // Então o histórico mostra R$ 80,00 de 01/12/2026 a 31/01/2027
  const historico = page.getByRole("table", { name: /^Histórico de valores de / });
  await expect(historico.getByRole("row").filter({ hasText: "R$ 80,00" })).toContainText("01/12/2026 a 31/01/2027");
  // E mostra R$ 90,00 a partir de 01/02/2027
  await expect(historico.getByRole("row").filter({ hasText: "R$ 90,00" })).toContainText("a partir de 01/02/2027");
});

test("AC-19.2 — Mesma data em conflito", async ({ page }) => {
  // Dado que Ana tem valor pago no Portal a partir de 01/02/2027
  await entrarComoGestor(page);
  await abrirValorHoraDeLarissaNoPortal(page);
  await registrarValorPago(page, "80,00", "01/02/2027");
  await expect(page.getByRole("status").filter({ hasText: "Registrado: valor pago de R$ 80,00 a partir de 01/02/2027" })).toBeVisible();
  // Quando tento registrar outro valor pago para Ana no Portal a partir de 01/02/2027
  await registrarValorPago(page, "85,00", "01/02/2027");
  // Então vejo a mensagem de que já existe valor pago vigente nessa data
  await expect(page.getByRole("alert").filter({ hasText: "Já existe valor pago vigente a partir de 01/02/2027" })).toBeVisible();
  const historico = page.getByRole("table", { name: /^Histórico de valores de / });
  await expect(historico.getByRole("row").filter({ hasText: "01/02/2027" })).toHaveCount(1);
});
