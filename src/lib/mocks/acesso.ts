// Mock do protótipo da story #10 (Entrar no Lida). O /fsf:dev troca por uma solução de autenticação pronta.
// Credenciais de teste do protótipo (não são de ninguém): documentadas na seção Design da spec.
import type { Pessoa, ResultadoEntrada } from "@/lib/types/acesso";

export const GESTOR_INICIAL: Pessoa = {
  id: "p-001",
  nome: "Bruno Carvalho",
  email: "bruno.carvalho@estudiopaineira.com.br",
  papel: "gestor",
};

const SENHA_DE_TESTE = "paineira-2026";

const CONTAS: { pessoa: Pessoa; senha: string }[] = [{ pessoa: GESTOR_INICIAL, senha: SENHA_DE_TESTE }];

// Data de referência do protótipo: a tela inicial não lê o relógio, para o build ficar estático.
export const HOJE_PROTOTIPO = "Quarta-feira, 2 de dezembro de 2026";

export function autenticarMock(email: string, senha: string): ResultadoEntrada {
  const conta = CONTAS.find((c) => c.pessoa.email === email.trim().toLowerCase());
  if (!conta || conta.senha !== senha) {
    return { ok: false, motivo: "credenciais-invalidas" };
  }
  return { ok: true, pessoa: conta.pessoa };
}
