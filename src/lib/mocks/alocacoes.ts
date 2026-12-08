// Protótipo da #16 (alocar profissionais no projeto). O /fsf:dev troca por dados reais e apaga este arquivo.
// Os projetos são os de src/lib/mocks/projetos.ts; as pessoas, o time do Estúdio Paineira.
import { PESSOA_DO_PROTOTIPO } from "@/lib/prototipo";
import type { Alocacao } from "@/lib/types/alocacao";
import type { Membro } from "@/lib/types/time";

// O time inteiro, como a tela de Time mostra. Só quem está ativo pode ser alocado (AC-16.3): o Otávio Nunes
// (inativo desde outubro) e a Fernanda Siqueira (convite ainda não aceito) nunca aparecem entre as opções.
export const TIME_SIMULADO: Membro[] = [
  { ...PESSOA_DO_PROTOTIPO, situacao: "ativo" },
  {
    id: "m-ana-ferreira",
    nome: "Ana Paula Ferreira",
    email: "ana.ferreira@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "m-caio-mendes",
    nome: "Caio Mendes",
    email: "caio.mendes@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "m-fernanda-siqueira",
    nome: "Fernanda Siqueira",
    email: "fernanda.siqueira@gmail.com",
    papel: "profissional",
    situacao: "convite-pendente",
    convidadoEm: "04/12",
  },
  {
    id: "m-juliana-toledo",
    nome: "Juliana Toledo",
    email: "juliana.toledo@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "m-leticia-prado",
    nome: "Letícia Prado",
    email: "leticia.prado@estudiopaineira.com.br",
    papel: "gestor",
    situacao: "ativo",
  },
  {
    id: "m-marcos-lima",
    nome: "Marcos Vinícius Lima",
    email: "marcos.lima@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "m-otavio-nunes",
    nome: "Otávio Nunes",
    email: "otavio.nunes@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "inativo",
    desativadoEm: "14/10",
  },
  {
    id: "m-rafael-okamoto",
    nome: "Rafael Okamoto",
    email: "rafael.okamoto@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
];

// ?estado=padrao: o Portal de pedidos tem três pessoas; a Ana Paula Ferreira está livre para ser alocada (AC-16.1).
// A Migração do ERP acadêmico, cadastrada em setembro, ainda não tem ninguém.
export const ALOCACOES_SIMULADAS: Alocacao[] = [
  { projetoId: "p-portal-pedidos", pessoaId: "m-caio-mendes", alocadoEm: "27/05/2026" },
  { projetoId: "p-portal-pedidos", pessoaId: "m-juliana-toledo", alocadoEm: "02/06/2026" },
  { projetoId: "p-portal-pedidos", pessoaId: "m-rafael-okamoto", alocadoEm: "17/09/2026" },
  { projetoId: "p-loja-serra-azul", pessoaId: "m-juliana-toledo", alocadoEm: "05/03/2025" },
  { projetoId: "p-rotulos-inverno", pessoaId: "m-marcos-lima", alocadoEm: "13/08/2025" },
  { projetoId: "p-agendamento", pessoaId: "m-ana-ferreira", alocadoEm: "23/06/2025" },
  { projetoId: "p-prontuario", pessoaId: "m-ana-ferreira", alocadoEm: "04/02/2026" },
  { projetoId: "p-prontuario", pessoaId: "m-marcos-lima", alocadoEm: "04/02/2026" },
  { projetoId: "p-prontuario", pessoaId: "m-otavio-nunes", alocadoEm: "09/02/2026" },
  { projetoId: "p-ambiente-aluno", pessoaId: "m-rafael-okamoto", alocadoEm: "08/10/2025" },
  { projetoId: "p-app-matricula", pessoaId: "m-caio-mendes", alocadoEm: "20/01/2026" },
  { projetoId: "p-site-imoveis", pessoaId: "m-leticia-prado", alocadoEm: "26/01/2026" },
  { projetoId: "p-provador-virtual", pessoaId: "m-marcos-lima", alocadoEm: "11/05/2026" },
  { projetoId: "p-app-treinos", pessoaId: "m-caio-mendes", alocadoEm: "15/09/2025" },
  { projetoId: "p-interno-institucional", pessoaId: "m-juliana-toledo", alocadoEm: "12/02/2025" },
  { projetoId: "p-interno-treinamento", pessoaId: "m-ana-ferreira", alocadoEm: "14/04/2025" },
  { projetoId: "p-interno-treinamento", pessoaId: "m-caio-mendes", alocadoEm: "14/04/2025" },
];
