// A descrição que a pessoa escreve enquanto o timer corre (#21). Não vai para o banco: fica no localStorage do
// navegador, só como conveniência para sobreviver ao recarregar (AC-21.4), e chega ao servidor ao parar.
import { useCallback, useSyncExternalStore } from "react";

const ouvintes = new Set<() => void>();

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  window.addEventListener("storage", ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", ouvinte);
  };
}

function ler(chave: string): string {
  try {
    return window.localStorage.getItem(chave) ?? "";
  } catch {
    return memoria.get(chave) ?? "";
  }
}

// Sem localStorage (janela privada bloqueada): a descrição vive só enquanto a página está aberta.
const memoria = new Map<string, string>();

export function chaveDaDescricao(iniciadoEm: string): string {
  return `lida-timer-descricao:${iniciadoEm}`;
}

export function useDescricaoGuardada(chave: string): [string, (descricao: string) => void, () => void] {
  const descricao = useSyncExternalStore(
    assinar,
    () => ler(chave),
    () => "",
  );
  const guardar = useCallback(
    (texto: string) => {
      memoria.set(chave, texto);
      try {
        window.localStorage.setItem(chave, texto);
      } catch {
        // Fica só na memória.
      }
      ouvintes.forEach((ouvinte) => ouvinte());
    },
    [chave],
  );
  const esquecer = useCallback(() => {
    memoria.delete(chave);
    try {
      window.localStorage.removeItem(chave);
    } catch {
      // Nada guardado.
    }
    ouvintes.forEach((ouvinte) => ouvinte());
  }, [chave]);
  return [descricao, guardar, esquecer];
}
