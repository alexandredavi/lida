// Protótipo da #12 (Aceitar convite e criar conta). O /fsf:dev troca por dados reais e apaga este arquivo.
import type { Pessoa } from "@/lib/types/acesso";
import type { ConviteAberto } from "@/lib/types/convite";
import type { Membro } from "@/lib/types/time";

export const CONVITE_ABERTO: ConviteAberto = {
  nome: "Renata Okabe",
  email: "renata.okabe@estudiopaineira.com.br",
  papel: "profissional",
  convidadoPor: "Bruno Carvalho",
  validoAte: "11/12",
};

// Quem aceitou o convite, já com a conta criada.
export const PESSOA_QUE_ACEITOU: Pessoa = {
  id: "mock-renata",
  nome: CONVITE_ABERTO.nome,
  email: CONVITE_ABERTO.email,
  papel: CONVITE_ABERTO.papel,
};

// O time visto por quem acabou de aceitar: ela aparece como ativa.
export const TIME_DEPOIS_DO_ACEITE: Membro[] = [
  {
    id: "mock-bruno",
    nome: "Bruno Carvalho",
    email: "bruno.carvalho@estudiopaineira.com.br",
    papel: "gestor",
    situacao: "ativo",
  },
  { ...PESSOA_QUE_ACEITOU, situacao: "ativo" },
  {
    id: "mock-lais",
    nome: "Laís Figueiredo",
    email: "lais.figueiredo@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "mock-tiago",
    nome: "Tiago Ferraz",
    email: "tiago@ferraz.dev",
    papel: "profissional",
    situacao: "convite-pendente",
    convidadoEm: "02/12",
  },
];
