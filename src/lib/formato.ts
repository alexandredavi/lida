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
