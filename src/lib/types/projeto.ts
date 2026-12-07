// Projeto (#15): é nele que o time aponta as horas. Um projeto pertence a um cliente ou, sem cliente, é um projeto
// interno do estúdio (CAP-2): entra no fechamento do mês (pagamento) e fica fora da cobrança por cliente.
export type Projeto = {
  id: string;
  // O id do Cliente (src/lib/types/cliente.ts) dono do projeto; null é projeto interno.
  clienteId: string | null;
  nome: string;
  // dd/mm/aaaa, já no fuso de São Paulo.
  cadastradoEm: string;
};
