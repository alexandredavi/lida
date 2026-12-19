// Valor hora (#18 e #19, CAP-3): para cada pessoa em cada projeto, o valor pago à pessoa e o valor cobrado do
// cliente, cada um com a data a partir da qual vale. Um reajuste é um valor novo com data nova: o anterior continua
// valendo até a véspera, e os meses passados não mudam. Projeto interno (sem cliente) só tem valor pago.

export type TipoDeValor = "pago" | "cobrado";

export type ValorHora = {
  id: string;
  projetoId: string;
  // O id da pessoa do time (src/lib/types/time.ts).
  pessoaId: string;
  tipo: TipoDeValor;
  // Em centavos, para não arredondar nada no caminho (R$ 84,50 = 8450).
  centavos: number;
  // aaaa-mm-dd: o primeiro dia em que o valor vale.
  aPartirDe: string;
};

// Uma linha do histórico: o valor e até quando ele valeu (a véspera do próximo do mesmo tipo).
export type PeriodoDeValor<T = ValorHora> = {
  valor: T;
  // aaaa-mm-dd, ou null quando nenhum valor posterior o substitui.
  ate: string | null;
  situacao: "encerrado" | "em-vigor" | "programado";
};
