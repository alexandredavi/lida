"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { lerData, lerReais, registrarValoresHora } from "@/lib/domain/valores-hora";
import { dataDoIso } from "@/lib/formato";
import { obterPessoaAtual } from "@/lib/sessao";
import type { TipoDeValor } from "@/lib/types/valor-hora";

export type MotivoRegistrar =
  | "sem-permissao"
  | "validacao"
  | "conflito"
  | "nao-alocada"
  | "pessoa-inativa"
  | "projeto-arquivado"
  | "sem-cobranca"
  | "servico";
// `campo` diz onde a tela põe a mensagem: junto do campo com erro ou, em `geral`, acima do botão.
export type CampoDoRegistro = TipoDeValor | "data" | "geral";
export type ResultadoRegistrarValor =
  | { ok: true; gravados: { tipo: TipoDeValor; centavos: number }[]; aPartirDe: string }
  | { ok: false; motivo: MotivoRegistrar; erro: string; campo: CampoDoRegistro };

const NOME_DO_TIPO: Record<TipoDeValor, string> = { pago: "valor pago", cobrado: "valor cobrado" };

function falha(motivo: MotivoRegistrar, erro: string, campo: CampoDoRegistro = "geral"): ResultadoRegistrarValor {
  return { ok: false, motivo, erro, campo };
}

export async function registrarValorHora(
  _anterior: ResultadoRegistrarValor | null,
  formData: FormData,
): Promise<ResultadoRegistrarValor> {
  const pessoa = await obterPessoaAtual();
  if (!pessoa || pessoa.papel !== "gestor") {
    return falha("sem-permissao", "Só gestores podem registrar valor hora.");
  }
  const projetoId = String(formData.get("projetoId") ?? "").trim();
  const pessoaId = String(formData.get("pessoaId") ?? "").trim();

  const aPartirDe = lerData(String(formData.get("data") ?? ""));
  if (!aPartirDe) return falha("validacao", "Informe a data no formato dd/mm/aaaa, como 01/02/2027.", "data");

  const centavos: Record<TipoDeValor, number | null> = { pago: null, cobrado: null };
  for (const tipo of ["pago", "cobrado"] as const) {
    const leitura = lerReais(String(formData.get(tipo) ?? ""));
    if (leitura.ok) {
      centavos[tipo] = leitura.valor;
    } else if (leitura.motivo === "zero") {
      return falha("validacao", `O ${NOME_DO_TIPO[tipo]} precisa ser maior que zero.`, tipo);
    } else if (leitura.motivo === "alto") {
      return falha("validacao", `O ${NOME_DO_TIPO[tipo]} é alto demais. Informe um valor menor, como 84,50.`, tipo);
    } else if (leitura.motivo === "formato") {
      return falha("validacao", `Informe o ${NOME_DO_TIPO[tipo]} em reais, como 84,50.`, tipo);
    }
  }
  if (centavos.pago === null && centavos.cobrado === null) {
    return falha("validacao", "Preencha o valor pago, o valor cobrado ou os dois.");
  }

  let resultado;
  try {
    resultado = await registrarValoresHora(await getDb(), {
      projetoId,
      pessoaId,
      pagoCentavos: centavos.pago,
      cobradoCentavos: centavos.cobrado,
      aPartirDe,
      porId: pessoa.id,
    });
  } catch (erro) {
    console.error("Falha ao registrar o valor hora", erro);
    return falha("servico", "Não foi possível registrar agora. Nada foi alterado; tente de novo.");
  }

  if (!resultado.ok) {
    switch (resultado.erro) {
      case "sem-permissao":
        return falha("sem-permissao", "Só gestores podem registrar valor hora.");
      case "nao-alocada":
        return falha("nao-alocada", "Essa pessoa não está mais neste projeto.");
      case "pessoa-inativa":
      case "projeto-arquivado":
        return falha(resultado.erro, "Pessoa inativa ou projeto arquivado: os valores ficam só para consulta.");
      case "sem-cobranca":
        return falha("sem-cobranca", "Projeto interno não cobra de ninguém: registre só o valor pago.", "cobrado");
      case "conflito": {
        const tipo = resultado.tipos?.[0] ?? "pago";
        return falha(
          "conflito",
          `Já existe ${NOME_DO_TIPO[tipo]} vigente a partir de ${dataDoIso(aPartirDe)}. Escolha outra data.`,
          tipo,
        );
      }
    }
  }

  revalidatePath(`/projetos/${projetoId}/pessoas/${pessoaId}`);
  revalidatePath(`/projetos/${projetoId}`);
  return { ok: true, gravados: resultado.gravados, aPartirDe: resultado.aPartirDe };
}
