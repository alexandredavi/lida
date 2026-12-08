// Protótipo da #15 (cadastrar projeto de um cliente) e da #17 (arquivar). O /fsf:dev troca por dados reais e apaga
// este arquivo. Os clientes são os de src/lib/mocks/clientes.ts (#14): os ids abaixo apontam para eles.
import type { Projeto } from "@/lib/types/projeto";

// ?estado=padrao: os projetos do Estúdio Paineira. A Transportadora Rota Sul, cadastrada em outubro, ainda não
// tem projetos: serve para ver o cliente sem projetos (AC-15.3).
export const PROJETOS_SIMULADOS: Projeto[] = [
  { id: "p-loja-serra-azul", clienteId: "c-serra-azul", nome: "Loja virtual", cadastradoEm: "03/03/2025" },
  // Arquivado sozinho: a linha de inverno saiu de catálogo e o cliente continua ativo (#17).
  {
    id: "p-rotulos-inverno",
    clienteId: "c-serra-azul",
    nome: "Rótulos da linha de inverno",
    cadastradoEm: "11/08/2025",
    arquivadoEm: "14/11/2026",
  },
  { id: "p-portal-pedidos", clienteId: "c-serra-azul", nome: "Portal de pedidos", cadastradoEm: "26/05/2026" },
  { id: "p-agendamento", clienteId: "c-amaral", nome: "Agendamento online", cadastradoEm: "18/06/2025" },
  { id: "p-prontuario", clienteId: "c-amaral", nome: "Prontuário integrado", cadastradoEm: "02/02/2026" },
  { id: "p-ambiente-aluno", clienteId: "c-saber-mais", nome: "Ambiente do aluno", cadastradoEm: "07/10/2025" },
  { id: "p-app-matricula", clienteId: "c-saber-mais", nome: "App de matrícula", cadastradoEm: "19/01/2026" },
  {
    id: "p-erp-academico",
    clienteId: "c-saber-mais",
    nome: "Migração do ERP acadêmico",
    cadastradoEm: "23/09/2026",
  },
  { id: "p-site-imoveis", clienteId: "c-casa-nativa", nome: "Site de imóveis", cadastradoEm: "21/01/2026" },
  {
    id: "p-provador-virtual",
    clienteId: "c-visao-clara",
    nome: "Provador virtual de armações",
    cadastradoEm: "06/05/2026",
  },
  // Arquivados junto com a Academia Corpo em Movimento (#17).
  {
    id: "p-app-treinos",
    clienteId: "c-corpo-movimento",
    nome: "App de treinos",
    cadastradoEm: "12/09/2025",
    arquivadoEm: "30/06/2026",
    arquivadoComCliente: true,
  },
  {
    id: "p-campanha-verao",
    clienteId: "c-corpo-movimento",
    nome: "Campanha de verão",
    cadastradoEm: "03/11/2025",
    arquivadoEm: "30/06/2026",
    arquivadoComCliente: true,
  },
  // Projetos internos (sem cliente): o estúdio paga as horas, mas não há o que cobrar de ninguém.
  { id: "p-interno-institucional", clienteId: null, nome: "Site institucional do estúdio", cadastradoEm: "12/02/2025" },
  { id: "p-interno-treinamento", clienteId: null, nome: "Treinamento e estudos", cadastradoEm: "14/04/2025" },
];
