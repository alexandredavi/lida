// Formatos de exibição. Datas ficam em UTC no banco e aparecem no fuso de São Paulo.
const FUSO = "America/Sao_Paulo";

const dataPorExtenso = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: FUSO,
});

// Ex.: "Quarta-feira, 2 de dezembro de 2026".
export function hojePorExtenso(agora: Date = new Date()): string {
  const texto = dataPorExtenso.format(agora);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const diaEMes = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: FUSO });

const diaMesEAno = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: FUSO,
});

// Ex.: "02/12/2026".
export function dataCompleta(data: Date): string {
  return diaMesEAno.format(data);
}

// Ex.: "02/12".
export function dataCurta(data: Date): string {
  return diaEMes.format(data);
}

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// Ex.: 128740 → "R$ 1.287,40" (o espaço depois de "R$" não quebra a linha).
export function reais(centavos: number): string {
  return moeda.format(centavos / 100);
}

const diaIso = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: FUSO });

// O dia de hoje em São Paulo, como aaaa-mm-dd (a forma das datas de vigência).
export function hojeIso(agora: Date = new Date()): string {
  return diaIso.format(agora);
}

// Ex.: "2026-12-01" → "01/12/2026".
export function dataDoIso(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}
