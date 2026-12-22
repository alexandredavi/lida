// O lançamento do protótipo (?estado= fora da produção): em memória, sem tocar o banco nem a sessão. Usa a mesma
// validação do domínio e os mesmos textos da action real.
import type { ResultadoIniciarTimer, ResultadoLancarHoras, ResultadoPararTimer } from "@/app/(app)/horas/actions";
import { validarApontamento } from "@/lib/domain/apontamentos";
import { desfechoPelaDuracao, minutosDoTimer, segundosDesde, validarDescricaoDoTimer } from "@/lib/domain/timer";
import {
  avisoDaCorrecao,
  avisoDoLancamento,
  type ErrosDoApontamento,
  textosDeValidacao,
} from "@/lib/textos-apontamento";
import {
  avisoDoTimerLancado,
  avisoDoTimerSemLancamento,
  ERRO_DA_DESCRICAO,
  erroJaRodando,
  JA_RODANDO_DETALHE,
} from "@/lib/textos-timer";
import type { ApontamentoNaLista, ProjetoParaApontar } from "@/lib/types/apontamento";
import type { TimerRodando } from "@/lib/types/timer";

export function lancarSimulado(
  formData: FormData,
  projetos: ProjetoParaApontar[],
  pessoaId: string,
  total: number,
): { resultado: ResultadoLancarHoras; novo?: ApontamentoNaLista } {
  const texto = (campo: string) => String(formData.get(campo) ?? "");
  const validado = validarApontamento({
    projetoId: texto("projetoId"),
    data: texto("data"),
    duracao: texto("duracao"),
    descricao: texto("descricao"),
  });
  const projeto = validado.ok ? projetos.find((p) => p.id === validado.dados.projetoId) : undefined;
  if (!validado.ok || !projeto) {
    const campos = validado.ok ? { projeto: "vazio" as const } : validado.campos;
    return {
      resultado: { ok: false, motivo: "validacao", erro: "Confira os campos.", campos: textosDeValidacao(campos) },
    };
  }
  const comCliente = projeto.clienteNome !== null;
  const marcado = formData.get("naoFaturavel") !== null;
  const novo: ApontamentoNaLista = {
    id: `a-simulado-${total + 1}`,
    pessoaId,
    projetoId: projeto.id,
    data: validado.dados.data,
    minutos: validado.dados.minutos,
    descricao: validado.dados.descricao,
    faturavel: comCliente && !marcado,
    projetoNome: projeto.nome,
    clienteNome: projeto.clienteNome,
  };
  return {
    resultado: {
      ok: true,
      aviso: avisoDoLancamento({
        minutos: novo.minutos,
        projetoNome: projeto.nome,
        data: novo.data,
        marcadoNaoFaturavel: comCliente && marcado,
      }),
      apontamento: novo,
    },
    novo,
  };
}

// Corrigir um apontamento (#22). Protótipo: só a simulação existe; o /fsf:dev troca pela action real, com a
// mesma forma de resultado (texto por campo na falha, como no lançamento).
export type ResultadoCorrigirApontamento =
  | { ok: true; aviso: string; apontamento: ApontamentoNaLista }
  | { ok: false; erro: string; campos: ErrosDoApontamento };

// AC-22.1: valida como no lançamento (o projeto não muda) e devolve o apontamento corrigido.
export function corrigirSimulado(formData: FormData, original: ApontamentoNaLista): ResultadoCorrigirApontamento {
  const texto = (campo: string) => String(formData.get(campo) ?? "");
  const validado = validarApontamento({
    projetoId: original.projetoId,
    data: texto("data"),
    duracao: texto("duracao"),
    descricao: texto("descricao"),
  });
  if (!validado.ok) return { ok: false, erro: "Confira os campos.", campos: textosDeValidacao(validado.campos) };
  const comCliente = original.clienteNome !== null;
  const apontamento: ApontamentoNaLista = {
    ...original,
    data: validado.dados.data,
    minutos: validado.dados.minutos,
    descricao: validado.dados.descricao,
    faturavel: comCliente && formData.get("naoFaturavel") === null,
  };
  return { ok: true, aviso: avisoDaCorrecao(apontamento), apontamento };
}

// O timer do protótipo (#21): em memória, com as mesmas regras puras do domínio e os mesmos textos da action.
export function iniciarSimulado(
  formData: FormData,
  projetos: ProjetoParaApontar[],
  rodando: TimerRodando | null,
  agora: Date,
): { resultado: ResultadoIniciarTimer; timer?: TimerRodando } {
  const projeto = projetos.find((p) => p.id === String(formData.get("projetoId") ?? ""));
  if (!projeto) {
    return {
      resultado: { ok: false, motivo: "validacao", erro: "Confira os campos.", campos: { projeto: "Escolha o projeto." } },
    };
  }
  if (rodando) {
    return {
      resultado: {
        ok: false,
        motivo: "ja-rodando",
        erro: erroJaRodando(rodando.projetoNome),
        detalhe: JA_RODANDO_DETALHE,
        campos: {},
      },
    };
  }
  const timer: TimerRodando = {
    projetoId: projeto.id,
    projetoNome: projeto.nome,
    clienteNome: projeto.clienteNome,
    iniciadoEm: agora.toISOString(),
    segundos: 0,
  };
  return { resultado: { ok: true, timer }, timer };
}

export function pararSimulado(
  formData: FormData,
  rodando: TimerRodando | null,
  pessoaId: string,
  hoje: string,
  agora: Date,
): { resultado: ResultadoPararTimer; parou: boolean; novo?: ApontamentoNaLista } {
  if (!rodando) {
    return {
      resultado: { ok: false, motivo: "sem-timer", erro: "Nenhum timer rodando. Ele pode ter sido parado em outra aba.", campos: {} },
      parou: false,
    };
  }
  const validada = validarDescricaoDoTimer(String(formData.get("descricao") ?? ""));
  if (!validada.ok) {
    const texto = ERRO_DA_DESCRICAO[validada.campo];
    return { resultado: { ok: false, motivo: "validacao", erro: texto, campos: { descricao: texto } }, parou: false };
  }
  const descricao = validada.descricao;
  // O timer simulado guarda o início no relógio do navegador: a simulação não tem servidor.
  const segundos = segundosDesde(rodando.iniciadoEm, agora.getTime() / 1000);
  const minutos = minutosDoTimer(segundos);
  const desfecho = desfechoPelaDuracao(minutos);
  if (desfecho) {
    return {
      resultado: { ok: true, aviso: avisoDoTimerSemLancamento(desfecho, segundos, rodando.projetoNome), apontamento: null },
      parou: true,
    };
  }
  const novo: ApontamentoNaLista = {
    id: `t-simulado-${rodando.iniciadoEm}`,
    pessoaId,
    projetoId: rodando.projetoId,
    data: hoje,
    minutos,
    descricao,
    faturavel: rodando.clienteNome !== null,
    projetoNome: rodando.projetoNome,
    clienteNome: rodando.clienteNome,
  };
  return {
    resultado: {
      ok: true,
      aviso: avisoDoTimerLancado({ segundos, minutos, projetoNome: rodando.projetoNome, data: hoje }),
      apontamento: novo,
    },
    parou: true,
    novo,
  };
}
