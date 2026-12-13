// Regras do valor hora (#18 e #19) que as telas simuladas aplicam em memória. O /fsf:dev leva as regras para
// src/lib/domain e o banco; este arquivo some junto com os mocks.
import { dataDoIso, reais } from "@/lib/formato";
import type { PeriodoDeValor, TipoDeValor, ValorHora } from "@/lib/types/valor-hora";
import { idSimulado } from "./simulacao";

export const NOME_DO_TIPO: Record<TipoDeValor, string> = { pago: "valor pago", cobrado: "valor cobrado" };

function doTipo(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor): ValorHora[] {
  return valores
    .filter((v) => v.pessoaId === pessoaId && v.tipo === tipo)
    .sort((a, b) => a.aPartirDe.localeCompare(b.aPartirDe));
}

// O valor que vale no dia: o de data mais recente que já começou.
export function valorEmVigor(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor, dia: string): ValorHora | null {
  return doTipo(valores, pessoaId, tipo).filter((v) => v.aPartirDe <= dia).pop() ?? null;
}

// O próximo reajuste já registrado, que ainda não começou.
export function valorProgramado(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor, dia: string): ValorHora | null {
  return doTipo(valores, pessoaId, tipo).find((v) => v.aPartirDe > dia) ?? null;
}

// A véspera de um dia aaaa-mm-dd.
export function diaAnterior(iso: string): string {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia - 1)).toISOString().slice(0, 10);
}

// AC-19.1: cada valor vale até a véspera do seguinte do mesmo tipo. Do mais novo para o mais antigo.
export function historico(valores: ValorHora[], pessoaId: string, tipo: TipoDeValor, dia: string): PeriodoDeValor[] {
  const lista = doTipo(valores, pessoaId, tipo);
  return lista
    .map((valor, i): PeriodoDeValor => {
      const seguinte = lista[i + 1];
      const ate = seguinte ? diaAnterior(seguinte.aPartirDe) : null;
      const situacao = valor.aPartirDe > dia ? "programado" : ate !== null && ate < dia ? "encerrado" : "em-vigor";
      return { valor, ate, situacao };
    })
    .reverse();
}

type Leitura<T> = { ok: true; valor: T } | { ok: false; motivo: "vazio" | "formato" | "zero" };

// "84,50", "84,5", "84", "1.287,40" ou "R$ 84,50" → centavos.
export function lerReais(texto: string): Leitura<number> {
  const limpo = texto.replace(/R\$/i, "").replace(/\s/g, "");
  if (!limpo) return { ok: false, motivo: "vazio" };
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return { ok: false, motivo: "formato" };
  const [inteiro, decimal = ""] = limpo.replace(/\./g, "").split(",");
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
  if (centavos <= 0) return { ok: false, motivo: "zero" };
  return { ok: true, valor: centavos };
}

// "01/02/2027" ou "01022027" → "2027-02-01". Confere se o dia existe (31/02 não passa).
export function lerData(texto: string): string | null {
  const m = /^(\d{2})\/?(\d{2})\/?(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [, dia, mes, ano] = m;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  const iso = `${ano}-${mes}-${dia}`;
  return data.toISOString().slice(0, 10) === iso ? iso : null;
}

export type ErrosDoRegistro = Partial<Record<TipoDeValor | "data" | "geral", string>>;

export type ResultadoDoRegistro =
  | { ok: true; valores: ValorHora[]; novos: ValorHora[]; aPartirDe: string }
  | { ok: false; erros: ErrosDoRegistro };

// AC-18.1, AC-18.2, AC-19.1 e AC-19.2: registra um ou os dois valores a partir da data. Tudo ou nada: com um erro
// em qualquer campo, nenhum valor é registrado. `comCobrado` é falso no projeto interno (não se cobra de ninguém).
export function registrarValores(
  valores: ValorHora[],
  pedido: { projetoId: string; pessoaId: string; pago: string; cobrado: string; data: string; comCobrado: boolean },
): ResultadoDoRegistro {
  const erros: ErrosDoRegistro = {};
  const aPartirDe = lerData(pedido.data);
  if (!aPartirDe) erros.data = "Informe a data no formato dd/mm/aaaa, como 01/02/2027.";

  const tipos: TipoDeValor[] = pedido.comCobrado ? ["pago", "cobrado"] : ["pago"];
  const lidos: { tipo: TipoDeValor; centavos: number }[] = [];
  let algum = false;
  for (const tipo of tipos) {
    const leitura = lerReais(tipo === "pago" ? pedido.pago : pedido.cobrado);
    if (!leitura.ok && leitura.motivo === "vazio") continue;
    algum = true;
    const nome = NOME_DO_TIPO[tipo];
    if (!leitura.ok) {
      erros[tipo] =
        leitura.motivo === "zero"
          ? `O ${nome} precisa ser maior que zero.`
          : `Informe o ${nome} em reais, como 84,50.`;
      continue;
    }
    if (aPartirDe && doTipo(valores, pedido.pessoaId, tipo).some((v) => v.aPartirDe === aPartirDe)) {
      erros[tipo] = `Já existe ${nome} vigente a partir de ${dataDoIso(aPartirDe)}. Escolha outra data.`;
      continue;
    }
    lidos.push({ tipo, centavos: leitura.valor });
  }
  if (!algum) {
    erros.geral = pedido.comCobrado
      ? "Preencha o valor pago, o valor cobrado ou os dois."
      : "Preencha o valor pago.";
  }
  if (Object.keys(erros).length > 0 || !aPartirDe) return { ok: false, erros };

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
  return { ok: true, valores: [...valores, ...novos], novos, aPartirDe };
}

// A frase do role="status" depois de registrar: o que mudou e que o passado não muda.
export function avisoDoRegistro(novos: ValorHora[], aPartirDe: string): string {
  const partes = novos.map((v) => `${NOME_DO_TIPO[v.tipo]} de ${reais(v.centavos)}`);
  const oQue = partes.join(" e ");
  return `Registrado: ${oQue} a partir de ${dataDoIso(aPartirDe)}. As horas de antes dessa data não mudam.`;
}
