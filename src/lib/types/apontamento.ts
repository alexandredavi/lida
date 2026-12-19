// Apontamento (#20, CAP-4): as horas que uma pessoa trabalhou num projeto, num dia. Entra no fechamento do mês
// (pagamento) e, se for faturável e o projeto tiver cliente, na cobrança do cliente.
export type Apontamento = {
  id: string;
  // O id da pessoa do time (src/lib/types/time.ts) que trabalhou.
  pessoaId: string;
  // O id do Projeto (src/lib/types/projeto.ts).
  projetoId: string;
  // aaaa-mm-dd: o dia trabalhado, no fuso de São Paulo.
  data: string;
  // Duração em minutos (inteiro, maior que zero).
  minutos: number;
  descricao: string;
  // false: entra no pagamento e fica fora da cobrança.
  faturavel: boolean;
};

// Uma linha da lista de horas: o apontamento com o nome do projeto e do cliente (que valem mesmo se o projeto foi
// arquivado depois, ou se a pessoa saiu dele). clienteNome null é projeto interno.
export type ApontamentoNaLista = Apontamento & { projetoNome: string; clienteNome: string | null };

// Uma opção do campo Projeto: só os projetos ativos em que a pessoa está alocada.
export type ProjetoParaApontar = {
  id: string;
  nome: string;
  // null é projeto interno: não tem cliente, então nada dele é cobrado.
  clienteNome: string | null;
};
