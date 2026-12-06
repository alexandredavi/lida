import { defineConfig, devices } from "@playwright/test";

// Testes de aceite: um teste por critério, com o ID AC-<issue>.<n> no título (rastreabilidade).
// Sem E2E_BASE_URL: sobe o app local com banco em memória e a rota de reset (E2E=1).
// Com E2E_BASE_URL (ex.: preview da Vercel, F4): testa a URL informada.
const PORT = 3100;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

// #10: o gestor que o reset recria e as variáveis do login, só para o teste (nunca de produção).
// Ficam em process.env para o servidor do teste e para os próprios testes lerem.
process.env.LIDA_GESTOR_NOME ??= "Bruno Carvalho";
process.env.LIDA_GESTOR_EMAIL ??= "bruno.carvalho@estudiopaineira.com.br";
process.env.LIDA_GESTOR_SENHA ??= "senha-so-do-teste-e2e";
// #11: a profissional que o reset recria (AC-11.3) e o e-mail em modo log (nada sai do teste).
process.env.LIDA_PROFISSIONAL_NOME ??= "Larissa Nogueira";
process.env.LIDA_PROFISSIONAL_EMAIL ??= "larissa.nogueira@estudiopaineira.com.br";
process.env.LIDA_PROFISSIONAL_SENHA ??= "senha-da-larissa-so-do-teste-e2e";
// #12: o convite que o reset cria com ?convite=valido | expirado, com token fixo para o teste abrir o link.
process.env.LIDA_CONVITE_TOKEN ??= "token-fixo-so-do-teste-e2e-convite-0001";
process.env.LIDA_CONVITE_NOME ??= "Renata Okabe";
process.env.LIDA_CONVITE_EMAIL ??= "renata.okabe@estudiopaineira.com.br";
process.env.EMAIL_TRANSPORTE ??= "log";
process.env.BETTER_AUTH_SECRET ??= "segredo-so-do-teste-e2e-nao-usar-em-producao";
process.env.BETTER_AUTH_URL ??= baseURL;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false, // um banco só no servidor: testes em série
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL, locale: "pt-BR", timezoneId: "America/Sao_Paulo", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: process.env.CI ? `npm run start -- -p ${PORT}` : `npm run dev -- -p ${PORT}`,
        url: baseURL,
        env: { E2E: "1" },
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
