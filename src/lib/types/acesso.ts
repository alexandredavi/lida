export type Papel = "gestor" | "profissional";

export type Pessoa = {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
};

export type ResultadoEntrada =
  | { ok: true; pessoa: Pessoa }
  | { ok: false; motivo: "credenciais-invalidas" };
