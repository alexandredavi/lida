// Mock do protótipo da story #11 (Convidar uma pessoa). O /fsf:dev troca pela tabela de pessoas e convites e pelo envio real do e-mail.
import { GESTOR_INICIAL } from "@/lib/mocks/acesso";
import type { Pessoa } from "@/lib/types/acesso";
import type { Membro, NovoConvite, ResultadoConvite } from "@/lib/types/time";

// Quem a revisão vê com ?como=profissional (AC-11.3).
export const PROFISSIONAL_PROTOTIPO: Pessoa = {
  id: "p-004",
  nome: "Larissa Nogueira",
  email: "larissa.nogueira@estudiopaineira.com.br",
  papel: "profissional",
};

export const MEMBROS_TIME: Membro[] = [
  { ...GESTOR_INICIAL, situacao: "ativo" },
  {
    id: "p-002",
    nome: "Helena Duarte Moraes",
    email: "helena.moraes@estudiopaineira.com.br",
    papel: "gestor",
    situacao: "ativo",
  },
  {
    id: "p-003",
    nome: "Caio Mendes",
    email: "caio.mendes@estudiopaineira.com.br",
    papel: "profissional",
    situacao: "ativo",
  },
  { ...PROFISSIONAL_PROTOTIPO, situacao: "ativo" },
  {
    id: "p-005",
    nome: "Rafael Tavares Sá",
    email: "rafael.tavares.sa@gmail.com",
    papel: "profissional",
    situacao: "convite-pendente",
    convidadoEm: "27/11",
  },
];

// Time recém-criado: só o gestor que instalou o Lida (AC-11.4).
export const TIME_SO_COM_GESTOR: Membro[] = [{ ...GESTOR_INICIAL, situacao: "ativo" }];

// Data de hoje no protótipo (a tela não lê o relógio).
const HOJE_DD_MM = "02/12";

export function normalizarEmail(email: string) {
  return email.trim().toLowerCase();
}

// Simula o convite: confere o e-mail contra o time e "envia" o e-mail (nada sai daqui).
export function convidarMock(time: Membro[], convite: NovoConvite): ResultadoConvite {
  const email = normalizarEmail(convite.email);
  const existente = time.find((m) => m.email === email);
  if (existente) {
    return { ok: false, motivo: existente.situacao === "ativo" ? "ja-no-time" : "convite-pendente", email };
  }
  return {
    ok: true,
    membro: {
      id: `convite-${email}`,
      nome: convite.nome.trim(),
      email,
      papel: convite.papel,
      situacao: "convite-pendente",
      convidadoEm: HOJE_DD_MM,
    },
  };
}
