// O relógio do timer (#21) na tela: parte dos `segundos` que o servidor mediu e soma o tempo desde que a tela
// recebeu essa leitura. Não usa o relógio do computador para saber quando o timer começou: adiantado ou atrasado,
// ele não muda o que a pessoa vê. Recarregar relê do servidor (AC-21.4).
import { useSyncExternalStore } from "react";
import type { TimerRodando } from "@/lib/types/timer";

// Quando a tela recebeu cada leitura do servidor (início + segundos medidos), em ms do relógio local. Só a
// diferença entre dois instantes locais entra na conta.
const recebidas = new Map<string, number>();

function assinarRelogio(ouvinte: () => void) {
  const intervalo = window.setInterval(ouvinte, 250);
  return () => window.clearInterval(intervalo);
}

function segundosAgora(timer: Pick<TimerRodando, "iniciadoEm" | "segundos">): number {
  const chave = `${timer.iniciadoEm}|${timer.segundos}`;
  let recebidaEm = recebidas.get(chave);
  if (recebidaEm === undefined) {
    recebidaEm = Date.now();
    recebidas.set(chave, recebidaEm);
  }
  return timer.segundos + Math.max(0, Math.floor((Date.now() - recebidaEm) / 1000));
}

// Os segundos do timer, atualizados a cada segundo. Sem timer, 0. No servidor, os segundos da leitura.
export function useSegundosCorrendo(timer: Pick<TimerRodando, "iniciadoEm" | "segundos"> | null): number {
  return useSyncExternalStore(
    assinarRelogio,
    () => (timer ? segundosAgora(timer) : 0),
    () => timer?.segundos ?? 0,
  );
}
