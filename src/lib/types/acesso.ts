export type Papel = "gestor" | "profissional";

export type Pessoa = {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
};

// Resultado de uma server action, usado com useActionState (docs/arquitetura.md, "Resultado da action").
// O sucesso pode levar dados para a mensagem da tela (ex.: o e-mail normalizado do convite).
export type ResultadoAcao<Motivo extends string = string, Dados extends object = Record<never, never>> =
  | ({ ok: true } & Dados)
  | { ok: false; motivo: Motivo; erro: string };
