"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import {
  cadastrarProjeto as cadastrarProjetoNoDominio,
  NOME_PROJETO_MAXIMO,
  normalizarNomeProjeto,
} from "@/lib/domain/projetos";
import { obterPessoaAtual } from "@/lib/sessao";
import type { ResultadoAcao } from "@/lib/types/acesso";

export type MotivoCadastrarProjeto = "sem-permissao" | "validacao" | "cliente-inexistente" | "nome-repetido" | "servico";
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
