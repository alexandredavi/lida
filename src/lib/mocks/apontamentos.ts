// Protótipo da #20 (lançar horas): só alimenta /horas?estado= fora da produção. O /fsf:dev troca por dados reais e
// apaga este arquivo. Quem aponta é a profissional da simulação, Juliana Toledo (src/lib/prototipo.ts), alocada no
// Portal de pedidos e na Loja virtual (Cervejaria Serra Azul) e no Site institucional do estúdio (interno), como em
// src/lib/mocks/alocacoes.ts. Os Rótulos da linha de inverno estão arquivados e ela não está neles: nunca aparecem.
import type { Apontamento } from "@/lib/types/apontamento";

const JULIANA = "m-juliana-toledo";

// ?estado=padrao: as horas que a Juliana já lançou em dezembro. O 02/12 já tem uma entrada, para ver o lançamento
// do AC-20.1 entrar num dia que já existe. O retrabalho do banner foi marcado como não faturável (AC-20.2).
export const APONTAMENTOS_SIMULADOS: Apontamento[] = [
  {
    id: "a-1712-frete",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-17",
    minutos: 192,
    descricao: "Ajuste no cálculo de frete por CEP",
    faturavel: true,
  },
  {
    id: "a-1712-checkout",
    pessoaId: JULIANA,
    projetoId: "p-loja-serra-azul",
    data: "2026-12-17",
    minutos: 65,
    descricao: "Revisão do checkout com o cliente",
    faturavel: true,
  },
  {
    id: "a-1612-erp",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-16",
    minutos: 277,
    descricao: "Integração com o ERP: retorno do status dos pedidos",
    faturavel: true,
  },
  {
    id: "a-1612-portfolio",
    pessoaId: JULIANA,
    projetoId: "p-interno-institucional",
    data: "2026-12-16",
    minutos: 50,
    descricao: "Atualização do portfólio no site do estúdio",
    faturavel: false,
  },
  {
    id: "a-1512-filtro",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-15",
    minutos: 138,
    descricao: "Correção do filtro por status no painel de pedidos",
    faturavel: true,
  },
  {
    id: "a-1512-banner",
    pessoaId: JULIANA,
    projetoId: "p-loja-serra-azul",
    data: "2026-12-15",
    minutos: 82,
    descricao: "Retrabalho no banner de Natal depois da troca de fornecedor",
    faturavel: false,
  },
  {
    id: "a-1112-lote",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-11",
    minutos: 303,
    descricao: "Testes da importação de pedidos em lote",
    faturavel: true,
  },
  {
    id: "a-1012-cupom",
    pessoaId: JULIANA,
    projetoId: "p-loja-serra-azul",
    data: "2026-12-10",
    minutos: 161,
    descricao: "Cupom de frete grátis acima de R$ 249,90",
    faturavel: true,
  },
  {
    id: "a-0912-alinhamento",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-09",
    minutos: 95,
    descricao: "Alinhamento semanal com o time da Serra Azul",
    faturavel: true,
  },
  {
    id: "a-0812-acessibilidade",
    pessoaId: JULIANA,
    projetoId: "p-interno-institucional",
    data: "2026-12-08",
    minutos: 125,
    descricao: "Estudo de acessibilidade em formulários",
    faturavel: false,
  },
  {
    id: "a-0412-detalhe",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-04",
    minutos: 228,
    descricao: "Tela de detalhes do pedido",
    faturavel: true,
  },
  {
    id: "a-0212-estoque",
    pessoaId: JULIANA,
    projetoId: "p-loja-serra-azul",
    data: "2026-12-02",
    minutos: 105,
    descricao: "Estoque mínimo por variação de produto",
    faturavel: true,
  },
  {
    id: "a-0112-requisitos",
    pessoaId: JULIANA,
    projetoId: "p-portal-pedidos",
    data: "2026-12-01",
    minutos: 147,
    descricao: "Levantamento de requisitos do relatório de vendas",
    faturavel: true,
  },
];
