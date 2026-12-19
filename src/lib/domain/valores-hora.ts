// Regras do valor hora (#18 e #19): o valor pago à pessoa e o valor cobrado do cliente, por projeto, cada um com o
// dia em que passa a valer. Dinheiro em centavos (inteiro, nunca ponto flutuante). Recebem o banco por parâmetro;
// quem chama getDb() é a action ou a página. Só o gestor ativo lê e grava valores: a barreira é daqui.
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { alocacao, cliente, projeto, user, valorHora } from "@/db/schema";
import type { PeriodoDeValor, TipoDeValor } from "@/lib/types/valor-hora";
import type { PapelDaPessoa } from "./alocacoes";

// R$ 100.000,00 por hora: o teto que impede um erro de digitação de estourar o `integer`.
export const LIMITE_CENTAVOS = 10_000_000;

// O que as funções de vigência precisam de cada valor: o tipo e o primeiro dia em que vale.
type ComVigencia = { tipo: TipoDeValor; aPartirDe: string };

export type ValorDoBanco = { tipo: TipoDeValor; centavos: number; aPartirDe: string };
export type ValorDaPessoa = ValorDoBanco & { pessoaId: string };

type LeituraDeReais =
  | { ok: true; centavos: number }
  | { ok: false; motivo: "vazio" | "formato" | "zero" | "limite" };

// "84,50", "84,5", "84", "1.287,40" ou "R$ 84,50" → centavos. Sem ponto flutuante no caminho.
export function lerReais(texto: string): LeituraDeReais {
  const limpo = texto.replace(/R\$/i, "").replace(/\s/g, "");
  if (!limpo) return { ok: false, motivo: "vazio" };
  if (!/^\d{1,3}(\.\d{3})+(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return { ok: false, motivo: "formato" };
  const [inteiro, decimal = ""] = limpo.replace(/\./g, "").split(",");
  const semZeros = inteiro.replace(/^0+(?=\d)/, "");
  if (semZeros.length > 9) return { ok: false, motivo: "limite" };
  const centavos = Number(semZeros) * 100 + Number(decimal.padEnd(2, "0"));
  if (centavos <= 0) return { ok: false, motivo: "zero" };
  if (centavos > LIMITE_CENTAVOS) return { ok: false, motivo: "limite" };
  return { ok: true, centavos };
}

// "01/02/2027" ou "01022027" → "2027-02-01". Dia que não existe (31/02) e ano fora de 2000 a 2100 viram null.
export function lerData(texto: string): string | null {
  const m = /^(\d{2})\/?(\d{2})\/?(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [, dia, mes, ano] = m;
  if (Number(ano) < 2000 || Number(ano) > 2100) return null;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  const iso = `${ano}-${mes}-${dia}`;
  return data.toISOString().slice(0, 10) === iso ? iso : null;
}

function doTipo<T extends ComVigencia>(valores: T[], tipo: TipoDeValor): T[] {
  return valores.filter((v) => v.tipo === tipo).sort((a, b) => a.aPartirDe.localeCompare(b.aPartirDe));
}

// O valor que vale no dia: o de data mais recente que já começou.
export function valorEmVigor<T extends ComVigencia>(valores: T[], tipo: TipoDeValor, dia: string): T | null {
  return doTipo(valores, tipo).filter((v) => v.aPartirDe <= dia).pop() ?? null;
}

// O próximo reajuste já registrado, que ainda não começou.
export function valorProgramado<T extends ComVigencia>(valores: T[], tipo: TipoDeValor, dia: string): T | null {
  return doTipo(valores, tipo).find((v) => v.aPartirDe > dia) ?? null;
}

// A véspera de um dia aaaa-mm-dd.
export function diaAnterior(iso: string): string {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia - 1)).toISOString().slice(0, 10);
}

// Cada valor vale até a véspera do seguinte do mesmo tipo. Do mais novo para o mais antigo.
export function historico<T extends ComVigencia>(valores: T[], tipo: TipoDeValor, dia: string): PeriodoDeValor<T>[] {
  const lista = doTipo(valores, tipo);
  return lista
    .map((valor, i): PeriodoDeValor<T> => {
      const seguinte = lista[i + 1];
      const ate = seguinte ? diaAnterior(seguinte.aPartirDe) : null;
      const situacao = valor.aPartirDe > dia ? "programado" : ate !== null && ate < dia ? "encerrado" : "em-vigor";
      return { valor, ate, situacao };
    })
    .reverse();
}

export type CodigoDeCampo = "zero" | "formato" | "limite" | "conflito" | "nenhum";
export type CamposDoRegistro = Partial<Record<"pago" | "cobrado" | "data" | "geral", CodigoDeCampo>>;
export type ErroDoRegistro =
  | "validacao"
  | "sem-permissao"
  | "nao-alocada"
  | "projeto-arquivado"
  | "pessoa-inativa"
  | "projeto-interno"
  | "conflito";
export type ResultadoRegistrarValores =
  | { ok: true; registrados: { tipo: TipoDeValor; centavos: number }[]; aPartirDe: string }
  | { ok: false; erro: ErroDoRegistro; campos: CamposDoRegistro; aPartirDe?: string };

async function ehGestorAtivo(db: Db, id: string): Promise<boolean> {
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, id), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  return Boolean(gestor);
}

