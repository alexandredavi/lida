// Autenticação do Lida (#10): Better Auth com e-mail e senha, sessão guardada no banco e cookie HttpOnly.
// O adaptador usa o schema registrado no `db` (src/db/schema.ts), sem importá-lo aqui (fsf-arch/camadas).
// Sem cadastro aberto: contas só nascem pelo script de instalação (scripts/criar-gestor.ts) e, depois, pelo convite.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb, type Db } from "@/db";

function criarAuth(db: Db) {
  return betterAuth({
    // BETTER_AUTH_SECRET e BETTER_AUTH_URL vêm do ambiente.
    database: drizzleAdapter(db, { provider: "pg" }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
    user: {
      additionalFields: {
        papel: { type: "string", required: false, defaultValue: "profissional", input: false },
        ativo: { type: "boolean", required: false, defaultValue: true, input: false },
      },
    },
    // nextCookies precisa ser o último plugin: grava o cookie de sessão quando a action chama auth.api.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof criarAuth>;

const global = globalThis as unknown as { __lidaAuth?: Promise<Auth> };

export function obterAuth(): Promise<Auth> {
  global.__lidaAuth ??= getDb()
    .then(criarAuth)
    .catch((erro) => {
      global.__lidaAuth = undefined;
      throw erro;
    });
  return global.__lidaAuth;
}

// Confere a senha contra o hash, com o mesmo algoritmo da entrada. Não consulta o banco (#13).
export async function verificarSenha(senha: string, hash: string): Promise<boolean> {
  const contexto = await (await obterAuth()).$context;
  return contexto.password.verify({ hash, password: senha });
}

// Hash de senha com o mesmo algoritmo que a entrada confere (script de instalação e reset do E2E).
export async function gerarHashDeSenha(senha: string): Promise<string> {
  const contexto = await (await obterAuth()).$context;
  return contexto.password.hash(senha);
}
