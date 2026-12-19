"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { registrarApontamento } from "@/lib/domain/apontamentos";
import { obterPessoaAtual } from "@/lib/sessao";
import { avisoDoLancamento, type ErrosDoApontamento, textosDeValidacao } from "@/lib/textos-apontamento";
import type { Apontamento } from "@/lib/types/apontamento";

export type MotivoLancarHoras =
  | "validacao"
  | "nao-alocada"
  | "projeto-arquivado"
  | "sem-permissao"
  | "pessoa-inativa"
  | "servico";

// Padrão "Erro por campo da action": cada texto de `campos` aparece junto do campo.
export type ResultadoLancarHoras =
  | { ok: true; aviso: string; apontamento: Apontamento }
  | { ok: false; motivo: MotivoLancarHoras; erro: string; campos: ErrosDoApontamento };

function falha(motivo: MotivoLancarHoras, erro: string, campos: ErrosDoApontamento = {}): ResultadoLancarHoras {
  return { ok: false, motivo, erro, campos };
}

// Quem lança é sempre a pessoa da sessão: o formulário não manda pessoaId.
export async function lancarHoras(
  _anterior: ResultadoLancarHoras | null,
  formData: FormData,
): Promise<ResultadoLancarHoras> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa) return falha("sem-permissao", "Entre de novo para lançar horas.");
  const texto = (campo: string) => String(formData.get(campo) ?? "");
  const naoFaturavel = formData.get("naoFaturavel") !== null;

  let resultado;
  try {
    resultado = await registrarApontamento(await getDb(), {
      pessoaId: pessoa.id,
      projetoId: texto("projetoId"),
      data: texto("data"),
      duracao: texto("duracao"),
      descricao: texto("descricao"),
      naoFaturavel,
    });
  } catch (erro) {
    console.error("Falha ao lançar horas", erro);
    return falha("servico", "Não foi possível lançar agora. Nada foi salvo; tente de novo.");
  }

  if (!resultado.ok) {
    switch (resultado.erro) {
      case "validacao":
        return falha("validacao", "Confira os campos.", textosDeValidacao(resultado.campos));
      case "nao-alocada":
        return falha("nao-alocada", "Você não está mais neste projeto. Peça ao gestor para alocar você.");
      case "projeto-arquivado":
        return falha("projeto-arquivado", "Este projeto foi arquivado. Escolha outro projeto.");
      case "pessoa-inativa":
        return falha("pessoa-inativa", "Sua conta está inativa.");
    }
  }

  revalidatePath("/horas");
  return {
    ok: true,
    aviso: avisoDoLancamento({
      minutos: resultado.apontamento.minutos,
      projetoNome: resultado.projetoNome,
      data: resultado.apontamento.data,
      marcadoNaoFaturavel: resultado.comCliente && !resultado.apontamento.faturavel,
    }),
    apontamento: resultado.apontamento,
  };
}