// O código 23505 (violação do índice único) pode vir no erro ou na `cause`.
function ehViolacaoDeUnico(erro: unknown): boolean {
  for (let atual: unknown = erro, i = 0; atual && typeof atual === "object" && i < 4; i++) {
    if ((atual as { code?: unknown }).code === "23505") return true;
    atual = (atual as { cause?: unknown }).cause;
  }
  return false;
}

// Valida os textos e grava um ou os dois valores com a mesma data num único INSERT … SELECT: tudo ou nada. Só grava
// se quem pede é gestor ativo, a pessoa está alocada e ativa, o projeto não está arquivado e nenhum dos tipos já tem
// valor nesse dia (cobrado só em projeto de cliente). Sem linhas, uma leitura diz o motivo.
export async function registrarValoresHora(
  db: Db,
  dados: { projetoId: string; pessoaId: string; pago: string; cobrado: string; data: string; porId: string },
): Promise<ResultadoRegistrarValores> {
  const campos: CamposDoRegistro = {};
  const aPartirDe = lerData(dados.data);
  if (!aPartirDe) campos.data = "formato";

  const pedidos: { tipo: TipoDeValor; centavos: number }[] = [];
  for (const tipo of ["pago", "cobrado"] as const) {
    const leitura = lerReais(tipo === "pago" ? dados.pago : dados.cobrado);
    if (leitura.ok) {
      pedidos.push({ tipo, centavos: leitura.centavos });
    } else if (leitura.motivo !== "vazio") {
      campos[tipo] = leitura.motivo;
    }
  }
  const informouAlgum = pedidos.length > 0 || campos.pago !== undefined || campos.cobrado !== undefined;
  if (!informouAlgum) campos.geral = "nenhum";
  if (!aPartirDe || Object.keys(campos).length > 0) return { ok: false, erro: "validacao", campos };

  const tipos = pedidos.map((p) => p.tipo);
  const linhasDeValor = pedidos.map(
    (p) => sql`(${crypto.randomUUID()}::text, ${p.tipo}::text, ${p.centavos}::integer)`,
  );
  const temCobrado = tipos.includes("cobrado");
  const listaDeTipos = sql.join(
    tipos.map((t) => sql`${t}::text`),
    sql`, `,
  );

  try {
    const resultado = await db.execute(sql`
      insert into valor_hora (id, projeto_id, pessoa_id, tipo, centavos, a_partir_de, criado_por_id)
      select v.id, p.id, ${dados.pessoaId}::text, v.tipo, v.centavos, ${aPartirDe}::date, ${dados.porId}::text
      from (values ${sql.join(linhasDeValor, sql`, `)}) as v(id, tipo, centavos)
      join projeto p on p.id = ${dados.projetoId}::text and p.arquivado_em is null
      where exists (
        select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
      )
      and exists (
        select 1 from alocacao where projeto_id = ${dados.projetoId}::text and pessoa_id = ${dados.pessoaId}::text
      )
      and exists (select 1 from "user" where id = ${dados.pessoaId}::text and ativo = true)
      and (p.cliente_id is not null or ${temCobrado}::boolean = false)
      and not exists (
        select 1 from valor_hora x
        where x.projeto_id = ${dados.projetoId}::text and x.pessoa_id = ${dados.pessoaId}::text
        and x.a_partir_de = ${aPartirDe}::date and x.tipo in (${listaDeTipos})
      )
      returning tipo, centavos
    `);
    const gravadas = linhas<{ tipo: string; centavos: number }>(resultado);
    if (gravadas.length === pedidos.length) {
      return { ok: true, registrados: pedidos, aPartirDe };
    }
  } catch (erro) {
    if (!ehViolacaoDeUnico(erro)) throw erro;
    // A corrida pelo índice único: a leitura abaixo acha o valor que chegou antes.
  }

  return motivoDaRecusa(db, { ...dados, aPartirDe, tipos });
}

