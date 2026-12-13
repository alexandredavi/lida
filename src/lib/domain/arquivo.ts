// Regras do arquivo (#17): cliente e projeto saem de circulação sem perder o histórico. Recebem o banco por
// parâmetro; quem chama getDb() é a action. Arquivar é idempotente: repetir não muda a data.
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { cliente, projeto, user } from "@/db/schema";

export type ResultadoArquivarProjeto =
  | { ok: true; nome: string; clienteId: string | null }
  | { ok: false; erro: "sem-permissao" | "projeto-inexistente" };
export type ResultadoDesarquivarProjeto =
  | { ok: true; nome: string; clienteId: string | null }
  | { ok: false; erro: "sem-permissao" | "projeto-inexistente" | "cliente-arquivado" };
export type ResultadoArquivarCliente =
  | { ok: true; nome: string; projetosArquivados: number }
  | { ok: false; erro: "sem-permissao" | "cliente-inexistente" };
export type ResultadoDesarquivarCliente =
  | { ok: true; nome: string; projetosDesarquivados: number }
  | { ok: false; erro: "sem-permissao" | "cliente-inexistente" };

async function ehGestorAtivo(db: Db, id: string): Promise<boolean> {
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, id), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  return Boolean(gestor);
}

async function lerProjeto(db: Db, projetoId: string) {
  const [p] = await db
    .select({
      nome: projeto.nome,
      clienteId: projeto.clienteId,
      arquivadoEm: projeto.arquivadoEm,
      clienteArquivadoEm: cliente.arquivadoEm,
    })
    .from(projeto)
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(eq(projeto.id, projetoId))
    .limit(1);
  return p ?? null;
}

// Um único UPDATE: só arquiva se quem pede é gestor ativo e o projeto ainda está ativo. Não mexe nas alocações.
export async function arquivarProjeto(
  db: Db,
  dados: { projetoId: string; porId: string; agora: Date },
): Promise<ResultadoArquivarProjeto> {
  const agora = dados.agora.toISOString();
  await db.execute(sql`
    update projeto set arquivado_em = ${agora}::timestamptz, arquivado_com_cliente = false
    where id = ${dados.projetoId}::text and arquivado_em is null
    and exists (
      select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
    )
  `);

  // Uma leitura diz o resultado: sem permissão, inexistente ou (já arquivado ou recém-arquivado) ok.
  if (!(await ehGestorAtivo(db, dados.porId))) return { ok: false, erro: "sem-permissao" };
  const p = await lerProjeto(db, dados.projetoId);
  if (!p) return { ok: false, erro: "projeto-inexistente" };
  return { ok: true, nome: p.nome, clienteId: p.clienteId };
}

// Um único UPDATE. Projeto de cliente arquivado só volta com o cliente.
export async function desarquivarProjeto(
  db: Db,
  dados: { projetoId: string; porId: string },
): Promise<ResultadoDesarquivarProjeto> {
  await db.execute(sql`
    update projeto set arquivado_em = null, arquivado_com_cliente = false
    where id = ${dados.projetoId}::text and arquivado_em is not null
    and exists (
      select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
    )
    and (
      cliente_id is null
      or exists (select 1 from cliente where cliente.id = projeto.cliente_id and cliente.arquivado_em is null)
    )
  `);

  if (!(await ehGestorAtivo(db, dados.porId))) return { ok: false, erro: "sem-permissao" };
  const p = await lerProjeto(db, dados.projetoId);
  if (!p) return { ok: false, erro: "projeto-inexistente" };
  if (p.arquivadoEm && p.clienteArquivadoEm) return { ok: false, erro: "cliente-arquivado" };
  return { ok: true, nome: p.nome, clienteId: p.clienteId };
}

// Um único comando SQL com CTE (sem transação): o cliente e os projetos ativos dele vão juntos ou nada. Só os
// projetos ativos levam a marca `arquivado_com_cliente`; os arquivados antes e sozinhos ficam como estavam.
export async function arquivarCliente(
  db: Db,
  dados: { clienteId: string; porId: string; agora: Date },
): Promise<ResultadoArquivarCliente> {
  const agora = dados.agora.toISOString();
  const resultado = await db.execute(sql`
    with c as (
      update cliente set arquivado_em = ${agora}::timestamptz
      where id = ${dados.clienteId}::text and arquivado_em is null
      and exists (
        select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
      )
      returning id
    ),
    p as (
      update projeto set arquivado_em = ${agora}::timestamptz, arquivado_com_cliente = true
      where cliente_id in (select id from c) and arquivado_em is null
      returning id
    )
    select (select count(*) from c)::int as clientes, (select count(*) from p)::int as projetos
  `);
  const [linha] = linhas<{ clientes: number | string; projetos: number | string }>(resultado);
  const projetosArquivados = Number(linha?.projetos ?? 0);

  const lido = await lerCliente(db, dados.clienteId, dados.porId);
  if (!lido.ok) return lido;
  return { ok: true, nome: lido.nome, projetosArquivados };
}

// Mesmo desenho: traz de volta o cliente e só os projetos arquivados com ele.
export async function desarquivarCliente(
  db: Db,
  dados: { clienteId: string; porId: string },
): Promise<ResultadoDesarquivarCliente> {
  const resultado = await db.execute(sql`
    with c as (
      update cliente set arquivado_em = null
      where id = ${dados.clienteId}::text and arquivado_em is not null
      and exists (
        select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
      )
      returning id
    ),
    p as (
      update projeto set arquivado_em = null, arquivado_com_cliente = false
      where cliente_id in (select id from c) and arquivado_com_cliente = true
      returning id
    )
    select (select count(*) from c)::int as clientes, (select count(*) from p)::int as projetos
  `);
  const [linha] = linhas<{ clientes: number | string; projetos: number | string }>(resultado);
  const projetosDesarquivados = Number(linha?.projetos ?? 0);

  const lido = await lerCliente(db, dados.clienteId, dados.porId);
  if (!lido.ok) return lido;
  return { ok: true, nome: lido.nome, projetosDesarquivados };
}

async function lerCliente(
  db: Db,
  clienteId: string,
  porId: string,
): Promise<{ ok: true; nome: string } | { ok: false; erro: "sem-permissao" | "cliente-inexistente" }> {
  if (!(await ehGestorAtivo(db, porId))) return { ok: false, erro: "sem-permissao" };
  const [c] = await db.select({ nome: cliente.nome }).from(cliente).where(eq(cliente.id, clienteId)).limit(1);
  if (!c) return { ok: false, erro: "cliente-inexistente" };
  return { ok: true, nome: c.nome };
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
