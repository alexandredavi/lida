// Projeto de um cliente (#15): é nele que o time aponta as horas. Todo projeto pertence a exatamente um cliente (CAP-2).
export type Projeto = {
  id: string;
  // O id do Cliente (src/lib/types/cliente.ts) dono do projeto.
  clienteId: string;
  nome: string;
  // dd/mm/aaaa, já no fuso de São Paulo.
  cadastradoEm: string;
};