// Nada foi gravado: uma leitura diz por quê, nesta ordem.
async function motivoDaRecusa(
  db: Db,
  dados: { projetoId: string; pessoaId: string; porId: string; aPartirDe: string; tipos: TipoDeValor[] },
): Promise<ResultadoRegistrarValores> {
  const falha = (erro: ErroDoRegistro, campos: CamposDoRegistro = {}): ResultadoRegistrarValores => ({
    ok: false,
    erro,
    campos,
    aPartirDe: dados.aPartirDe,
  });
  if (!(await ehGestorAtivo(db, dados.porId))) return falha("sem-permissao");

  const [alocada] = await db
    .select({ id: alocacao.pessoaId })
    .from(alocacao)
    .where(and(eq(alocacao.projetoId, dados.projetoId), eq(alocacao.pessoaId, dados.pessoaId)))
    .limit(1);
  if (!alocada) return falha("nao-alocada");

  const [p] = await db
    .select({ arquivadoEm: projeto.arquivadoEm, clienteId: projeto.clienteId })
    .from(projeto)
    .where(eq(projeto.id, dados.projetoId))
    .limit(1);
  if (!p) return falha("nao-alocada");
  if (p.arquivadoEm) return falha("projeto-arquivado");

  const [pessoa] = await db
    .select({ ativo: user.ativo })
    .from(user)
    .where(eq(user.id, dados.pessoaId))
    .limit(1);
  if (!pessoa?.ativo) return falha("pessoa-inativa");

  if (!p.clienteId && dados.tipos.includes("cobrado")) return falha("projeto-interno");

  const existentes = await db
    .select({ tipo: valorHora.tipo })
    .from(valorHora)
    .where(
      and(
        eq(valorHora.projetoId, dados.projetoId),
        eq(valorHora.pessoaId, dados.pessoaId),
        eq(valorHora.aPartirDe, dados.aPartirDe),
      ),
    );
  const emConflito = dados.tipos.filter((t) => existentes.some((e) => e.tipo === t));
  const campos: CamposDoRegistro = {};
  for (const t of emConflito.length > 0 ? emConflito : dados.tipos) campos[t] = "conflito";
  return falha("conflito", campos);
}

// Todos os valores das pessoas do projeto, ou null se quem pede não é gestor ativo. É a única leitura de valor da
// página do projeto, e só o gestor a chama.
export async function listarValoresDoProjeto(
  db: Db,
  dados: { projetoId: string; porId: string },
): Promise<ValorDaPessoa[] | null> {
  if (!(await ehGestorAtivo(db, dados.porId))) return null;
  const valores = await db
    .select({
      pessoaId: valorHora.pessoaId,
      tipo: valorHora.tipo,
      centavos: valorHora.centavos,
      aPartirDe: valorHora.aPartirDe,
    })
    .from(valorHora)
    .where(eq(valorHora.projetoId, dados.projetoId))
    .orderBy(asc(valorHora.aPartirDe));
  return valores.map((v) => ({ ...v, tipo: paraTipo(v.tipo) }));
}

export type ValorHoraDaPessoa = {
  projeto: {
    id: string;
    nome: string;
    createdAt: Date;
    clienteId: string | null;
    clienteNome: string | null;
    arquivadoEm: Date | null;
  };
  pessoa: { id: string; nome: string; papel: PapelDaPessoa; ativo: boolean; alocadaEm: Date };
  valores: ValorDoBanco[];
};

// O projeto, a pessoa alocada e os valores dela no projeto; null se quem pede não é gestor ativo, o projeto não
// existe ou a pessoa não está alocada (a tela vira 404).
export async function obterValorHoraDaPessoa(
  db: Db,
  dados: { projetoId: string; pessoaId: string; porId: string },
): Promise<ValorHoraDaPessoa | null> {
  if (!(await ehGestorAtivo(db, dados.porId))) return null;
  const [p] = await db
    .select({
      id: projeto.id,
      nome: projeto.nome,
      createdAt: projeto.createdAt,
      clienteId: projeto.clienteId,
      clienteNome: cliente.nome,
      arquivadoEm: projeto.arquivadoEm,
    })
    .from(projeto)
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(eq(projeto.id, dados.projetoId))
    .limit(1);
  if (!p) return null;
  const [pessoa] = await db
    .select({ id: user.id, nome: user.name, papel: user.papel, ativo: user.ativo, alocadaEm: alocacao.createdAt })
    .from(alocacao)
    .innerJoin(user, eq(user.id, alocacao.pessoaId))
    .where(and(eq(alocacao.projetoId, dados.projetoId), eq(alocacao.pessoaId, dados.pessoaId)))
    .limit(1);
  if (!pessoa) return null;
  const valores = await db
    .select({ tipo: valorHora.tipo, centavos: valorHora.centavos, aPartirDe: valorHora.aPartirDe })
    .from(valorHora)
    .where(and(eq(valorHora.projetoId, dados.projetoId), eq(valorHora.pessoaId, dados.pessoaId)))
    .orderBy(asc(valorHora.aPartirDe));
  return {
    projeto: p,
    pessoa: { ...pessoa, papel: pessoa.papel === "gestor" ? "gestor" : "profissional" },
    valores: valores.map((v) => ({ ...v, tipo: paraTipo(v.tipo) })),
  };
}

function paraTipo(tipo: string): TipoDeValor {
  return tipo === "pago" ? "pago" : "cobrado";
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
