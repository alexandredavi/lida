"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { registrarApontamento } from "@/lib/domain/apontamentos";
import { abrirTimer, fecharTimer } from "@/lib/domain/timer";
import { obterPessoaAtual } from "@/lib/sessao";
import { avisoDoLancamento, type ErrosDoApontamento, textosDeValidacao } from "@/lib/textos-apontamento";
import {
  avisoDoTimerLancado,
  avisoDoTimerSemLancamento,
  ERRO_DA_DESCRICAO,
  erroJaRodando,
  JA_RODANDO_DETALHE,
} from "@/lib/textos-timer";
import type { Apontamento } from "@/lib/types/apontamento";
import type { TimerRodando } from "@/lib/types/timer";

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

// #21 — Timer. Quem inicia e para é sempre a pessoa da sessão; o instante é o do servidor.
export type MotivoIniciarTimer =
  | "validacao"
  | "ja-rodando"
  | "nao-alocada"
  | "projeto-arquivado"
  | "pessoa-inativa"
  | "sem-permissao"
  | "servico";

export type ResultadoIniciarTimer =
  | { ok: true; timer: TimerRodando }
  | { ok: false; motivo: MotivoIniciarTimer; erro: string; detalhe?: string; campos: { projeto?: string } };

export async function iniciarTimer(
  _anterior: ResultadoIniciarTimer | null,
  formData: FormData,
): Promise<ResultadoIniciarTimer> {
  const recusa = (motivo: MotivoIniciarTimer, erro: string, extra: { detalhe?: string; campos?: { projeto?: string } } = {}) =>
    ({ ok: false, motivo, erro, detalhe: extra.detalhe, campos: extra.campos ?? {} }) as const;
  const pessoa = await obterPessoaAtual();
  if (!pessoa) return recusa("sem-permissao", "Entre de novo para usar o timer.");

  let resultado;
  try {
    resultado = await abrirTimer(await getDb(), {
      pessoaId: pessoa.id,
      projetoId: String(formData.get("projetoId") ?? ""),
      agora: new Date(),
    });
  } catch (erro) {
    console.error("Falha ao iniciar o timer", erro);
    return recusa("servico", "Não foi possível iniciar o timer agora. Tente de novo.");
  }

  if (!resultado.ok) {
    switch (resultado.erro) {
      case "validacao":
        return recusa("validacao", "Confira os campos.", { campos: { projeto: "Escolha o projeto." } });
      case "ja-rodando":
        return recusa("ja-rodando", erroJaRodando(resultado.projetoNome), { detalhe: JA_RODANDO_DETALHE });
      case "nao-alocada":
        return recusa("nao-alocada", "Você não está mais neste projeto. Peça ao gestor para alocar você.");
      case "projeto-arquivado":
        return recusa("projeto-arquivado", "Este projeto foi arquivado. Escolha outro projeto.");
      case "pessoa-inativa":
        return recusa("pessoa-inativa", "Sua conta está inativa.");
    }
  }

  revalidatePath("/horas");
  return { ok: true, timer: resultado.timer };
}

export type MotivoPararTimer = "validacao" | "sem-timer" | "sem-permissao" | "servico";

export type ResultadoPararTimer =
  | { ok: true; aviso: string; apontamento: Apontamento | null }
  | { ok: false; motivo: MotivoPararTimer; erro: string; campos: { descricao?: string } };

export async function pararTimer(
  _anterior: ResultadoPararTimer | null,
  formData: FormData,
): Promise<ResultadoPararTimer> {
  const recusa = (motivo: MotivoPararTimer, erro: string, campos: { descricao?: string } = {}) =>
    ({ ok: false, motivo, erro, campos }) as const;
  const pessoa = await obterPessoaAtual();
  if (!pessoa) return recusa("sem-permissao", "Entre de novo para usar o timer.");

  let resultado;
  try {
    resultado = await fecharTimer(await getDb(), {
      pessoaId: pessoa.id,
      descricao: String(formData.get("descricao") ?? ""),
      agora: new Date(),
    });
  } catch (erro) {
    console.error("Falha ao parar o timer", erro);
    return recusa("servico", "Não foi possível parar o timer agora. Ele continua contando; tente de novo.");
  }

  if (!resultado.ok) {
    if (resultado.erro === "sem-timer") {
      revalidatePath("/horas");
      return recusa("sem-timer", "Nenhum timer rodando. Ele pode ter sido parado em outra aba.");
    }
    const texto = ERRO_DA_DESCRICAO[resultado.campos.descricao];
    return recusa("validacao", texto, { descricao: texto });
  }

  revalidatePath("/horas");
  if (resultado.desfecho === "lancado") {
    return {
      ok: true,
      aviso: avisoDoTimerLancado({
        segundos: resultado.segundos,
        minutos: resultado.apontamento.minutos,
        projetoNome: resultado.projetoNome,
        data: resultado.apontamento.data,
      }),
      apontamento: resultado.apontamento,
    };
  }
  return {
    ok: true,
    aviso: avisoDoTimerSemLancamento(resultado.desfecho, resultado.segundos, resultado.projetoNome),
    apontamento: null,
  };
}
