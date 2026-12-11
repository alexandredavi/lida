"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { alocarPessoa as alocarPessoaNoDominio, removerAlocacao as removerAlocacaoNoDominio } from "@/lib/domain/alocacoes";
import { obterPessoaAtual } from "@/lib/sessao";
import type { ResultadoAcao } from "@/lib/types/acesso";

export type MotivoAlocar = "sem-permissao" | "validacao" | "projeto-inexistente" | "pessoa-inativa" | "ja-alocada" | "servico";
export type ResultadoAlocar = ResultadoAcao<MotivoAlocar, { pessoaNome: string; projetoNome: string }>;
export type MotivoRemover = "sem-permissao" | "nao-alocada" | "servico";
export type ResultadoRemover = ResultadoAcao<MotivoRemover, { pessoaNome: string; projetoNome: string }>;

function falhaAlocar(motivo: MotivoAlocar, erro: string): ResultadoAlocar {
  return { ok: false, motivo, erro };
}

function falhaRemover(motivo: MotivoRemover, erro: string): ResultadoRemover {
  return { ok: false, motivo, erro };
}

export async function alocarPessoa(_anterior: ResultadoAlocar | null, formData: FormData): Promise<ResultadoAlocar> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falhaAlocar("sem-permissao", "Só gestores podem alocar pessoas nos projetos.");
  }
  const projetoId = String(formData.get("projetoId") ?? "").trim();
  const pessoaId = String(formData.get("pessoaId") ?? "").trim();
  if (!pessoaId) return falhaAlocar("validacao", "Escolha a pessoa que vai atuar no projeto.");

  let resultado;
  try {
    resultado = await alocarPessoaNoDominio(await getDb(), { projetoId, pessoaId, porId: pessoa.id, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao alocar a pessoa", erro);
    return falhaAlocar("servico", "Não foi possível alocar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") {
      return falhaAlocar("sem-permissao", "Só gestores podem alocar pessoas nos projetos.");
    }
    if (resultado.erro === "projeto-inexistente") {
      return falhaAlocar("projeto-inexistente", "Esse projeto não existe mais.");
    }
    if (resultado.erro === "pessoa-inativa") {
      return falhaAlocar("pessoa-inativa", "Essa pessoa não está ativa e não pode ser alocada.");
    }
    return falhaAlocar("ja-alocada", "Essa pessoa já está neste projeto.");
  }

  revalidatePath(`/projetos/${projetoId}`);
  return { ok: true, pessoaNome: resultado.pessoaNome, projetoNome: resultado.projetoNome };
}

export async function removerAlocacao(
  _anterior: ResultadoRemover | null,
  formData: FormData,
): Promise<ResultadoRemover> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falhaRemover("sem-permissao", "Só gestores podem remover pessoas dos projetos.");
  }
  const projetoId = String(formData.get("projetoId") ?? "").trim();
  const pessoaId = String(formData.get("pessoaId") ?? "").trim();

  let resultado;
  try {
    resultado = await removerAlocacaoNoDominio(await getDb(), { projetoId, pessoaId, porId: pessoa.id });
  } catch (erro) {
    console.error("Falha ao remover a alocação", erro);
    return falhaRemover("servico", "Não foi possível remover agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") {
      return falhaRemover("sem-permissao", "Só gestores podem remover pessoas dos projetos.");
    }
    return falhaRemover("nao-alocada", "Essa pessoa já não está neste projeto.");
  }

  revalidatePath(`/projetos/${projetoId}`);
  return { ok: true, pessoaNome: resultado.pessoaNome, projetoNome: resultado.projetoNome };
}
