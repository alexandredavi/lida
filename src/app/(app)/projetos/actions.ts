"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import {
  arquivarProjeto as arquivarProjetoNoDominio,
  desarquivarProjeto as desarquivarProjetoNoDominio,
} from "@/lib/domain/arquivo";
import {
  cadastrarProjeto as cadastrarProjetoNoDominio,
  NOME_PROJETO_MAXIMO,
  normalizarNomeProjeto,
} from "@/lib/domain/projetos";
import { obterPessoaAtual } from "@/lib/sessao";
import type { ResultadoAcao } from "@/lib/types/acesso";

export type MotivoCadastrarProjeto =
  | "sem-permissao"
  | "validacao"
  | "cliente-inexistente"
  | "cliente-arquivado"
  | "nome-repetido"
  | "servico";
export type ResultadoCadastrarProjeto = ResultadoAcao<
  MotivoCadastrarProjeto,
  { nome: string; clienteNome: string | null }
>;

function falha(motivo: MotivoCadastrarProjeto, erro: string): ResultadoCadastrarProjeto {
  return { ok: false, motivo, erro };
}

export async function cadastrarProjeto(
  _anterior: ResultadoCadastrarProjeto | null,
  formData: FormData,
): Promise<ResultadoCadastrarProjeto> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") return falha("sem-permissao", "Só gestores podem cadastrar projetos.");

  // Valida o nome antes do cliente: com os dois vazios, aparece "Informe o nome do projeto.".
  const nome = normalizarNomeProjeto(String(formData.get("nome") ?? ""));
  if (!nome) return falha("validacao", "Informe o nome do projeto.");
  if (nome.length > NOME_PROJETO_MAXIMO) {
    return falha("validacao", `O nome do projeto pode ter até ${NOME_PROJETO_MAXIMO} caracteres.`);
  }
  // Vazio é projeto interno.
  const clienteId = String(formData.get("clienteId") ?? "").trim() || null;

  let resultado;
  try {
    resultado = await cadastrarProjetoNoDominio(await getDb(), { clienteId, nome, porId: pessoa.id, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao cadastrar o projeto", erro);
    return falha("servico", "Não foi possível cadastrar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") return falha("sem-permissao", "Só gestores podem cadastrar projetos.");
    if (resultado.erro === "cliente-inexistente") {
      return falha(
        "cliente-inexistente",
        "Esse cliente não existe mais. Escolha outro cliente ou deixe sem cliente para um projeto interno.",
      );
    }
    if (resultado.erro === "cliente-arquivado") {
      return falha(
        "cliente-arquivado",
        "Esse cliente está arquivado. Desarquive o cliente ou escolha outro.",
      );
    }
    return falha(
      "nome-repetido",
      resultado.clienteNome
        ? `Já existe um projeto chamado ${resultado.nome} em ${resultado.clienteNome}. Use outro nome.`
        : `Já existe um projeto interno chamado ${resultado.nome}. Use outro nome.`,
    );
  }

  revalidatePath("/projetos");
  if (clienteId) revalidatePath(`/clientes/${clienteId}`);
  return { ok: true, nome: resultado.projeto.nome, clienteNome: resultado.projeto.clienteNome };
}

// Arquivar e desarquivar (#17): chamadas por onClick (useTransition), não por formulário.
export type MotivoArquivarProjeto = "sem-permissao" | "inexistente" | "cliente-arquivado" | "servico";
export type ResultadoArquivarProjeto = ResultadoAcao<MotivoArquivarProjeto, { nome: string }>;

function falhaArquivo(motivo: MotivoArquivarProjeto, erro: string): ResultadoArquivarProjeto {
  return { ok: false, motivo, erro };
}

function avisarTelas(projetoId: string, clienteId: string | null) {
  revalidatePath("/projetos");
  revalidatePath("/clientes");
  revalidatePath(`/projetos/${projetoId}`);
  if (clienteId) revalidatePath(`/clientes/${clienteId}`);
}

export async function arquivarProjeto(projetoId: string): Promise<ResultadoArquivarProjeto> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falhaArquivo("sem-permissao", "Só gestores podem arquivar projetos.");
  }
  let resultado;
  try {
    resultado = await arquivarProjetoNoDominio(await getDb(), { projetoId, porId: pessoa.id, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao arquivar o projeto", erro);
    return falhaArquivo("servico", "Não foi possível arquivar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") return falhaArquivo("sem-permissao", "Só gestores podem arquivar projetos.");
    return falhaArquivo("inexistente", "Esse projeto não existe mais.");
  }
  avisarTelas(projetoId, resultado.clienteId);
  return { ok: true, nome: resultado.nome };
}

export async function desarquivarProjeto(projetoId: string): Promise<ResultadoArquivarProjeto> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falhaArquivo("sem-permissao", "Só gestores podem desarquivar projetos.");
  }
  let resultado;
  try {
    resultado = await desarquivarProjetoNoDominio(await getDb(), { projetoId, porId: pessoa.id });
  } catch (erro) {
    console.error("Falha ao desarquivar o projeto", erro);
    return falhaArquivo("servico", "Não foi possível desarquivar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") {
      return falhaArquivo("sem-permissao", "Só gestores podem desarquivar projetos.");
    }
    if (resultado.erro === "cliente-arquivado") {
      return falhaArquivo(
        "cliente-arquivado",
        "Esse projeto foi arquivado com o cliente. Desarquive o cliente para trazê-lo de volta.",
      );
    }
    return falhaArquivo("inexistente", "Esse projeto não existe mais.");
  }
  avisarTelas(projetoId, resultado.clienteId);
  return { ok: true, nome: resultado.nome };
}
