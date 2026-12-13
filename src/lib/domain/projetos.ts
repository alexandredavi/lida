// Regras de projetos (#15). Recebem o banco por parâmetro; quem chama getDb() é a action ou a página.
// Um projeto pertence a um cliente ou, com `clienteId` nulo, é um projeto interno.
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { cliente, projeto, user } from "@/db/schema";

export const NOME_PROJETO_MAXIMO = 120;

// Tira as pontas e colapsa os espaços internos. A tela e a action usam o mesmo texto.
export function normalizarNomeProjeto(nome: string): string {
  return nome.trim().replace(/\s+/g, " ");
}

// Chave da unicidade (dentro do mesmo cliente): sem acentos, em minúsculas (pt-BR) e com espaços colapsados.
export function chaveNomeProjeto(nome: string): string {
  return normalizarNomeProjeto(nome.normalize("NFD").replace(/\p{Diacritic}/gu, "")).toLocaleLowerCase("pt-BR");
}

export type ProjetoCadastrado = {
  id: string;
  clienteId: string | null;
  clienteNome: string | null;
  nome: string;
  createdAt: Date;
};
export type ResultadoCadastrarProjeto =
  | { ok: true; projeto: ProjetoCadastrado }
  | { ok: false; erro: "sem-permissao" }
  | { ok: false; erro: "cliente-inexistente" }
  | { ok: false; erro: "cliente-arquivado" }
  | { ok: false; erro: "nome-repetido"; nome: string; clienteNome: string | null };

// Um único comando SQL (sem transação, Neon HTTP): só grava se quem pede é gestor ativo e, quando há cliente,
// ele existe. A unicidade da chave vale no banco, então dois cadastros simultâneos do mesmo nome criam um só.
export async function cadastrarProjeto(
  db: Db,
  dados: { clienteId: string | null; nome: string; porId: string; agora: Date },
): Promise<ResultadoCadastrarProjeto> {
  const id = crypto.randomUUID();
  const nome = normalizarNomeProjeto(dados.nome);
  const chave = chaveNomeProjeto(nome);
  const agora = dados.agora.toISOString();
  const clienteId = dados.clienteId;

  const resultado = await db.execute(sql`
    insert into projeto (id, cliente_id, nome, nome_chave, created_at)
    select ${id}::text, ${clienteId}::text, ${nome}::text, ${chave}::text, ${agora}::timestamptz
    where exists (
      select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
    )
    and (
      ${clienteId}::text is null
      or exists (select 1 from cliente where id = ${clienteId}::text and arquivado_em is null)
    )
    on conflict (cliente_id, nome_chave) do nothing
    returning id
  `);
  if (linhas<{ id: string }>(resultado).length > 0) {
    let clienteNome: string | null = null;
    if (clienteId) {
      const [c] = await db.select({ nome: cliente.nome }).from(cliente).where(eq(cliente.id, clienteId)).limit(1);
      clienteNome = c?.nome ?? null;
    }
    return { ok: true, projeto: { id, clienteId, clienteNome, nome, createdAt: dados.agora } };
  }

  // Nada gravado: uma leitura diz o motivo.
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, dados.porId), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  if (!gestor) return { ok: false, erro: "sem-permissao" };

  let clienteNome: string | null = null;
  if (clienteId) {
    const [c] = await db
      .select({ nome: cliente.nome, arquivadoEm: cliente.arquivadoEm })
      .from(cliente)
      .where(eq(cliente.id, clienteId))
      .limit(1);
    if (!c) return { ok: false, erro: "cliente-inexistente" };
    if (c.arquivadoEm) return { ok: false, erro: "cliente-arquivado" };
    clienteNome = c.nome;
  }
  const [existente] = await db
    .select({ nome: projeto.nome })
    .from(projeto)
    .where(
      and(clienteId ? eq(projeto.clienteId, clienteId) : isNull(projeto.clienteId), eq(projeto.nomeChave, chave)),
    )
    .limit(1);
  return { ok: false, erro: "nome-repetido", nome: existente?.nome ?? nome, clienteNome };
}

// #17: devolve ativos e arquivados (`arquivadoEm` null = ativo); quem separa em abas é a tela. As escolhas filtram
// `arquivadoEm`, os relatórios de períodos passados não.
export type ProjetoDaLista = {
  id: string;
  nome: string;
  createdAt: Date;
  arquivadoEm: Date | null;
  arquivadoComCliente: boolean;
};
export type ClienteComProjetos = {
  id: string;
  nome: string;
  createdAt: Date;
  arquivadoEm: Date | null;
  projetos: ProjetoDaLista[];
};

// Todos os clientes (com a lista de projetos, vazia quando não há) e os projetos internos, em ordem alfabética.
export async function listarClientesComProjetos(
  db: Db,
): Promise<{ clientes: ClienteComProjetos[]; internos: ProjetoDaLista[] }> {
  const clientes = await db
    .select({ id: cliente.id, nome: cliente.nome, createdAt: cliente.createdAt, arquivadoEm: cliente.arquivadoEm })
    .from(cliente)
    .orderBy(asc(cliente.nomeChave), asc(cliente.id));
  const projetos = await db
    .select({
      id: projeto.id,
      clienteId: projeto.clienteId,
      nome: projeto.nome,
      createdAt: projeto.createdAt,
      arquivadoEm: projeto.arquivadoEm,
      arquivadoComCliente: projeto.arquivadoComCliente,
    })
    .from(projeto)
    .orderBy(asc(projeto.nomeChave), asc(projeto.id));

  const internos: ProjetoDaLista[] = [];
  const porCliente = new Map<string, ProjetoDaLista[]>();
  for (const { clienteId, ...p } of projetos) {
    if (clienteId === null) {
      internos.push(p);
      continue;
    }
    const lista = porCliente.get(clienteId) ?? [];
    lista.push(p);
    porCliente.set(clienteId, lista);
  }
  return { clientes: clientes.map((c) => ({ ...c, projetos: porCliente.get(c.id) ?? [] })), internos };
}

// O cliente com os projetos dele, ou null se o id não existe.
export async function obterClienteComProjetos(db: Db, clienteId: string): Promise<ClienteComProjetos | null> {
  const [c] = await db
    .select({ id: cliente.id, nome: cliente.nome, createdAt: cliente.createdAt, arquivadoEm: cliente.arquivadoEm })
    .from(cliente)
    .where(eq(cliente.id, clienteId))
    .limit(1);
  if (!c) return null;
  const projetos = await db
    .select({
      id: projeto.id,
      nome: projeto.nome,
      createdAt: projeto.createdAt,
      arquivadoEm: projeto.arquivadoEm,
      arquivadoComCliente: projeto.arquivadoComCliente,
    })
    .from(projeto)
    .where(eq(projeto.clienteId, clienteId))
    .orderBy(asc(projeto.nomeChave), asc(projeto.id));
  return { ...c, projetos };
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
