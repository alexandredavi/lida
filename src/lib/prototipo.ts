// Modo protótipo: fora da produção (preview da Vercel e o app local), uma tela interna aberta com ?estado=
// mostra a simulação do protótipo sem login, com uma pessoa simulada no cabeçalho. Sem ?estado=, ou em
// produção, o login continua obrigatório.
// O proxy (src/proxy.ts) apaga o cabeçalho abaixo de toda requisição que chega e só o põe de volta nesse caso.
// O layout (src/app/(app)/layout.tsx) só confia nele com o modo permitido.
// As telas simuladas usam só mocks; uma server action chamada daqui continua exigindo sessão.
import type { Pessoa } from "@/lib/types/acesso";

export const CABECALHO_PROTOTIPO = "x-lida-prototipo";
// #18 (AC-18.4): com ?como=profissional junto do ?estado=, a simulação mostra a tela como a profissional abaixo.
// O proxy apaga este cabeçalho vindo do navegador e só o põe quando também põe o de cima.
export const CABECALHO_COMO_PROTOTIPO = "x-lida-prototipo-como";

export const PESSOA_DO_PROTOTIPO: Pessoa = {
  id: "p-bruno",
  nome: "Bruno Carvalho",
  email: "bruno.carvalho@estudiopaineira.com.br",
  papel: "gestor",
};

// A profissional da simulação: está alocada no Portal de pedidos (src/lib/mocks/alocacoes.ts).
export const PROFISSIONAL_DO_PROTOTIPO: Pessoa = {
  id: "m-juliana-toledo",
  nome: "Juliana Toledo",
  email: "juliana.toledo@estudiopaineira.com.br",
  papel: "profissional",
};

// ?como=profissional → a profissional; qualquer outro valor (ou nenhum) → o gestor.
export function comoNoPrototipo(valor: string | string[] | null | undefined): "gestor" | "profissional" {
  return valor === "profissional" ? "profissional" : "gestor";
}

export function prototipoSemLoginPermitido(): boolean {
  return process.env.VERCEL_ENV !== "production";
}
