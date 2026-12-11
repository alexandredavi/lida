// Regras de clientes (#14). Recebem o banco por parâmetro; quem chama getDb() é a action ou a página.
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { cliente, user } from "@/db/schema";

export const NOME_CLIENTE_MAXIMO = 120;

// Tira as pontas e colapsa os espaços internos. A tela e a action usam o mesmo texto.
export function normalizarNomeCliente(nome: string): string {
  return nome.trim().replace(/\s+/g, " ");
}

// Chave da unicidade: sem acentos, em minúsculas (pt-BR) e com espaços colapsados.
export function chaveNomeCliente(nome: string): string {
  return normalizarNomeCliente(nome.normalize("NFD").replace(/\p{Diacritic}/gu, "")).toLocaleLowerCase("pt-BR");
}

export type ClienteCadastrado = { id: string; nome: string; createdAt: Date };
export type ResultadoCadastrarCliente =
  | { ok: true; cliente: ClienteCadastrado }
  | { ok: false; erro: "sem-permissao" }
  | { ok: false; erro: "nome-repetido"; nome: string };

// Um único comando SQL (sem transação, Neon HTTP): só grava se quem pede é gestor ativo, e a unicidade da
// chave vale no banco, então dois cadastros simultâneos do mesmo nome criam um só.
export async function cadastrarCliente(
  db: Db,
  dados: { nome: string; porId: string; agora: Date },
): Promise<ResultadoCadastrarCliente> {
  const id = crypto.randomUUID();
  const nome = normalizarNomeCliente(dados.nome);
  const chave = chaveNomeCliente(nome);
  const agora = dados.agora.toISOString();

  const resultado = await db.execute(sql`
    insert into cliente (id, nome, nome_chave, created_at)
    select ${id}::text, ${nome}::text, ${chave}::text, ${agora}::timestamptz
    where exists (
      select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
    )
    on conflict (nome_chave) do nothing
    returning id
  `);
  if (linhas<{ id: string }>(resultado).length > 0) {
    return { ok: true, cliente: { id, nome, createdAt: dados.agora } };
  }

  // Nada gravado: uma leitura diz o motivo.
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, dados.porId), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  if (!gestor) return { ok: false, erro: "sem-permissao" };
  const [existente] = await db.select({ nome: cliente.nome }).from(cliente).where(eq(cliente.nomeChave, chave)).limit(1);
  return { ok: false, erro: "nome-repetido", nome: existente?.nome ?? nome };
}

// Em ordem alfabética sem depender de acento ou caixa; lista vazia quando não há cliente. Devolve ativos e
// arquivados (#17: `arquivadoEm` null = ativo); quem separa em abas é a tela.
export async function listarClientes(db: Db): Promise<(ClienteCadastrado & { arquivadoEm: Date | null })[]> {
  return db
    .select({ id: cliente.id, nome: cliente.nome, createdAt: cliente.createdAt, arquivadoEm: cliente.arquivadoEm })
    .from(cliente)
    .orderBy(asc(cliente.nomeChave), asc(cliente.id));
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
