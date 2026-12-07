import type { Pessoa } from "@/lib/types/acesso";

export type SituacaoMembro = "ativo" | "convite-pendente" | "inativo";

export type Membro = Pessoa & {
  situacao: SituacaoMembro;
  // Data do convite em dd/mm (já formatada pela página), só para quem ainda não aceitou.
  convidadoEm?: string;
  // Data da desativação em dd/mm, só para quem está inativo (#13).
  desativadoEm?: string;
};
