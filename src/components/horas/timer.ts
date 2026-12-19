// Regras puras do timer (#21) na simulação do protótipo. O /fsf:dev leva para src/lib/domain/ com testes.

// 2712 → "00:45:12". Passa de 99 horas? Continua contando ("100:00:00").
export function relogio(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor((s % 3600) / 60);
  return [horas, minutos, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

// A duração do apontamento que o timer gera: arredondada ao minuto mais próximo (00:45:12 → 45; 00:45:31 → 46).
export function minutosDoTimer(segundos: number): number {
  return Math.round(Math.max(0, segundos) / 60);
}

// Quanto o tempo já rendeu, em centavos, pelo valor pago por hora (00:45:12 a R$ 84,50/h → 6366).
export function valorAteAgora(segundos: number, centavosPorHora: number): number {
  return Math.round((Math.max(0, segundos) * centavosPorHora) / 3600);
}

// Segundos entre o início (ISO) e agora (em segundos desde 1970).
export function segundosDesde(iniciadoEm: string, agoraEmSegundos: number): number {
  return Math.max(0, agoraEmSegundos - Math.floor(Date.parse(iniciadoEm) / 1000));
}
