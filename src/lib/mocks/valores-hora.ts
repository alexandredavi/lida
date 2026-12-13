// Protótipo da #18 (definir valor pago e cobrado) e da #19 (reajustar a partir de uma data). Só alimenta
// /projetos/[id]?estado= e /projetos/[id]/pessoas/[pessoaId]?estado= fora da produção. O /fsf:dev troca por dados
// reais e apaga este arquivo. Projetos e pessoas são os de src/lib/mocks/projetos.ts e src/lib/mocks/alocacoes.ts.
import type { ValorHora } from "@/lib/types/valor-hora";

// ?estado=padrao, no Portal de pedidos:
// - Caio Mendes está alocado sem nenhum valor (AC-18.3); é nele que se define o primeiro par de valores (AC-18.1).
// - Juliana Toledo tem os dois valores desde que entrou: é nela que se registra um reajuste (AC-19.1).
// - Rafael Okamoto já tem um reajuste do valor pago programado para 01/01/2027: registrar outro valor pago nessa
//   mesma data é o conflito (AC-19.2).
export const VALORES_HORA_SIMULADOS: ValorHora[] = [
  { id: "v-01", projetoId: "p-portal-pedidos", pessoaId: "m-juliana-toledo", tipo: "pago", centavos: 8450, aPartirDe: "2026-06-02" },
  { id: "v-02", projetoId: "p-portal-pedidos", pessoaId: "m-juliana-toledo", tipo: "cobrado", centavos: 16340, aPartirDe: "2026-06-02" },
  { id: "v-03", projetoId: "p-portal-pedidos", pessoaId: "m-rafael-okamoto", tipo: "pago", centavos: 7275, aPartirDe: "2026-09-17" },
  { id: "v-04", projetoId: "p-portal-pedidos", pessoaId: "m-rafael-okamoto", tipo: "pago", centavos: 7840, aPartirDe: "2027-01-01" },
  { id: "v-05", projetoId: "p-portal-pedidos", pessoaId: "m-rafael-okamoto", tipo: "cobrado", centavos: 14880, aPartirDe: "2026-09-17" },

  // Loja virtual: a Juliana já teve um reajuste em março, para o histórico ter mais de uma linha por tipo.
  { id: "v-06", projetoId: "p-loja-serra-azul", pessoaId: "m-juliana-toledo", tipo: "pago", centavos: 6835, aPartirDe: "2025-03-05" },
  { id: "v-07", projetoId: "p-loja-serra-azul", pessoaId: "m-juliana-toledo", tipo: "pago", centavos: 7615, aPartirDe: "2026-03-01" },
  { id: "v-08", projetoId: "p-loja-serra-azul", pessoaId: "m-juliana-toledo", tipo: "cobrado", centavos: 13470, aPartirDe: "2025-03-05" },
  { id: "v-09", projetoId: "p-loja-serra-azul", pessoaId: "m-juliana-toledo", tipo: "cobrado", centavos: 14590, aPartirDe: "2026-03-01" },

  { id: "v-10", projetoId: "p-rotulos-inverno", pessoaId: "m-marcos-lima", tipo: "pago", centavos: 6930, aPartirDe: "2025-08-13" },
  { id: "v-11", projetoId: "p-rotulos-inverno", pessoaId: "m-marcos-lima", tipo: "cobrado", centavos: 12760, aPartirDe: "2025-08-13" },
  { id: "v-12", projetoId: "p-agendamento", pessoaId: "m-ana-ferreira", tipo: "pago", centavos: 7930, aPartirDe: "2025-06-23" },
  { id: "v-13", projetoId: "p-agendamento", pessoaId: "m-ana-ferreira", tipo: "cobrado", centavos: 15400, aPartirDe: "2025-06-23" },

  // Prontuário integrado: a Ana tem só o valor pago (falta o cobrado); o Otávio, inativo, segue com o histórico.
  { id: "v-14", projetoId: "p-prontuario", pessoaId: "m-ana-ferreira", tipo: "pago", centavos: 8275, aPartirDe: "2026-02-04" },
  { id: "v-15", projetoId: "p-prontuario", pessoaId: "m-marcos-lima", tipo: "pago", centavos: 9120, aPartirDe: "2026-02-04" },
  { id: "v-16", projetoId: "p-prontuario", pessoaId: "m-marcos-lima", tipo: "cobrado", centavos: 17850, aPartirDe: "2026-02-04" },
  { id: "v-17", projetoId: "p-prontuario", pessoaId: "m-otavio-nunes", tipo: "pago", centavos: 6540, aPartirDe: "2026-02-09" },
  { id: "v-18", projetoId: "p-prontuario", pessoaId: "m-otavio-nunes", tipo: "cobrado", centavos: 11990, aPartirDe: "2026-02-09" },

  { id: "v-19", projetoId: "p-ambiente-aluno", pessoaId: "m-rafael-okamoto", tipo: "pago", centavos: 7160, aPartirDe: "2025-10-08" },
  { id: "v-20", projetoId: "p-ambiente-aluno", pessoaId: "m-rafael-okamoto", tipo: "cobrado", centavos: 13945, aPartirDe: "2025-10-08" },
  { id: "v-21", projetoId: "p-app-matricula", pessoaId: "m-caio-mendes", tipo: "pago", centavos: 8815, aPartirDe: "2026-01-20" },
  { id: "v-22", projetoId: "p-app-matricula", pessoaId: "m-caio-mendes", tipo: "cobrado", centavos: 16630, aPartirDe: "2026-01-20" },
  { id: "v-23", projetoId: "p-site-imoveis", pessoaId: "m-leticia-prado", tipo: "pago", centavos: 10475, aPartirDe: "2026-01-26" },
  { id: "v-24", projetoId: "p-site-imoveis", pessoaId: "m-leticia-prado", tipo: "cobrado", centavos: 19820, aPartirDe: "2026-01-26" },
  { id: "v-25", projetoId: "p-provador-virtual", pessoaId: "m-marcos-lima", tipo: "pago", centavos: 9120, aPartirDe: "2026-05-11" },
  { id: "v-26", projetoId: "p-provador-virtual", pessoaId: "m-marcos-lima", tipo: "cobrado", centavos: 18340, aPartirDe: "2026-05-11" },
  { id: "v-27", projetoId: "p-app-treinos", pessoaId: "m-caio-mendes", tipo: "pago", centavos: 8160, aPartirDe: "2025-09-15" },
  { id: "v-28", projetoId: "p-app-treinos", pessoaId: "m-caio-mendes", tipo: "cobrado", centavos: 15275, aPartirDe: "2025-09-15" },

  // Projetos internos: só valor pago, porque não se cobra de ninguém.
  { id: "v-29", projetoId: "p-interno-institucional", pessoaId: "m-juliana-toledo", tipo: "pago", centavos: 6115, aPartirDe: "2025-02-12" },
  { id: "v-30", projetoId: "p-interno-treinamento", pessoaId: "m-ana-ferreira", tipo: "pago", centavos: 5480, aPartirDe: "2025-04-14" },
];
