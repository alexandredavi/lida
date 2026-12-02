// Sessão simulada do protótipo, guardada no sessionStorage da aba. O /fsf:dev troca pela sessão da solução de autenticação.
import type { Pessoa } from "@/lib/types/acesso";

const CHAVE = "lida:sessao-prototipo";
const EVENTO = "lida:sessao-mudou";

export function lerSessaoBruta(): string | null {
  try {
    return window.sessionStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export function interpretarSessao(bruta: string | null): Pessoa | null {
  if (!bruta) return null;
  try {
    return JSON.parse(bruta) as Pessoa;
  } catch {
    return null;
  }
}

export function gravarSessao(pessoa: Pessoa) {
  try {
    window.sessionStorage.setItem(CHAVE, JSON.stringify(pessoa));
  } finally {
    window.dispatchEvent(new Event(EVENTO));
  }
}

export function apagarSessao() {
  try {
    window.sessionStorage.removeItem(CHAVE);
  } finally {
    window.dispatchEvent(new Event(EVENTO));
  }
}

export function assinarSessao(aoMudar: () => void) {
  window.addEventListener(EVENTO, aoMudar);
  window.addEventListener("storage", aoMudar);
  window.addEventListener("pageshow", aoMudar);
  return () => {
    window.removeEventListener(EVENTO, aoMudar);
    window.removeEventListener("storage", aoMudar);
    window.removeEventListener("pageshow", aoMudar);
  };
}
