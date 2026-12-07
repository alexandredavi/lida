"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { obterAuth, verificarSenha } from "@/lib/auth";
import { buscarContaParaEntrar, normalizarEmail } from "@/lib/domain/acesso";
import type { ResultadoAcao } from "@/lib/types/acesso";

export type MotivoEntrar = "credenciais-invalidas" | "servico" | "limite" | "desativado";
export type ResultadoEntrar = ResultadoAcao<MotivoEntrar>;

const FALHAS: Record<MotivoEntrar, ResultadoEntrar> = {
  "credenciais-invalidas": {
    ok: false,
    motivo: "credenciais-invalidas",
    erro: "E-mail ou senha incorretos. Confira os dois campos e tente de novo.",
  },
  servico: {
    ok: false,
    motivo: "servico",
    erro: "O Lida não respondeu. Seus dados estão seguros; tente de novo em alguns segundos.",
  },
  limite: { ok: false, motivo: "limite", erro: "Muitas tentativas. Espere um minuto e tente de novo." },
  desativado: {
    ok: false,
    motivo: "desativado",
    erro: "Acesso desativado. Fale com um gestor do seu time para voltar a entrar.",
  },
};

export async function entrar(_anterior: ResultadoEntrar | null, formData: FormData): Promise<ResultadoEntrar> {
  const email = normalizarEmail(String(formData.get("email") ?? ""));
  const senha = String(formData.get("senha") ?? "");
  if (!email || !senha) return FALHAS["credenciais-invalidas"];

  try {
    // Conta inexistente recebe a mesma mensagem de senha errada. Conta inativa só vê "desativado" depois
    // de a senha conferir: a tela não revela quem tem conta a quem não sabe a senha.
    const conta = await buscarContaParaEntrar(await getDb(), email);
    if (!conta) return FALHAS["credenciais-invalidas"];
    if (!conta.ativo) {
      return (await verificarSenha(senha, conta.senhaHash)) ? FALHAS.desativado : FALHAS["credenciais-invalidas"];
    }

    const auth = await obterAuth();
    await auth.api.signInEmail({ body: { email, password: senha }, headers: await headers() });
  } catch (erro) {
    const status = statusDoErro(erro);
    if (status === 429) return FALHAS.limite;
    if (status === 401 || status === 400) return FALHAS["credenciais-invalidas"];
    console.error("Falha ao entrar no Lida", erro);
    return FALHAS.servico;
  }

  redirect("/inicio");
}

// O erro da biblioteca (APIError) pode vir de outra cópia da classe, então `instanceof` falha:
// lê o status HTTP pelo campo `statusCode`.
function statusDoErro(erro: unknown): number | null {
  if (erro && typeof erro === "object" && "statusCode" in erro && typeof erro.statusCode === "number") {
    return erro.statusCode;
  }
  return null;
}
