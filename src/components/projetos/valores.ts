// O que a simulação do valor hora (#18 e #19, só com ?estado= fora da produção) ainda aplica em memória. As regras
// de verdade estão em src/lib/domain/valores-hora.ts; este arquivo some quando a simulação sair.
import { lerData, lerReais } from "@/lib/domain/valores-hora";
import { dataDoIso, reais } from "@/lib/formato";
import type { TipoDeValor, ValorHora } from "@/lib/types/valor-hora";
import { idSimulado } from "./simulacao";

export const NOME_DO_TIPO: Record<TipoDeValor, string> = { pago: "valor pago", cobrado: "valor cobrado" };

export type ErrosDoRegistro = Partial<Record<TipoDeValor | "data" | "geral", string>>;

export type ResultadoDoRegistro =
  | { ok: true; valores: ValorHora[]; novos: ValorHora[]; aPartirDe: string }
  | { ok: false; erros: ErrosDoRegistro };

// Registra um ou os dois valores a partir da data. Tudo ou nada: com um erro em qualquer campo, nenhum valor é
// registrado. `comCobrado` é falso no projeto interno (não se cobra de ninguém).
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
          : leitura.motivo === "alto"
            ? `O ${nome} é alto demais. Informe um valor menor, como 84,50.`
            : `Informe o ${nome} em reais, como 84,50.`;
      continue;
    }
    if (aPartirDe && valores.some((v) => v.pessoaId === pedido.pessoaId && v.tipo === tipo && v.aPartirDe === aPartirDe)) {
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
export function avisoDoRegistro(gravados: { tipo: TipoDeValor; centavos: number }[], aPartirDe: string): string {
  const oQue = gravados.map((v) => `${NOME_DO_TIPO[v.tipo]} de ${reais(v.centavos)}`).join(" e ");
  return `Registrado: ${oQue} a partir de ${dataDoIso(aPartirDe)}. As horas de antes dessa data não mudam.`;
}
