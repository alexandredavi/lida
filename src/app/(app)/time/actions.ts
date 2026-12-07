"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { normalizarEmail } from "@/lib/domain/acesso";
import {
  criarConvite,
  desativarPessoa as desativarPessoaNoDominio,
  gerarTokenConvite,
  reativarPessoa as reativarPessoaNoDominio,
  removerConvite,
} from "@/lib/domain/time";
import { enviarConviteEmail } from "@/lib/email";
import { obterPessoaAtual } from "@/lib/sessao";
import type { Papel, ResultadoAcao } from "@/lib/types/acesso";

export type MotivoConvite = "validacao" | "ja-no-time" | "convite-pendente" | "sem-permissao" | "servico";
export type ResultadoConvidar = ResultadoAcao<MotivoConvite, { email: string }>;

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function falha(motivo: MotivoConvite, erro: string): ResultadoConvidar {
  return { ok: false, motivo, erro };
}

export async function convidarPessoa(
  _anterior: ResultadoConvidar | null,
  formData: FormData,
): Promise<ResultadoConvidar> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") return falha("sem-permissao", "Só gestores podem convidar pessoas.");

  const nome = String(formData.get("nome") ?? "").trim();
  const email = normalizarEmail(String(formData.get("email") ?? ""));
  const papel = String(formData.get("papel") ?? "");
  if (!nome) return falha("validacao", "Informe o nome da pessoa.");
  if (!EMAIL_VALIDO.test(email)) return falha("validacao", "Informe um e-mail válido.");
  if (papel !== "gestor" && papel !== "profissional") {
    return falha("validacao", "Escolha o papel: gestor ou profissional.");
  }

  const SERVICO = falha("servico", "Não conseguimos enviar o e-mail. Nenhum convite foi criado; tente de novo.");
  const db = await getDb();
  const { token, tokenHash } = gerarTokenConvite();

  let criado;
  try {
    criado = await criarConvite(db, { nome, email, papel: papel as Papel, convidadoPorId: pessoa.id, tokenHash, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao gravar o convite", erro);
    return SERVICO;
  }
  if (!criado.ok) {
    if (criado.erro === "sem-permissao") return falha("sem-permissao", "Só gestores podem convidar pessoas.");
    if (criado.erro === "ja-no-time") return falha("ja-no-time", `${email} já está no time. Nenhum convite foi enviado.`);
    return falha("convite-pendente", `${email} já tem um convite pendente. Nenhum convite novo foi enviado.`);
  }

  try {
    const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
    await enviarConviteEmail({
      para: criado.convite.email,
      nome,
      convidadoPor: pessoa.nome,
      papel: papel as Papel,
      link: `${base}/convite/${token}`,
    });
  } catch (erro) {
    console.error("Falha ao enviar o e-mail do convite", erro);
    // Sem transação: desfaz o convite para o gestor poder tentar de novo sem cair em "convite pendente".
    try {
      await removerConvite(db, criado.convite.id);
    } catch (erroRemocao) {
      console.error("Falha ao desfazer o convite", erroRemocao);
    }
    return SERVICO;
  }

  revalidatePath("/time");
  return { ok: true, email: criado.convite.email };
}

export type MotivoDesativar = "sem-permissao" | "proprio" | "nao-encontrada" | "ja-inativa" | "servico";
export type ResultadoDesativarPessoa = ResultadoAcao<MotivoDesativar>;
export type MotivoReativar = "sem-permissao" | "nao-encontrada" | "ja-ativa" | "servico";
export type ResultadoReativarPessoa = ResultadoAcao<MotivoReativar>;

const ERROS_DESATIVAR: Record<MotivoDesativar, string> = {
  "sem-permissao": "Só gestores podem desativar pessoas.",
  proprio: "Você não pode desativar o seu próprio acesso.",
  "nao-encontrada": "Essa pessoa não está mais no time. Atualize a página.",
  "ja-inativa": "Essa pessoa já está inativa. Atualize a página.",
  servico: "Não foi possível desativar agora. Nada foi alterado; tente de novo.",
};

const ERROS_REATIVAR: Record<MotivoReativar, string> = {
  "sem-permissao": "Só gestores podem reativar pessoas.",
  "nao-encontrada": "Essa pessoa não está mais no time. Atualize a página.",
  "ja-ativa": "Essa pessoa já está ativa. Atualize a página.",
  servico: "Não foi possível reativar agora. Nada foi alterado; tente de novo.",
};

export async function desativarPessoa(id: string): Promise<ResultadoDesativarPessoa> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return { ok: false, motivo: "sem-permissao", erro: ERROS_DESATIVAR["sem-permissao"] };
  }
  let resultado;
  try {
    resultado = await desativarPessoaNoDominio(await getDb(), { id, porId: pessoa.id, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao desativar a pessoa", erro);
    return { ok: false, motivo: "servico", erro: ERROS_DESATIVAR.servico };
  }
  if (!resultado.ok) return { ok: false, motivo: resultado.erro, erro: ERROS_DESATIVAR[resultado.erro] };
  revalidatePath("/time");
  return { ok: true };
}

export async function reativarPessoa(id: string): Promise<ResultadoReativarPessoa> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return { ok: false, motivo: "sem-permissao", erro: ERROS_REATIVAR["sem-permissao"] };
  }
  let resultado;
  try {
    resultado = await reativarPessoaNoDominio(await getDb(), { id, porId: pessoa.id });
  } catch (erro) {
    console.error("Falha ao reativar a pessoa", erro);
    return { ok: false, motivo: "servico", erro: ERROS_REATIVAR.servico };
  }
  if (!resultado.ok) return { ok: false, motivo: resultado.erro, erro: ERROS_REATIVAR[resultado.erro] };
  revalidatePath("/time");
  return { ok: true };
}
