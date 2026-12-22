import { test, expect } from "./support"; // banco zerado antes de cada teste (o reset recria o gestor Bruno e a profissional Larissa)
import type { Browser, Page } from "@playwright/test";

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

// Na página do cliente Acme, cadastra o projeto, abre a página dele e aloca a Larissa.
async function cadastrarProjetoComLarissa(page: Page, projeto: string) {
  await page.getByLabel("Nome do projeto").fill(projeto);
  await page.getByRole("button", { name: /^Cadastrar (o primeiro )?projeto$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: `Projeto ${projeto} cadastrado.` })).toBeVisible();
  await page.getByRole("link", { name: projeto, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: projeto })).toBeVisible();
  await page.getByRole("combobox", { name: "Pessoa" }).click();
  await page.getByRole("option", { name: new RegExp(PROFISSIONAL_NOME) }).click();
  await page.getByRole("button", { name: /^Alocar (no projeto|a primeira pessoa)$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: `${PROFISSIONAL_NOME} agora está em ${projeto}` })).toBeVisible();
}

// O gestor cadastra o cliente Acme com os projetos pedidos e aloca a Larissa em todos; ela entra num segundo
// contexto do navegador e abre /horas (a aba Timer abre por padrão).
async function larissaAlocadaEmHoras(page: Page, browser: Browser, baseURL: string | undefined, projetos = ["Portal"]) {
  await entrar(page, GESTOR_EMAIL, GESTOR_SENHA);
  await page.goto("/clientes");
  await page.getByLabel("Nome do cliente").fill("Acme");
  await page.getByRole("button", { name: "Cadastrar o primeiro cliente", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Cliente Acme cadastrado." })).toBeVisible();
  for (const projeto of projetos) {
    await page.goto("/clientes");
    await page.getByRole("link", { name: "Acme", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Acme" })).toBeVisible();
    await cadastrarProjetoComLarissa(page, projeto);
  }
  const contexto = await browser.newContext({ baseURL });
  const paginaDela = await contexto.newPage();
  await entrar(paginaDela, PROFISSIONAL_EMAIL, PROFISSIONAL_SENHA);
  await paginaDela.goto("/horas");
  return { contexto, paginaDela };
}

function cartaoDoTimer(page: Page) {
  return page.locator('[aria-label="Timer"]');
}

// Inicia o timer no Portal pela aba Timer e espera o cartão mostrar que está rodando.
async function iniciarNoPortal(page: Page) {
  const cartao = cartaoDoTimer(page);
  const projeto = cartao.getByRole("combobox", { name: "Projeto" });
  // Com um só projeto, ele já vem escolhido.
  if (!/Portal/.test((await projeto.textContent()) ?? "")) {
    await projeto.click();
    await page.getByRole("option", { name: /^Portal/ }).click();
  }
  await expect(projeto).toContainText("Portal");
  await cartao.getByRole("button", { name: "Iniciar timer", exact: true }).click();
  await expect(cartao).toContainText("Rodando · Acme");
}

// O início do timer fica no servidor: a rota de teste recua o início, com a sessão da própria pessoa.
async function recuarTimer(page: Page, minutos: number) {
  const r = await page.request.post(`/api/e2e/timer?recuarMinutos=${minutos}`);
  expect(r.ok()).toBe(true);
}

function hojeEmSaoPaulo() {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

test("AC-21.1 — Inicia o timer", async ({ page, browser, baseURL }) => {
  // Dado que estou alocada no projeto Portal
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL);
  try {
    // Quando inicio o timer no Portal
    await iniciarNoPortal(paginaDela);
    // Então vejo o tempo correndo a partir de 00:00:00
    const cartao = cartaoDoTimer(paginaDela);
    await expect(cartao.getByText("Portal", { exact: true })).toBeVisible();
    const relogio = paginaDela.getByRole("timer", { name: "Tempo do timer" });
    await expect(relogio).toHaveText(/^00:00:0\d$/);
    await expect(relogio).not.toHaveText("00:00:00");
  } finally {
    await contexto.close();
  }
});

test("AC-21.2 — Para o timer e gera apontamento", async ({ page, browser, baseURL }) => {
  // Dado que o timer está rodando no Portal há 45 minutos
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL);
  try {
    await iniciarNoPortal(paginaDela);
    await recuarTimer(paginaDela, 45);
    await paginaDela.reload();
    const relogio = paginaDela.getByRole("timer", { name: "Tempo do timer" });
    await expect(relogio).toHaveText(/^00:45:\d\d$/);
    // Quando paro o timer e informo a descrição Ajuste no layout
    await paginaDela.getByLabel("O que você está fazendo").fill("Ajuste no layout");
    await paginaDela.getByRole("button", { name: "Parar timer", exact: true }).click();
    // Então um apontamento de 0h45 aparece na minha lista de hoje
    const hoje = hojeEmSaoPaulo();
    await expect(paginaDela.getByRole("status").filter({ hasText: "0h45 lançadas em Portal" })).toBeVisible();
    const dia = paginaDela.getByRole("rowgroup", { name: `Horas de ${hoje}` });
    await expect(dia.getByRole("row").filter({ hasText: "Ajuste no layout" })).toContainText("0h45");
  } finally {
    await contexto.close();
  }
});

test("AC-21.3 — Só um timer por vez", async ({ page, browser, baseURL }) => {
  // Dado que o timer está rodando no Portal
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL, ["Portal", "Loja"]);
  try {
    await iniciarNoPortal(paginaDela);
    const cartao = cartaoDoTimer(paginaDela);
    // Quando tento iniciar um timer em outro projeto
    await cartao.getByRole("combobox", { name: "Começar em outro projeto" }).click();
    await paginaDela.getByRole("option", { name: /^Loja/ }).click();
    await cartao.getByRole("button", { name: "Iniciar", exact: true }).click();
    // Então vejo o aviso de que já há um timer rodando no Portal
    await expect(cartao.getByRole("alert").filter({ hasText: "Já há um timer rodando em Portal" })).toBeVisible();
    // E o timer do Portal continua rodando
    await expect(cartao).toContainText("Rodando · Acme");
    await expect(cartao.getByText("Portal", { exact: true })).toBeVisible();
    const relogio = paginaDela.getByRole("timer", { name: "Tempo do timer" });
    const antes = await relogio.textContent();
    await expect(relogio).not.toHaveText(antes ?? "");
  } finally {
    await contexto.close();
  }
});

test("AC-21.4 — Timer continua após recarregar", async ({ page, browser, baseURL }) => {
  // Dado que o timer está rodando no Portal
  const { contexto, paginaDela } = await larissaAlocadaEmHoras(page, browser, baseURL);
  try {
    await iniciarNoPortal(paginaDela);
    await recuarTimer(paginaDela, 10);
    // Quando recarrego a página
    await paginaDela.reload();
    // Então o timer continua mostrando o tempo desde o início
    await expect(paginaDela.getByRole("timer", { name: "Tempo do timer" })).toHaveText(/^00:10:\d\d$/);
    await expect(cartaoDoTimer(paginaDela).getByText("Portal", { exact: true })).toBeVisible();
  } finally {
    await contexto.close();
  }
});
