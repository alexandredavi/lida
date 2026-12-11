// Alocação (#16): quem atua em cada projeto. Só quem está alocado aponta horas no projeto (CAP-2), e só pessoas
// ativas podem ser alocadas. O valor hora da alocação é da #18, fora daqui.
import type { Papel } from "@/lib/types/acesso";

// A alocação como o protótipo a simula (src/lib/mocks/alocacoes.ts).
export type Alocacao = {
  projetoId: string;
  // O id da pessoa do time (src/lib/types/time.ts).
  pessoaId: string;
  // dd/mm/aaaa, já no fuso de São Paulo.
  alocadoEm: string;
};

// Uma pessoa na tabela "Pessoas no projeto". Quem foi desativado depois de alocado segue na lista, com `ativo: false`.
export type PessoaDoProjeto = {
  id: string;
  nome: string;
  papel: Papel;
  ativo: boolean;
  // dd/mm/aaaa, já no fuso de São Paulo.
  alocadaEm: string;
};

// Uma opção do campo Pessoa: só pessoas ativas que ainda não estão no projeto.
export type OpcaoDePessoa = { id: string; nome: string; papel: Papel };
