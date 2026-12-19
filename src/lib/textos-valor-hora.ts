// Os textos de tela do valor hora (#18), em PT-BR: a action e a simulação do protótipo dizem a mesma coisa. O domínio
// só devolve códigos por campo; quem traduz é daqui.
import type { CamposDoRegistro, CodigoDeCampo } from "@/lib/domain/valores-hora";
import { dataDoIso, reais } from "@/lib/formato";
import type { TipoDeValor } from "@/lib/types/valor-hora";

export type ErrosPorCampo = Partial<Record<"pago" | "cobrado" | "data" | "geral", string>>;

export const NOME_DO_TIPO: Record<TipoDeValor, string> = { pago: "valor pago", cobrado: "valor cobrado" };

export function textoDoCampo(tipo: TipoDeValor, codigo: CodigoDeCampo, aPartirDe?: string): string {
  const nome = NOME_DO_TIPO[tipo];
  if (codigo === "zero") return `O ${nome} precisa ser maior que zero.`;
  if (codigo === "limite") return `O ${nome} não pode passar de R$ 100.000,00.`;
  if (codigo === "conflito") {
    return `Já existe ${nome} vigente a partir de ${aPartirDe ? dataDoIso(aPartirDe) : "essa data"}. Escolha outra data.`;
  }
  return `Informe o ${nome} em reais, como 84,50.`;
}

// `comCobrado` é falso no projeto interno: a mensagem geral fala só do valor pago.
export function textosDeValidacao(campos: CamposDoRegistro, comCobrado: boolean): ErrosPorCampo {
  const textos: ErrosPorCampo = {};
  if (campos.pago) textos.pago = textoDoCampo("pago", campos.pago);
  if (campos.cobrado) textos.cobrado = textoDoCampo("cobrado", campos.cobrado);
  if (campos.data) textos.data = "Informe a data no formato dd/mm/aaaa, como 01/02/2027.";
  if (campos.geral) {
    textos.geral = comCobrado ? "Preencha o valor pago, o valor cobrado ou os dois." : "Preencha o valor pago.";
  }
  return textos;
}

// A frase do role="status" depois de registrar: o que mudou e que o passado não muda.
export function avisoDoRegistro(registrados: { tipo: TipoDeValor; centavos: number }[], aPartirDe: string): string {
  const partes = registrados.map((r) => `${NOME_DO_TIPO[r.tipo]} de ${reais(r.centavos)}`);
  return `Registrado: ${partes.join(" e ")} a partir de ${dataDoIso(aPartirDe)}. As horas de antes dessa data não mudam.`;
}
