// Regras do time e dos convites (#11). Recebem o banco por parâmetro; quem chama getDb() é a action ou a página.
import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { convite, user } from "@/db/schema";
import { normalizarEmail } from "@/lib/domain/acesso";
import type { Papel, Pessoa } from "@/lib/types/acesso";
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

// SHA-256 em hexadecimal do token: é o que vai para o banco e o que a leitura usa para achar o convite.
export function hashTokenConvite(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Token de uso único: só o hash vai para o banco.
export function gerarTokenConvite(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashTokenConvite(token) };
}

export type ConviteDoToken = { nome: string; email: string; papel: Papel; convidadoPor: string; expiraEm: Date };
export type ResultadoBuscarConvite =
  | { ok: true; convite: ConviteDoToken }
  | { ok: false; erro: "invalido" | "expirado" };

// Token sem convite (inexistente ou já consumido) é "invalido"; convite vencido é "expirado".
export async function buscarConvitePorToken(db: Db, token: string, agora: Date): Promise<ResultadoBuscarConvite> {
  const [linha] = await db
    .select({
      nome: convite.nome,
      email: convite.email,
      papel: convite.papel,
      convidadoPor: user.name,
      expiraEm: convite.expiraEm,
    })
    .from(convite)
    .innerJoin(user, eq(user.id, convite.convidadoPorId))
    .where(eq(convite.tokenHash, hashTokenConvite(token)))
    .limit(1);
  if (!linha) return { ok: false, erro: "invalido" };
  if (linha.expiraEm.getTime() <= agora.getTime()) return { ok: false, erro: "expirado" };
  return { ok: true, convite: { ...linha, papel: linha.papel as Papel } };
}

export type ResultadoAceitarConvite =
  | { ok: true; pessoa: Pessoa }
  | { ok: false; erro: "invalido" | "expirado" };

// Um único comando SQL (sem transação, Neon HTTP): o DELETE só devolve a linha a quem chega primeiro,
// então dois aceites do mesmo link criam uma conta só. Convite vencido não é apagado.
export async function aceitarConvite(
  db: Db,
  dados: { token: string; senhaHash: string; agora: Date },
): Promise<ResultadoAceitarConvite> {
  const idPessoa = crypto.randomUUID();
  const idConta = crypto.randomUUID();
  const tokenHash = hashTokenConvite(dados.token);
  const agora = dados.agora.toISOString();

  const resultado = await db.execute(sql`
    with usado as (
      delete from convite
      where token_hash = ${tokenHash}::text and expira_em > ${agora}::timestamptz
      returning nome, email, papel
    ),
    nova as (
      insert into "user" (id, name, email, papel, ativo)
      select ${idPessoa}::text, usado.nome, usado.email, usado.papel, true from usado
      returning id, name, email, papel
    ),
    conta as (
      insert into account (id, account_id, provider_id, user_id, password)
      select ${idConta}::text, nova.id, 'credential', nova.id, ${dados.senhaHash}::text from nova
      returning id
    )
    select nova.id, nova.name as nome, nova.email, nova.papel from nova
  `);

  const [linha] = linhas<{ id: string; nome: string; email: string; papel: string }>(resultado);
  if (linha) return { ok: true, pessoa: { ...linha, papel: linha.papel as Papel } };

  // Nada criado: uma leitura diz o motivo.
  const motivo = await buscarConvitePorToken(db, dados.token, dados.agora);
  return { ok: false, erro: motivo.ok ? "invalido" : motivo.erro };
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
