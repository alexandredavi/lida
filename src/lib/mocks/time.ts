// Protótipo da #13 (desativar e reativar uma pessoa). O /fsf:dev troca por dados reais e apaga este arquivo.
import { PESSOA_DO_PROTOTIPO } from "@/lib/prototipo";
import type { Pessoa } from "@/lib/types/acesso";
import type { Membro } from "@/lib/types/time";

// O gestor da simulação é a mesma pessoa que o cabeçalho mostra no modo protótipo, sem login.
export const GESTOR_SIMULADO: Pessoa = PESSOA_DO_PROTOTIPO;

const ANA: Membro = {
  id: "p-ana",
  nome: "Ana Beatriz Lopes",
  email: "ana.lopes@estudiopaineira.com.br",
  papel: "profissional",
  situacao: "ativo",
};

export const EMAIL_DA_ANA = ANA.email;

const RESTO_DO_TIME: Membro[] = [
  {
    id: "p-renata",
    nome: "Renata Okabe",
    email: "renata.okabe@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "p-lais",
    nome: "Laís Fontoura",
    email: "lais.fontoura@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  {
    id: "c-tiago",
    nome: "Tiago Ramos",
    email: "tiago.ramos@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "convite-pendente",
    convidadoEm: "03/12",
  },
  {
    id: "p-caio",
    nome: "Caio Mendes",
    email: "caio.mendes@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "inativo",
    desativadoEm: "14/10",
  },
];

// ?estado=padrao: Ana ativa, pronta para ser desativada (AC-13.1).
export const TIME_SIMULADO: Membro[] = [{ ...GESTOR_SIMULADO, situacao: "ativo" }, ANA, ...RESTO_DO_TIME];

// ?estado=inativa: Ana já desativada, pronta para ser reativada (AC-13.2).
export const TIME_COM_ANA_INATIVA: Membro[] = TIME_SIMULADO.map((m) =>
  m.id === ANA.id ? { ...m, situacao: "inativo", desativadoEm: "28/11" } : m,
);
