// Cliente da empresa: a raiz dos projetos (#15) e da cobrança (CAP-6).
export type Cliente = {
  id: string;
  nome: string;
  // dd/mm/aaaa, já no fuso de São Paulo.
  cadastradoEm: string;
};
