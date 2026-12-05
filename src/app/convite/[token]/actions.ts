"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { gerarHashDeSenha, obterAuth } from "@/lib/auth";
import { validarNovaSenha } from "@/lib/domain/acesso";
import { aceitarConvite as aceitarConviteNoDominio } from "@/lib/domain/time";
import type { ResultadoAcao } from "@/lib/types/acesso";

export type MotivoAceitar = "senha-curta" | "senhas-diferentes" | "convite-invalido" | "servico";
export type ResultadoAceitar = ResultadoAcao<MotivoAceitar>;

const CONVITE_INVALIDO: ResultadoAceitar = {
  ok: false,
  motivo: "convite-invalido",
  erro: "Este convite não vale mais. Peça um novo convite ao gestor da sua equipe.",
};
const SERVICO: ResultadoAceitar = {
  ok: false,
  motivo: "servico",
  erro: "O Lida não respondeu. O convite continua valendo; tente de novo em alguns segundos.",
};

export async function aceitarConvite(
  _anterior: ResultadoAceitar | null,
  formData: FormData,
): Promise<ResultadoAceitar> {
  const token = String(formData.get("token") ?? "");
  const senha = String(formData.get("senha") ?? "");
  const confirmacao = String(formData.get("confirmacao") ?? "");
  if (!token) return CONVITE_INVALIDO;

  const validacao = validarNovaSenha(senha, confirmacao);
  if (!validacao.ok) {
    return {
      ok: false,
      motivo: validacao.campo === "senha" ? "senha-curta" : "senhas-diferentes",
      erro: validacao.erro,
    };
  }

  let email: string;
  try {
    const senhaHash = await gerarHashDeSenha(senha);
    const aceito = await aceitarConviteNoDominio(await getDb(), { token, senhaHash, agora: new Date() });
    if (!aceito.ok) return CONVITE_INVALIDO;
    email = aceito.pessoa.email;
  } catch (erro) {
    console.error("Falha ao aceitar o convite", erro);
    return SERVICO;
  }

  // A conta já existe e a senha vale. Se a entrada falhar, a pessoa entra pela tela de login.
  try {
    const auth = await obterAuth();
    await auth.api.signInEmail({ body: { email, password: senha }, headers: await headers() });
  } catch (erro) {
    console.error("Conta criada, mas a entrada automática falhou", erro);
    redirect("/entrar");
  }

  redirect("/inicio");
}
