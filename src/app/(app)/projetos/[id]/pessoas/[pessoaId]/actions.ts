"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { registrarValoresHora } from "@/lib/domain/valores-hora";
import { obterPessoaAtual } from "@/lib/sessao";
import { avisoDoRegistro, type ErrosPorCampo, textoDoCampo, textosDeValidacao } from "@/lib/textos-valor-hora";

export type MotivoRegistrarValor =
  | "sem-permissao"
  | "validacao"
  | "conflito"
  | "nao-alocada"
  | "projeto-arquivado"
  | "pessoa-inativa"
  | "projeto-interno"
  | "servico";

// Padrão "Erro por campo da action": cada texto de `campos` aparece junto do campo.
export type ResultadoRegistrarValor =
  | { ok: true; aviso: string }
  | { ok: false; motivo: MotivoRegistrarValor; erro: string; campos: ErrosPorCampo };

function falha(motivo: MotivoRegistrarValor, erro: string, campos: ErrosPorCampo = {}): ResultadoRegistrarValor {
  return { ok: false, motivo, erro, campos };
}

export async function registrarValorHora(
  _anterior: ResultadoRegistrarValor | null,
  formData: FormData,
): Promise<ResultadoRegistrarValor> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falha("sem-permissao", "Só gestores podem definir o valor hora.");
  }
  const texto = (campo: string) => String(formData.get(campo) ?? "");
  const projetoId = texto("projetoId").trim();
  const pessoaId = texto("pessoaId").trim();

  let resultado;
  try {
    resultado = await registrarValoresHora(await getDb(), {
      projetoId,
      pessoaId,
      pago: texto("pago"),
      cobrado: texto("cobrado"),
      data: texto("data"),
      porId: pessoa.id,
    });
  } catch (erro) {
    console.error("Falha ao registrar o valor hora", erro);
    return falha("servico", "Não foi possível registrar agora. Nada foi alterado; tente de novo.");
  }

  if (!resultado.ok) {
    switch (resultado.erro) {
      case "validacao":
        // Projeto interno não tem o campo cobrado no formulário: a mensagem geral fala só do pago.
        return falha("validacao", "Confira os campos.", textosDeValidacao(resultado.campos, formData.has("cobrado")));
      case "sem-permissao":
        return falha("sem-permissao", "Só gestores podem definir o valor hora.");
      case "nao-alocada":
        return falha("nao-alocada", "Essa pessoa não está mais neste projeto.");
      case "projeto-arquivado":
        return falha("projeto-arquivado", "Este projeto está arquivado: os valores ficam só para consulta.");
      case "pessoa-inativa":
        return falha("pessoa-inativa", "Essa pessoa está inativa: os valores ficam só para consulta.");
      case "projeto-interno":
        return falha("projeto-interno", "Projeto interno não tem valor cobrado.");
      case "conflito": {
        const campos: ErrosPorCampo = {};
        for (const tipo of ["pago", "cobrado"] as const) {
          if (resultado.campos[tipo]) campos[tipo] = textoDoCampo(tipo, "conflito", resultado.aPartirDe);
        }
        return falha("conflito", "Já existe valor vigente nessa data. Escolha outra data.", campos);
      }
    }
  }

  revalidatePath(`/projetos/${projetoId}`);
  revalidatePath(`/projetos/${projetoId}/pessoas/${pessoaId}`);
  return { ok: true, aviso: avisoDoRegistro(resultado.registrados, resultado.aPartirDe) };
}
