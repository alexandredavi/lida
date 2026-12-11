// Regras da alocação (#16): quem atua em cada projeto. Recebem o banco por parâmetro; quem chama getDb() é a
// action ou a página. Só pessoas ativas podem ser alocadas; quem foi desativado depois segue na lista até ser removido.
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { alocacao, cliente, projeto, user } from "@/db/schema";

export type PapelDaPessoa = "gestor" | "profissional";
export type ProjetoComPessoas = {
  projeto: {
    id: string;
    nome: string;
    createdAt: Date;
    clienteId: string | null;
    clienteNome: string | null;
    // #17: arquivado some das escolhas, mas a página segue abrindo.
    arquivadoEm: Date | null;
    clienteArquivadoEm: Date | null;
  };
  pessoas: { id: string; nome: string; papel: PapelDaPessoa; ativo: boolean; alocadaEm: Date }[];
};
export type PessoaParaAlocar = { id: string; nome: string; papel: PapelDaPessoa };

export type ResultadoAlocar =
  | { ok: true; pessoaNome: string; projetoNome: string }
  | { ok: false; erro: "sem-permissao" | "projeto-inexistente" | "pessoa-inativa" | "ja-alocada" };
export type ResultadoRemover =
  | { ok: true; pessoaNome: string; projetoNome: string }
  | { ok: false; erro: "sem-permissao" | "nao-alocada" };

async function ehGestorAtivo(db: Db, id: string): Promise<boolean> {
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, id), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  return Boolean(gestor);
}

async function nomes(db: Db, projetoId: string, pessoaId: string) {
  const [p] = await db.select({ nome: projeto.nome }).from(projeto).where(eq(projeto.id, projetoId)).limit(1);
  const [u] = await db.select({ nome: user.name }).from(user).where(eq(user.id, pessoaId)).limit(1);
  return { projetoNome: p?.nome ?? "", pessoaNome: u?.nome ?? "" };
}

// Um único comando SQL (sem transação, Neon HTTP): só grava se quem pede é gestor ativo, o projeto existe e a
// pessoa está ativa. A PK composta barra a repetição, então duas alocações simultâneas criam uma linha só.
export async function alocarPessoa(
  db: Db,
  dados: { projetoId: string; pessoaId: string; porId: string; agora: Date },
): Promise<ResultadoAlocar> {
  const agora = dados.agora.toISOString();
  const resultado = await db.execute(sql`
    insert into alocacao (projeto_id, pessoa_id, created_at)
    select ${dados.projetoId}::text, ${dados.pessoaId}::text, ${agora}::timestamptz
    where exists (
      select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
    )
    and exists (select 1 from projeto where id = ${dados.projetoId}::text)
    and exists (select 1 from "user" where id = ${dados.pessoaId}::text and ativo = true)
    on conflict (projeto_id, pessoa_id) do nothing
    returning projeto_id
  `);
  if (linhas<{ projeto_id: string }>(resultado).length > 0) {
    return { ok: true, ...(await nomes(db, dados.projetoId, dados.pessoaId)) };
  }

  // Nada gravado: uma leitura diz o motivo.
  if (!(await ehGestorAtivo(db, dados.porId))) return { ok: false, erro: "sem-permissao" };
  const [p] = await db.select({ id: projeto.id }).from(projeto).where(eq(projeto.id, dados.projetoId)).limit(1);
  if (!p) return { ok: false, erro: "projeto-inexistente" };
  const [pessoa] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, dados.pessoaId), eq(user.ativo, true)))
    .limit(1);
  if (!pessoa) return { ok: false, erro: "pessoa-inativa" };
  return { ok: false, erro: "ja-alocada" };
}

// Um único DELETE: só apaga se quem pede é gestor ativo. Funciona também para quem já foi desativado (#13).
export async function removerAlocacao(
  db: Db,
  dados: { projetoId: string; pessoaId: string; porId: string },
): Promise<ResultadoRemover> {
  const resultado = await db.execute(sql`
    delete from alocacao
    where projeto_id = ${dados.projetoId}::text and pessoa_id = ${dados.pessoaId}::text
    and exists (
      select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
    )
    returning projeto_id
  `);
  if (linhas<{ projeto_id: string }>(resultado).length > 0) {
    return { ok: true, ...(await nomes(db, dados.projetoId, dados.pessoaId)) };
  }
  if (!(await ehGestorAtivo(db, dados.porId))) return { ok: false, erro: "sem-permissao" };
  return { ok: false, erro: "nao-alocada" };
}

// O projeto e as pessoas alocadas (inclui quem foi desativado depois, com `ativo: false`), em ordem alfabética
// de nome; null se o id não existe.
export async function obterProjetoComPessoas(db: Db, projetoId: string): Promise<ProjetoComPessoas | null> {
  const [p] = await db
    .select({
      id: projeto.id,
      nome: projeto.nome,
      createdAt: projeto.createdAt,
      clienteId: projeto.clienteId,
      clienteNome: cliente.nome,
      arquivadoEm: projeto.arquivadoEm,
      clienteArquivadoEm: cliente.arquivadoEm,
    })
    .from(projeto)
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(eq(projeto.id, projetoId))
    .limit(1);
  if (!p) return null;
  const pessoas = await db
    .select({
      id: user.id,
      nome: user.name,
      papel: user.papel,
      ativo: user.ativo,
      alocadaEm: alocacao.createdAt,
    })
    .from(alocacao)
    .innerJoin(user, eq(user.id, alocacao.pessoaId))
    .where(eq(alocacao.projetoId, projetoId));
  pessoas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return {
    projeto: p,
    pessoas: pessoas.map((x) => ({ ...x, papel: x.papel === "gestor" ? "gestor" : "profissional" })),
  };
}

// As opções do formulário: pessoas ativas que ainda não estão no projeto, em ordem alfabética.
export async function listarPessoasParaAlocar(db: Db, projetoId: string): Promise<PessoaParaAlocar[]> {
  const ativas = await db
    .select({ id: user.id, nome: user.name, papel: user.papel })
    .from(user)
    .where(
      and(
        eq(user.ativo, true),
        sql`not exists (select 1 from ${alocacao} where ${alocacao.projetoId} = ${projetoId}::text and ${alocacao.pessoaId} = ${user.id})`,
      ),
    )
    .orderBy(asc(user.id));
  return ativas
    .map((a) => ({ ...a, papel: (a.papel === "gestor" ? "gestor" : "profissional") as PapelDaPessoa }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
