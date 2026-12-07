// Regras de acesso (#10). Recebem o banco por parâmetro; quem chama getDb() é a action ou o servidor.
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { account, user } from "@/db/schema";
import type { Papel, Pessoa } from "@/lib/types/acesso";

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

const colunasPessoa = { id: user.id, nome: user.name, email: user.email, papel: user.papel };

function paraPessoa(linha: { id: string; nome: string; email: string; papel: string }): Pessoa {
  return { ...linha, papel: linha.papel as Papel };
}

export async function buscarPessoaAtivaPorEmail(db: Db, email: string): Promise<Pessoa | null> {
  const [linha] = await db
    .select(colunasPessoa)
    .from(user)
    .where(and(eq(user.email, normalizarEmail(email)), eq(user.ativo, true)))
    .limit(1);
  return linha ? paraPessoa(linha) : null;
}

export async function buscarPessoaAtiva(db: Db, id: string): Promise<Pessoa | null> {
  const [linha] = await db
    .select(colunasPessoa)
    .from(user)
    .where(and(eq(user.id, id), eq(user.ativo, true)))
    .limit(1);
  return linha ? paraPessoa(linha) : null;
}

// Conta de senha com esse e-mail, ativa ou não. Serve só à action `entrar`, que confere a senha de quem
// está inativo antes de dizer "Acesso desativado" (#13).
export async function buscarContaParaEntrar(
  db: Db,
  email: string,
): Promise<{ ativo: boolean; senhaHash: string } | null> {
  const [linha] = await db
    .select({ ativo: user.ativo, senhaHash: account.password })
    .from(user)
    .innerJoin(account, and(eq(account.userId, user.id), eq(account.providerId, "credential")))
    .where(eq(user.email, normalizarEmail(email)))
    .limit(1);
  if (!linha || !linha.senhaHash) return null;
  return { ativo: linha.ativo, senhaHash: linha.senhaHash };
}

export const SENHA_MINIMA = 8;

export type ResultadoNovaSenha =
  | { ok: true }
  | { ok: false; campo: "senha" | "confirmacao"; erro: string };

// Mínimo de 8 caracteres e as duas senhas iguais. A senha curta vence a diferença.
export function validarNovaSenha(senha: string, confirmacao: string): ResultadoNovaSenha {
  if (senha.length < SENHA_MINIMA) {
    return { ok: false, campo: "senha", erro: `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` };
  }
  if (senha !== confirmacao) {
    return { ok: false, campo: "confirmacao", erro: "As duas senhas não são iguais. Digite de novo." };
  }
  return { ok: true };
}

export type ResultadoGestorInicial = { ok: true; pessoa: Pessoa } | { ok: false; erro: "ja-existe" };
export type ResultadoPessoaComSenha = ResultadoGestorInicial;

export async function criarGestorInicial(
  db: Db,
  dados: { nome: string; email: string; senhaHash: string },
): Promise<ResultadoGestorInicial> {
  return criarPessoaComSenha(db, { ...dados, papel: "gestor" });
}

// Cria a pessoa e a conta de senha num único comando SQL: sem transação no Neon HTTP.
// Se o e-mail já existe, o INSERT da pessoa não devolve nada e a conta também não é criada.
export async function criarPessoaComSenha(
  db: Db,
  dados: { nome: string; email: string; papel: Papel; senhaHash: string },
): Promise<ResultadoPessoaComSenha> {
  const idPessoa = crypto.randomUUID();
  const idConta = crypto.randomUUID();
  const email = normalizarEmail(dados.email);
  const nome = dados.nome.trim();

  const resultado = await db.execute(sql`
    with nova as (
      insert into "user" (id, name, email, papel, ativo)
      values (${idPessoa}, ${nome}, ${email}, ${dados.papel}, true)
      on conflict (email) do nothing
      returning id, name, email, papel
    ),
    conta as (
      insert into account (id, account_id, provider_id, user_id, password)
      select ${idConta}, nova.id, 'credential', nova.id, ${dados.senhaHash} from nova
      returning id
    )
    select nova.id, nova.name as nome, nova.email, nova.papel from nova
  `);

  const [linha] = linhas<{ id: string; nome: string; email: string; papel: string }>(resultado);
  return linha ? { ok: true, pessoa: paraPessoa(linha) } : { ok: false, erro: "ja-existe" };
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
