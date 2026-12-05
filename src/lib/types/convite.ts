import type { Papel } from "@/lib/types/acesso";

// O convite que a pessoa abre pelo link do e-mail (#12).
export type ConviteAberto = {
  nome: string;
  email: string;
  papel: Papel;
  convidadoPor: string;
  // Data de validade em dd/mm (já formatada pela página).
  validoAte: string;
};

// Por que um link de convite não serve mais. A tela mostra a mesma orientação para os dois.
export type MotivoConviteInvalido = "expirado" | "usado";
