// O timer da simulação do protótipo (#21), guardado no localStorage do navegador para sobreviver ao recarregar
// (AC-21.4). Na tela real, o /fsf:dev troca por um timer guardado no banco (o início fica no servidor).
import { useCallback, useSyncExternalStore } from "react";
import type { TimerRodando } from "@/lib/types/timer";

const PARADO = "parado";
const ouvintes = new Set<() => void>();

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  window.addEventListener("storage", ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", ouvinte);
  };
}

function ler(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return PARADO;
  }
}

// undefined: ainda no servidor (antes de montar). null: nada guardado. Senão, o timer (ou null se parado).
export function useTimerGuardado(chave: string): {
  guardado: TimerRodando | null | undefined;
  semNada: boolean;
  guardar: (timer: TimerRodando | null) => void;
} {
  const bruto = useSyncExternalStore(
    assinar,
    () => ler(chave),
    () => undefined,
  );
  const guardar = useCallback(
    (timer: TimerRodando | null) => {
      try {
        window.localStorage.setItem(chave, timer ? JSON.stringify(timer) : PARADO);
      } catch {
        // Sem localStorage (janela privada bloqueada): a simulação segue, só não sobrevive ao recarregar.
      }
      ouvintes.forEach((ouvinte) => ouvinte());
    },
    [chave],
  );
  if (bruto === undefined) return { guardado: undefined, semNada: false, guardar };
  if (bruto === null) return { guardado: null, semNada: true, guardar };
  return { guardado: bruto === PARADO ? null : lerTimer(bruto), semNada: false, guardar };
}

function lerTimer(bruto: string): TimerRodando | null {
  try {
    const t = JSON.parse(bruto) as TimerRodando;
    return typeof t.projetoId === "string" && typeof t.iniciadoEm === "string" ? t : null;
  } catch {
    return null;
  }
}

function assinarRelogio(ouvinte: () => void) {
  const intervalo = window.setInterval(ouvinte, 250);
  return () => window.clearInterval(intervalo);
}

// Agora, em segundos desde 1970, atualizado a cada segundo. null no servidor: o relógio só aparece no navegador.
export function useAgoraEmSegundos(): number | null {
  return useSyncExternalStore(
    assinarRelogio,
    () => Math.floor(Date.now() / 1000),
    () => null,
  );
}
