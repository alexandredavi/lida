// Modo protótipo: fora da produção (preview da Vercel e o app local), uma tela interna aberta com ?estado=
// mostra a simulação do protótipo sem login, com uma pessoa simulada no cabeçalho. Sem ?estado=, ou em
// produção, o login continua obrigatório.
// O proxy (src/proxy.ts) apaga o cabeçalho abaixo de toda requisição que chega e só o põe de volta nesse caso.
// O layout (src/app/(app)/layout.tsx) só confia nele com o modo permitido.
// As telas simuladas usam só mocks; uma server action chamada daqui continua exigindo sessão.
import type { Pessoa } from "@/lib/types/acesso";

export const CABECALHO_PROTOTIPO = "x-lida-prototipo";

export const PESSOA_DO_PROTOTIPO: Pessoa = {
  id: "p-bruno",
  nome: "Bruno Carvalho",
  email: "bruno.carvalho@estudiopaineira.com.br",
  papel: "gestor",
};

export function prototipoSemLoginPermitido(): boolean {
  return process.env.VERCEL_ENV !== "production";
}
