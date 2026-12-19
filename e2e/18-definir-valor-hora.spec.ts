import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno e a profissional Larissa)
import type { Page } from "@playwright/test";

const GESTOR_EMAIL = process.env.LIDA_GESTOR_EMAIL ?? "";
const GESTOR_SENHA = process.env.LIDA_GESTOR_SENHA ?? "";
const PROFISSIONAL_NOME = process.env.LIDA_PROFISSIONAL_NOME ?? "";
const PROFISSIONAL_EMAIL = process.env.LIDA_PROFISSIONAL_EMAIL ?? "";
const PROFISSIONAL_SENHA = process.env.LIDA_PROFISSIONAL_SENHA ?? "";

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio$/);
}

// O cliente Acme com o projeto Portal, cadastrados pela UI; termina na página do projeto Portal.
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
  await page.getByRole("link", { name: "Portal", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Portal" })).toBeVisible();
}

async function alocarLarissa(page: Page) {
  await page.getByRole("combobox", { name: "Pessoa" }).click();
  await page.getByRole("option", { name: new RegExp(PROFISSIONAL_NOME) }).click();
  await page.getByRole("button", { name: /^Alocar (no projeto|a primeira pessoa)$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: `${PROFISSIONAL_NOME} agora está em Portal` })).toBeVisible();
}

async function abrirPaginaDeValorDaLarissa(page: Page) {
  await page
    .getByRole("table", { name: "Pessoas em Portal" })
    .getByRole("link", { name: PROFISSIONAL_NOME })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: PROFISSIONAL_NOME })).toBeVisible();
}

test("AC-18.1 — Define os dois valores", async ({ page }) => {
  // Dado que Larissa está alocada no projeto Portal
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await cadastrarAcmeComPortal(page);
  await alocarLarissa(page);
  // Quando defino para Larissa no Portal o valor pago de R$ 80,00 e o valor cobrado de R$ 150,00 a partir de 01/12/2026
  await abrirPaginaDeValorDaLarissa(page);
  await page.getByLabel("Valor pago por hora").fill("80,00");
  await page.getByLabel("Valor cobrado por hora").fill("150,00");
  await page.getByLabel("A partir de").fill("01/12/2026");
  await page.getByRole("button", { name: "Definir valor hora" }).click();
  // Então vejo os dois valores desde 01/12/2026
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Registrado: valor pago de R$ 80,00 e valor cobrado de R$ 150,00 a partir de 01/12/2026" }),
  ).toBeVisible();
  const historico = page.getByRole("table", { name: `Histórico de valores de ${PROFISSIONAL_NOME} em Portal` });
  await expect(historico.getByRole("row").filter({ hasText: "R$ 80,00" })).toContainText("01/12/2026");
  await expect(historico.getByRole("row").filter({ hasText: "R$ 150,00" })).toContainText("01/12/2026");
});

test("AC-18.2 — Valor inválido", async ({ page }) => {
  // Dado que estou definindo o valor hora de Larissa no Portal
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await cadastrarAcmeComPortal(page);
  await alocarLarissa(page);
  await abrirPaginaDeValorDaLarissa(page);
  // Quando informo o valor pago de R$ 0,00
  await page.getByLabel("Valor pago por hora").fill("0,00");
  await page.getByRole("button", { name: "Definir valor hora" }).click();
  // Então vejo a mensagem de que o valor precisa ser maior que zero
  await expect(page.getByRole("alert").filter({ hasText: "O valor pago precisa ser maior que zero." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Em vigor hoje" })).toContainText("Sem valor pago");
});

test("AC-18.3 — Sem valor definido", async ({ page }) => {
  // Dado que Larissa está alocada no Portal sem valores definidos
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await cadastrarAcmeComPortal(page);
  await alocarLarissa(page);
  // Quando abro as pessoas do projeto Portal
  const tabela = page.getByRole("table", { name: "Pessoas em Portal" });
  // Então vejo Larissa marcada como sem valor hora
  await expect(tabela.getByRole("row").filter({ hasText: PROFISSIONAL_NOME })).toContainText("Sem valor hora");
});

test("AC-18.4 — Profissional não vê valores", async ({ page, browser, baseURL }) => {
  // Dado que Larissa está alocada no Portal com valor definido pelo gestor
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await cadastrarAcmeComPortal(page);
  await alocarLarissa(page);
  const urlDoProjeto = new URL(page.url()).pathname;
  const hrefDaPessoa = await page
    .getByRole("table", { name: "Pessoas em Portal" })
    .getByRole("link", { name: PROFISSIONAL_NOME })
    .getAttribute("href");
  expect(hrefDaPessoa).toBeTruthy();
  await abrirPaginaDeValorDaLarissa(page);
  await page.getByLabel("Valor pago por hora").fill("80,00");
  await page.getByLabel("Valor cobrado por hora").fill("150,00");
  await page.getByLabel("A partir de").fill("01/12/2026");
  await page.getByRole("button", { name: "Definir valor hora" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Registrado:" })).toBeVisible();

  // Quando entro como profissional e abro o projeto Portal
  const contexto = await browser.newContext({ baseURL });
  try {
    const paginaDela = await contexto.newPage();
    await entrar(paginaDela, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
    await paginaDela.goto("/projetos");
    await paginaDela.getByRole("link", { name: "Portal", exact: true }).click();
    await expect(paginaDela).toHaveURL(new RegExp(`${urlDoProjeto}$`));
    const tabela = paginaDela.getByRole("table", { name: "Pessoas em Portal" });
    await expect(tabela).toBeVisible();
    // Então não vejo valores hora de ninguém
    await expect(tabela).not.toContainText("Pago/h");
    await expect(tabela).not.toContainText("Cobrado/h");
    await expect(tabela).not.toContainText("R$ 80,00");
    await expect(tabela).not.toContainText("Sem valor hora");
    // A página de valor hora é o 404 do Next (o status HTTP já saiu em 200 por causa do streaming do Suspense).
    await paginaDela.goto(hrefDaPessoa!);
    await expect(paginaDela.getByText("This page could not be found.")).toBeVisible();
    await expect(paginaDela.getByText("R$ 80,00")).toHaveCount(0);
    await expect(paginaDela.getByText("R$ 150,00")).toHaveCount(0);
  } finally {
    await contexto.close();
  }
});
