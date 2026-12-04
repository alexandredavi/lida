export type Papel = "gestor" | "profissional";

export type Pessoa = {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
};

// Resultado de uma server action, usado com useActionState (docs/arquitetura.md, "Resultado da action").
export type ResultadoAcao<Motivo extends string = string> = { ok: true } | { ok: false; motivo: Motivo; erro: string };
