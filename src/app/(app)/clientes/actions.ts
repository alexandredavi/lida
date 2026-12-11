"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import {
  arquivarCliente as arquivarClienteNoDominio,
  desarquivarCliente as desarquivarClienteNoDominio,
} from "@/lib/domain/arquivo";
import { cadastrarCliente as cadastrarClienteNoDominio, NOME_CLIENTE_MAXIMO, normalizarNomeCliente } from "@/lib/domain/clientes";
import { obterPessoaAtual } from "@/lib/sessao";
import type { ResultadoAcao } from "@/lib/types/acesso";

export type MotivoCadastrarCliente = "sem-permissao" | "validacao" | "nome-repetido" | "servico";
export type ResultadoCadastrarCliente = ResultadoAcao<MotivoCadastrarCliente, { nome: string }>;

function falha(motivo: MotivoCadastrarCliente, erro: string): ResultadoCadastrarCliente {
  return { ok: false, motivo, erro };
}

export async function cadastrarCliente(
  _anterior: ResultadoCadastrarCliente | null,
  formData: FormData,
): Promise<ResultadoCadastrarCliente> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") return falha("sem-permissao", "Só gestores podem cadastrar clientes.");

  const nome = normalizarNomeCliente(String(formData.get("nome") ?? ""));
  if (!nome) return falha("validacao", "Informe o nome do cliente.");
  if (nome.length > NOME_CLIENTE_MAXIMO) {
    return falha("validacao", `O nome do cliente pode ter até ${NOME_CLIENTE_MAXIMO} caracteres.`);
  }

  let resultado;
  try {
    resultado = await cadastrarClienteNoDominio(await getDb(), { nome, porId: pessoa.id, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao cadastrar o cliente", erro);
    return falha("servico", "Não foi possível cadastrar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") return falha("sem-permissao", "Só gestores podem cadastrar clientes.");
    return falha(
      "nome-repetido",
      `Já existe um cliente chamado ${resultado.nome}. Use outro nome ou confira se é o mesmo cliente.`,
    );
  }

  revalidatePath("/clientes");
  return { ok: true, nome: resultado.cliente.nome };
}

// Arquivar e desarquivar (#17): chamadas por onClick (useTransition), não por formulário. `projetos` é quantos
// projetos foram junto.
export type MotivoArquivarCliente = "sem-permissao" | "inexistente" | "servico";
export type ResultadoArquivarCliente = ResultadoAcao<MotivoArquivarCliente, { nome: string; projetos: number }>;

function falhaArquivo(motivo: MotivoArquivarCliente, erro: string): ResultadoArquivarCliente {
  return { ok: false, motivo, erro };
}

function avisarTelas(clienteId: string) {
  revalidatePath("/clientes");
  revalidatePath("/projetos");
  revalidatePath(`/clientes/${clienteId}`);
}

export async function arquivarCliente(clienteId: string): Promise<ResultadoArquivarCliente> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falhaArquivo("sem-permissao", "Só gestores podem arquivar clientes.");
  }
  let resultado;
  try {
    resultado = await arquivarClienteNoDominio(await getDb(), { clienteId, porId: pessoa.id, agora: new Date() });
  } catch (erro) {
    console.error("Falha ao arquivar o cliente", erro);
    return falhaArquivo("servico", "Não foi possível arquivar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") return falhaArquivo("sem-permissao", "Só gestores podem arquivar clientes.");
    return falhaArquivo("inexistente", "Esse cliente não existe mais.");
  }
  avisarTelas(clienteId);
  return { ok: true, nome: resultado.nome, projetos: resultado.projetosArquivados };
}

export async function desarquivarCliente(clienteId: string): Promise<ResultadoArquivarCliente> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falhaArquivo("sem-permissao", "Só gestores podem desarquivar clientes.");
  }
  let resultado;
  try {
    resultado = await desarquivarClienteNoDominio(await getDb(), { clienteId, porId: pessoa.id });
  } catch (erro) {
    console.error("Falha ao desarquivar o cliente", erro);
    return falhaArquivo("servico", "Não foi possível desarquivar agora. Nada foi alterado; tente de novo.");
  }
  if (!resultado.ok) {
    if (resultado.erro === "sem-permissao") {
      return falhaArquivo("sem-permissao", "Só gestores podem desarquivar clientes.");
    }
    return falhaArquivo("inexistente", "Esse cliente não existe mais.");
  }
  avisarTelas(clienteId);
  return { ok: true, nome: resultado.nome, projetos: resultado.projetosDesarquivados };
}
