import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno e a profissional Larissa)
import type { APIRequestContext, Page } from "@playwright/test";

// Os dados vêm do playwright.config.ts (só para o teste), os mesmos que o reset usa.
const TOKEN = process.env.LIDA_CONVITE_TOKEN ?? "";
const NOME = process.env.LIDA_CONVITE_NOME ?? "";
const EMAIL = process.env.LIDA_CONVITE_EMAIL ?? "";
const SENHA_NOVA = "senha-nova-da-renata-e2e";

// Prepara o "Dado": o reset recria o banco com o convite de LIDA_CONVITE_* (valido ou expirado).
async function prepararConvite(request: APIRequestContext, tipo: "valido" | "expirado") {
  const r = await request.post(`/api/e2e/reset?convite=${tipo}`);
  expect(r.ok()).toBe(true);
}

async function criarSenha(page: Page, senha: string, confirmacao: string = senha) {
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByLabel("Repita a senha").fill(confirmacao);
  await page.getByRole("button", { name: "Criar senha e entrar" }).click();
}

test("AC-12.1 — Aceita convite válido", async ({ page, request }) => {
  // Dado que recebi um convite válido do Lida
  await prepararConvite(request, "valido");
  // Quando abro o link do convite e crio a minha senha
  await page.goto(`/convite/${TOKEN}`);
  await criarSenha(page, SENHA_NOVA);
  // Então entro no Lida
  await expect(page).toHaveURL(/\/inicio$/);
  // E apareço como ativo na lista do time
  await page.goto("/time");
  const linha = page.getByRole("row").filter({ hasText: NOME });
  await expect(linha).toContainText("Ativo");
  await expect(linha).not.toContainText("Convite pendente");
});

test("AC-12.2 — Convite expirado ou já usado", async ({ page, request }) => {
  // Dado que o meu convite expirou
  await prepararConvite(request, "expirado");
  // Quando abro o link do convite
  await page.goto(`/convite/${TOKEN}`);
  // Então vejo a mensagem de que o convite não vale mais
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Este convite não vale mais");
  // E vejo a orientação de pedir um novo convite ao gestor
  await expect(page.getByText("Peça um novo convite ao gestor")).toBeVisible();

  // Convite já usado: aceito um convite válido e abro o mesmo link de novo
  await prepararConvite(request, "valido");
  await page.goto(`/convite/${TOKEN}`);
  await criarSenha(page, SENHA_NOVA);
  await expect(page).toHaveURL(/\/inicio$/);
  await page.context().clearCookies();
  await page.goto(`/convite/${TOKEN}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Este convite não vale mais");
  await expect(page.getByText("Peça um novo convite ao gestor")).toBeVisible();
});

test("AC-12.3 — Senha fraca", async ({ page, request }) => {
  // Dado que abri um convite válido
  await prepararConvite(request, "valido");
  await page.goto(`/convite/${TOKEN}`);
  // Quando tento criar uma senha com menos de 8 caracteres
  await criarSenha(page, "1234567");
  // Então vejo a mensagem com a regra de senha
  await expect(page.getByRole("alert").filter({ hasText: "A senha precisa ter pelo menos 8 caracteres." })).toBeVisible();
  await expect(page).toHaveURL(/\/convite\//);
  // E a conta não é criada
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Senha").fill("1234567");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("E-mail ou senha incorretos", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/entrar/);
});
