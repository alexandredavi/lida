import type { Papel, Pessoa } from "@/lib/types/acesso";

export type SituacaoMembro = "ativo" | "convite-pendente";

export type Membro = Pessoa & {
  situacao: SituacaoMembro;
  // Data do convite em dd/mm, só para quem ainda não aceitou.
  convidadoEm?: string;
};

export type NovoConvite = {
  nome: string;
  email: string;
  papel: Papel;
};

export type ResultadoConvite =
  | { ok: true; membro: Membro }
  | { ok: false; motivo: "ja-no-time" | "convite-pendente"; email: string };
