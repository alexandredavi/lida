// O valor hora (#18 e #19) na simulação do protótipo (?estado=, nunca em produção). As regras são as de
// src/lib/domain/valores-hora.ts: aqui só se ajusta a forma (por pessoa) e se grava em memória.
import {
  type CamposDoRegistro,
  historico as historicoDoDominio,
  lerData,
  lerReais,
  valorEmVigor as valorEmVigorDoDominio,
  valorProgramado as valorProgramadoDoDominio,
} from "@/lib/domain/valores-hora";
import { avisoDoRegistro, type ErrosPorCampo, textoDoCampo, textosDeValidacao } from "@/lib/textos-valor-hora";
import type { PeriodoDeValor, TipoDeValor, ValorHora } from "@/lib/types/valor-hora";
import { idSimulado } from "./simulacao";

export { lerData, lerReais };

function daPessoa(valores: ValorHora[], pessoaId: string): ValorHora[] {
  return valores.filter((v) => v.pessoaId === pessoaId);
}

export function valorEmVigor(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor, dia: string): ValorHora | null {
  return valorEmVigorDoDominio(daPessoa(valores, pessoaId), tipo, dia);
}

export function valorProgramado(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor, dia: string): ValorHora | null {
  return valorProgramadoDoDominio(daPessoa(valores, pessoaId), tipo, dia);
}

export function historico(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor, dia: string): PeriodoDeValor[] {
  return historicoDoDominio(daPessoa(valores, pessoaId), tipo, dia);
}

export type ResultadoDoRegistroSimulado =
  | { ok: true; valores: ValorHora[]; aviso: string }
  | { ok: false; campos: ErrosPorCampo };

// Registra em memória, só para a tela simulada: a mesma validação do domínio, tudo ou nada. `comCobrado` é falso no
// projeto interno (não se cobra de ninguém).
export function registrarValoresSimulado(
  valores: ValorHora[],
  pedido: { projetoId: string; pessoaId: string; pago: string; cobrado: string; data: string; comCobrado: boolean },
): ResultadoDoRegistroSimulado {
  const campos: CamposDoRegistro = {};
  const aPartirDe = lerData(pedido.data);
  if (!aPartirDe) campos.data = "formato";

  const lidos: { tipo: TipoDeValor; centavos: number }[] = [];
  let algum = false;
  for (const tipo of pedido.comCobrado ? (["pago", "cobrado"] as const) : (["pago"] as const)) {
    const leitura = lerReais(tipo === "pago" ? pedido.pago : pedido.cobrado);
    if (leitura.ok) {
      algum = true;
      lidos.push({ tipo, centavos: leitura.centavos });
    } else if (leitura.motivo !== "vazio") {
      algum = true;
      campos[tipo] = leitura.motivo;
    }
  }
  if (!algum) campos.geral = "nenhum";
  if (Object.keys(campos).length > 0 || !aPartirDe) {
    return { ok: false, campos: textosDeValidacao(campos, pedido.comCobrado) };
  }

  const conflitos: ErrosPorCampo = {};
  for (const l of lidos) {
    const repetido = daPessoa(valores, pedido.pessoaId).some((v) => v.tipo === l.tipo && v.aPartirDe === aPartirDe);
    if (repetido) conflitos[l.tipo] = textoDoCampo(l.tipo, "conflito", aPartirDe);
  }
  if (Object.keys(conflitos).length > 0) return { ok: false, campos: conflitos };

  const novos = lidos.map(
    (l): ValorHora => ({
      id: idSimulado(`v-${l.tipo}`),
      projetoId: pedido.projetoId,
      pessoaId: pedido.pessoaId,
      tipo: l.tipo,
      centavos: l.centavos,
      aPartirDe,
    }),
  );
  return { ok: true, valores: [...valores, ...novos], aviso: avisoDoRegistro(lidos, aPartirDe) };
}
