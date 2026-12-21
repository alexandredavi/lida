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

// O gestor cadastra Acme e Portal e aloca Larissa; ela entra num segundo contexto e abre /horas.
async function larissaAlocadaEmHoras(page: Page, browser: import("@playwright/test").Browser, baseURL: string | undefined) {
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await cadastrarAcmeComPortal(page);
  await alocarLarissa(page);
  const contexto = await browser.newContext({ baseURL });
  const paginaDela = await contexto.newPage();
  await entrar(paginaDela, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
  await paginaDela.goto("/horas");
  // #21: a aba Timer abre por padrão; o lançamento manual fica na aba ao lado.
  await paginaDela.getByRole("tab", { name: "Lançar à mão" }).click();
  await expect(paginaDela.getByRole("form", { name: "Lançar horas" })).toBeVisible();
  return { contexto, paginaDela };
}

async function escolherPortal(page: Page) {
  const projeto = page.getByRole("combobox", { name: "Projeto" });
  // Com um só projeto, ele já vem escolhido.
  if (!/Portal/.test((await projeto.textContent()) ?? "")) {
    await projeto.click();
    await page.getByRole("option", { name: /Portal/ }).click();
  }
  await expect(projeto).toContainText("Portal");
}

test("AC-20.1 — Lança horas num projeto", async ({ page, browser, baseURL }) => {
  // Dado que estou alocada no projeto Portal
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL);
  try {
    // Quando lanço 2h30 em 02/12/2026 no Portal com a descrição Reunião de kickoff
    await escolherPortal(paginaDela);
    await paginaDela.getByLabel("Data").fill("02/12/2026");
    await paginaDela.getByLabel("Duração").fill("2h30");
    await paginaDela.getByLabel("O que você fez").fill("Reunião de kickoff");
    await paginaDela.getByRole("button", { name: "Lançar horas", exact: true }).click();
    // Então o apontamento aparece na minha lista de 02/12/2026 com 2h30
    await expect(paginaDela.getByRole("status").filter({ hasText: "2h30 lançadas em Portal, 02/12/2026." })).toBeVisible();
    const dia = paginaDela.getByRole("rowgroup", { name: "Horas de 02/12/2026" });
    await expect(dia.getByRole("row").filter({ hasText: "Reunião de kickoff" })).toContainText("2h30");
  } finally {
    await contexto.close();
  }
});

test("AC-20.2 — Marca como não faturável", async ({ page, browser, baseURL }) => {
  // Dado que estou lançando horas no Portal
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL);
  try {
    await escolherPortal(paginaDela);
    await paginaDela.getByLabel("Data").fill("02/12/2026");
    await paginaDela.getByLabel("Duração").fill("1h");
    await paginaDela.getByLabel("O que você fez").fill("Reunião interna");
    // Quando marco o apontamento como não faturável e salvo
    await paginaDela.getByRole("checkbox", { name: /Não faturável/ }).click();
    await paginaDela.getByRole("button", { name: "Lançar horas", exact: true }).click();
    // Então o apontamento aparece com a marca de não faturável
    const dia = paginaDela.getByRole("rowgroup", { name: "Horas de 02/12/2026" });
    await expect(dia.getByRole("row").filter({ hasText: "Reunião interna" })).toContainText("Não faturável");
  } finally {
    await contexto.close();
  }
});

test("AC-20.3 — Campos obrigatórios", async ({ page, browser, baseURL }) => {
  // Dado que estou lançando horas
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL);
  try {
    await escolherPortal(paginaDela);
    // Quando tento salvar sem descrição ou com duração zero
    await paginaDela.getByLabel("Duração").fill("0");
    await paginaDela.getByRole("button", { name: "Lançar horas", exact: true }).click();
    // Então vejo o que falta preencher
    await expect(paginaDela.getByRole("alert").filter({ hasText: "A duração precisa ser maior que zero." })).toBeVisible();
    await expect(paginaDela.getByRole("alert").filter({ hasText: "Escreva o que você fez." })).toBeVisible();
    // E o apontamento não é salvo
    await expect(paginaDela.getByRole("table", { name: "Suas horas lançadas" })).toHaveCount(0);
    await expect(paginaDela.getByText("Nenhuma hora lançada ainda.")).toBeVisible();
  } finally {
    await contexto.close();
  }
});

test("AC-20.4 — Sem projetos alocados", async ({ page }) => {
  // Dado que não estou alocada em nenhum projeto ativo
  await entrar(page, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
  // Quando abro a tela de apontar horas
  await page.goto("/horas");
  // Então vejo a mensagem de que preciso ser alocada num projeto pelo gestor
  await expect(page.getByText("Você ainda não está em nenhum projeto")).toBeVisible();
  await expect(page.getByText(/peça ao gestor para alocar você num projeto ativo/)).toBeVisible();
  await expect(page.getByRole("form", { name: "Lançar horas" })).toHaveCount(0);
});
