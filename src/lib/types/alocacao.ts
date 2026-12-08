// Alocação (#16): quem atua em cada projeto. Só quem está alocado aponta horas no projeto (CAP-2), e só pessoas
// ativas podem ser alocadas. O valor hora da alocação é da #18, fora daqui.
export type Alocacao = {
  projetoId: string;
  // O id da pessoa do time (src/lib/types/time.ts).
  pessoaId: string;
  // dd/mm/aaaa, já no fuso de São Paulo.
  alocadoEm: string;
};
