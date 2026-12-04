// Regras do time e dos convites (#11). Recebem o banco por parâmetro; quem chama getDb() é a action ou a página.
import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { convite, user } from "@/db/schema";
import { normalizarEmail } from "@/lib/domain/acesso";
import type { Papel } from "@/lib/types/acesso";
import type { SituacaoMembro } from "@/lib/types/time";

export const VALIDADE_CONVITE_DIAS = 7;

// Uma linha da lista do time, antes de a página formatar a data.
export type MembroDoTime = {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  situacao: SituacaoMembro;
  convidadoEm?: Date;
};

export async function listarTime(db: Db, agora: Date): Promise<MembroDoTime[]> {
  const pessoas = await db
    .select({ id: user.id, nome: user.name, email: user.email, papel: user.papel })
    .from(user)
    .where(eq(user.ativo, true))
    .orderBy(asc(user.createdAt), asc(user.id));
  const convites = await db
    .select({ id: convite.id, nome: convite.nome, email: convite.email, papel: convite.papel, convidadoEm: convite.createdAt })
    .from(convite)
    .where(gt(convite.expiraEm, agora))
    .orderBy(asc(convite.createdAt), asc(convite.id));

  return [
    ...pessoas.map((p): MembroDoTime => ({ ...p, papel: p.papel as Papel, situacao: "ativo" })),
    ...convites.map((c): MembroDoTime => ({ ...c, papel: c.papel as Papel, situacao: "convite-pendente" })),
  ];
}

export type DadosConvite = {
  nome: string;
  email: string;
  papel: Papel;
  convidadoPorId: string;
  tokenHash: string;
  agora: Date;
};

export type ResultadoCriarConvite =
  | { ok: true; convite: { id: string; email: string } }
  | { ok: false; erro: "sem-permissao" | "ja-no-time" | "convite-pendente" };

// Um único comando SQL (sem transação, Neon HTTP): só grava se quem convida é gestor ativo e o e-mail
// não é de uma pessoa. Convite vencido do mesmo e-mail é substituído; convite vigente não é tocado.
export async function criarConvite(db: Db, dados: DadosConvite): Promise<ResultadoCriarConvite> {
  const id = crypto.randomUUID();
  const email = normalizarEmail(dados.email);
  const nome = dados.nome.trim();
  const agora = dados.agora.toISOString();
  const expiraEm = new Date(dados.agora.getTime() + VALIDADE_CONVITE_DIAS * 24 * 60 * 60 * 1000).toISOString();

  const resultado = await db.execute(sql`
    insert into convite (id, email, nome, papel, token_hash, expira_em, convidado_por_id, created_at)
    select ${id}::text, ${email}::text, ${nome}::text, ${dados.papel}::text, ${dados.tokenHash}::text,
      ${expiraEm}::timestamptz, ${dados.convidadoPorId}::text, ${agora}::timestamptz
    where exists (
      select 1 from "user" where id = ${dados.convidadoPorId}::text and papel = 'gestor' and ativo = true
    )
    and not exists (select 1 from "user" where email = ${email}::text)
    on conflict (email) do update set
      nome = excluded.nome,
      papel = excluded.papel,
      token_hash = excluded.token_hash,
      expira_em = excluded.expira_em,
      convidado_por_id = excluded.convidado_por_id,
      created_at = excluded.created_at
    where convite.expira_em < ${agora}::timestamptz
    returning id
  `);

  const [criado] = linhas<{ id: string }>(resultado);
  if (criado) return { ok: true, convite: { id: criado.id, email } };

  // Nada gravado: uma leitura diz o motivo.
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, dados.convidadoPorId), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  if (!gestor) return { ok: false, erro: "sem-permissao" };
  const [pessoa] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (pessoa) return { ok: false, erro: "ja-no-time" };
  return { ok: false, erro: "convite-pendente" };
}

export async function removerConvite(db: Db, id: string): Promise<void> {
  await db.delete(convite).where(eq(convite.id, id));
}

// Token de uso único: só o hash vai para o banco.
export function gerarTokenConvite(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: createHash("sha256").update(token).digest("hex") };
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
