// Regras do valor hora (#18 e #19): o valor pago à pessoa e o valor cobrado do cliente, cada um com a data a partir
// da qual vale. O fim de um período não é guardado: é a véspera do valor seguinte do mesmo tipo. Um reajuste é uma
// linha nova, nunca um UPDATE. Recebem o banco por parâmetro; quem chama getDb() é a action ou a página.
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { alocacao, cliente, projeto, user, valorHora } from "@/db/schema";
import type { PeriodoDeValor, TipoDeValor, ValorHora } from "@/lib/types/valor-hora";

export type ErroDoRegistro =
  | "sem-permissao"
  | "nao-alocada"
  | "pessoa-inativa"
  | "projeto-arquivado"
  | "sem-cobranca"
  | "conflito";

export type ResultadoRegistrar =
  | { ok: true; gravados: { tipo: TipoDeValor; centavos: number }[]; aPartirDe: string }
  | { ok: false; erro: ErroDoRegistro; tipos?: TipoDeValor[] };

export type ValoresDaPessoa = {
  valores: ValorHora[];
  projeto: { id: string; nome: string; clienteId: string | null; clienteNome: string | null; arquivadoEm: Date | null };
  pessoa: { id: string; nome: string; papel: "gestor" | "profissional"; ativo: boolean; alocadaEm: Date };
};

const TIPOS: TipoDeValor[] = ["pago", "cobrado"];

async function ehGestorAtivo(db: Db, id: string): Promise<boolean> {
  const [gestor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, id), eq(user.papel, "gestor"), eq(user.ativo, true)))
    .limit(1);
  return Boolean(gestor);
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}

// Violação de índice único (23505), com o erro embrulhado ou não pelo driver.
function ehViolacaoDeUnicidade(erro: unknown): boolean {
  let atual: unknown = erro;
  for (let i = 0; i < 4 && atual && typeof atual === "object"; i++) {
    if ((atual as { code?: unknown }).code === "23505") return true;
    atual = (atual as { cause?: unknown }).cause;
  }
  return false;
}

// Um único INSERT … SELECT (sem transação, Neon HTTP), tudo ou nada: só grava se quem pede é gestor ativo, a pessoa
// está alocada e ativa, o projeto não está arquivado, há cliente quando se registra valor cobrado e nenhum dos tipos
// já tem valor com essa data de início. Uma data posterior, anterior ou entre dois valores não é conflito: o período
// anterior passa a terminar na véspera. O índice único barra a corrida (23505), que também vira `conflito`.
export async function registrarValoresHora(
  db: Db,
  dados: {
    projetoId: string;
    pessoaId: string;
    pagoCentavos: number | null;
    cobradoCentavos: number | null;
    aPartirDe: string;
    porId: string;
  },
): Promise<ResultadoRegistrar> {
  const pedidos: { tipo: TipoDeValor; centavos: number }[] = [];
  if (dados.pagoCentavos !== null) pedidos.push({ tipo: "pago", centavos: dados.pagoCentavos });
  if (dados.cobradoCentavos !== null) pedidos.push({ tipo: "cobrado", centavos: dados.cobradoCentavos });
  const comCobrado = dados.cobradoCentavos !== null;
  const tiposPedidos = pedidos.map((p) => p.tipo);

  if (pedidos.length > 0) {
    const linhasDoValues = sql.join(
      pedidos.map((p) => sql`(${crypto.randomUUID()}::text, ${p.tipo}::text, ${p.centavos}::integer)`),
      sql`, `,
    );
    try {
      const resultado = await db.execute(sql`
        insert into valor_hora (id, projeto_id, pessoa_id, tipo, centavos, a_partir_de)
        select v.id, ${dados.projetoId}::text, ${dados.pessoaId}::text, v.tipo, v.centavos, ${dados.aPartirDe}::date
        from (values ${linhasDoValues}) as v(id, tipo, centavos)
        where exists (
          select 1 from "user" where id = ${dados.porId}::text and papel = 'gestor' and ativo = true
        )
        and exists (
          select 1 from alocacao where projeto_id = ${dados.projetoId}::text and pessoa_id = ${dados.pessoaId}::text
        )
        and exists (select 1 from "user" where id = ${dados.pessoaId}::text and ativo = true)
        and exists (select 1 from projeto where id = ${dados.projetoId}::text and arquivado_em is null)
        and (
          ${comCobrado}::boolean = false
          or exists (select 1 from projeto where id = ${dados.projetoId}::text and cliente_id is not null)
        )
        and not exists (
          select 1 from valor_hora vh
          where vh.projeto_id = ${dados.projetoId}::text and vh.pessoa_id = ${dados.pessoaId}::text
          and vh.a_partir_de = ${dados.aPartirDe}::date
          and vh.tipo in (select tipo from (values ${linhasDoValues}) as t(id, tipo, centavos))
        )
        returning tipo, centavos
      `);
      const gravados = linhas<{ tipo: string; centavos: number }>(resultado);
      if (gravados.length > 0) {
        return {
          ok: true,
          gravados: TIPOS.flatMap((tipo) => {
            const g = gravados.find((x) => x.tipo === tipo);
            return g ? [{ tipo, centavos: Number(g.centavos) }] : [];
          }),
          aPartirDe: dados.aPartirDe,
        };
      }
    } catch (erro) {
      if (!ehViolacaoDeUnicidade(erro)) throw erro;
      return { ok: false, erro: "conflito", tipos: tiposPedidos };
    }
  }

  // Nada gravado: uma leitura diz o motivo, nesta ordem.
  if (!(await ehGestorAtivo(db, dados.porId))) return { ok: false, erro: "sem-permissao" };
  const [alocada] = await db
    .select({ ativo: user.ativo })
    .from(alocacao)
    .innerJoin(user, eq(user.id, alocacao.pessoaId))
    .where(and(eq(alocacao.projetoId, dados.projetoId), eq(alocacao.pessoaId, dados.pessoaId)))
    .limit(1);
  if (!alocada) return { ok: false, erro: "nao-alocada" };
  if (!alocada.ativo) return { ok: false, erro: "pessoa-inativa" };
  const [p] = await db
    .select({ arquivadoEm: projeto.arquivadoEm, clienteId: projeto.clienteId })
    .from(projeto)
    .where(eq(projeto.id, dados.projetoId))
    .limit(1);
  if (!p || p.arquivadoEm) return { ok: false, erro: "projeto-arquivado" };
  if (comCobrado && !p.clienteId) return { ok: false, erro: "sem-cobranca" };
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
  const emConflito = tiposPedidos.filter((t) => existentes.some((e) => e.tipo === t));
  return { ok: false, erro: "conflito", tipos: emConflito };
}

function comoValor(l: typeof valorHora.$inferSelect): ValorHora {
  return {
    id: l.id,
    projetoId: l.projetoId,
    pessoaId: l.pessoaId,
    tipo: l.tipo === "cobrado" ? "cobrado" : "pago",
    centavos: l.centavos,
    aPartirDe: l.aPartirDe,
  };
}

// Para o gestor ativo: os valores da pessoa no projeto, do mais antigo para o mais novo, e o contexto da tela. null se
// quem pede não é gestor ativo, o projeto não existe ou a pessoa não está alocada.
export async function obterValoresDaPessoa(
  db: Db,
  dados: { projetoId: string; pessoaId: string; porId: string },
): Promise<ValoresDaPessoa | null> {
  if (!(await ehGestorAtivo(db, dados.porId))) return null;
  const [linha] = await db
    .select({
      projetoId: projeto.id,
      projetoNome: projeto.nome,
      clienteId: projeto.clienteId,
      clienteNome: cliente.nome,
      arquivadoEm: projeto.arquivadoEm,
      pessoaId: user.id,
      pessoaNome: user.name,
      papel: user.papel,
      ativo: user.ativo,
      alocadaEm: alocacao.createdAt,
    })
    .from(alocacao)
    .innerJoin(projeto, eq(projeto.id, alocacao.projetoId))
    .innerJoin(user, eq(user.id, alocacao.pessoaId))
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(and(eq(alocacao.projetoId, dados.projetoId), eq(alocacao.pessoaId, dados.pessoaId)))
    .limit(1);
  if (!linha) return null;
  const valores = await db
    .select()
    .from(valorHora)
    .where(and(eq(valorHora.projetoId, dados.projetoId), eq(valorHora.pessoaId, dados.pessoaId)))
    .orderBy(asc(valorHora.aPartirDe), asc(valorHora.tipo));
  return {
    valores: valores.map(comoValor),
    projeto: {
      id: linha.projetoId,
      nome: linha.projetoNome,
      clienteId: linha.clienteId,
      clienteNome: linha.clienteNome,
      arquivadoEm: linha.arquivadoEm,
    },
    pessoa: {
      id: linha.pessoaId,
      nome: linha.pessoaNome,
      papel: linha.papel === "gestor" ? "gestor" : "profissional",
      ativo: linha.ativo,
      alocadaEm: linha.alocadaEm,
    },
  };
}

// Para o gestor ativo: os valores de todas as pessoas do projeto. Lista vazia para quem não é gestor.
export async function valoresDasPessoasDoProjeto(
  db: Db,
  dados: { projetoId: string; porId: string },
): Promise<ValorHora[]> {
  if (!(await ehGestorAtivo(db, dados.porId))) return [];
  const valores = await db
    .select()
    .from(valorHora)
    .where(eq(valorHora.projetoId, dados.projetoId))
    .orderBy(asc(valorHora.aPartirDe), asc(valorHora.tipo));
  return valores.map(comoValor);
}

function doTipo(valores: ValorHora[], tipo: TipoDeValor): ValorHora[] {
  return valores.filter((v) => v.tipo === tipo).sort((a, b) => a.aPartirDe.localeCompare(b.aPartirDe));
}

// A véspera de um dia aaaa-mm-dd.
function diaAnterior(iso: string): string {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia - 1)).toISOString().slice(0, 10);
}

// `valores` são os de uma pessoa num projeto. Do mais novo para o mais antigo; cada período termina na véspera do
// valor seguinte do mesmo tipo.
export function montarHistorico(valores: ValorHora[], tipo: TipoDeValor, dia: string): PeriodoDeValor[] {
  const lista = doTipo(valores, tipo);
  return lista
    .map((valor, i): PeriodoDeValor => {
      const seguinte = lista[i + 1];
      const ate = seguinte ? diaAnterior(seguinte.aPartirDe) : null;
      const situacao = valor.aPartirDe > dia ? "programado" : ate !== null && ate < dia ? "encerrado" : "em-vigor";
      return { valor, ate, situacao };
    })
    .reverse();
}

// O valor de data mais recente que já começou até `dia`.
export function valorEmVigor(valores: ValorHora[], tipo: TipoDeValor, dia: string): ValorHora | null {
  return doTipo(valores, tipo).filter((v) => v.aPartirDe <= dia).pop() ?? null;
}

// O próximo valor, que ainda não começou em `dia`.
export function valorProgramado(valores: ValorHora[], tipo: TipoDeValor, dia: string): ValorHora | null {
  return doTipo(valores, tipo).find((v) => v.aPartirDe > dia) ?? null;
}

export type LeituraDeReais = { ok: true; valor: number } | { ok: false; motivo: "vazio" | "formato" | "zero" | "alto" };

// Maior valor que cabe na coluna `centavos` (integer do Postgres): R$ 21.474.836,47.
export const MAXIMO_EM_CENTAVOS = 2_147_483_647;

// "84,50", "84,5", "84", "1.287,40" ou "R$ 84,50" → centavos.
export function lerReais(texto: string): LeituraDeReais {
  const limpo = texto.replace(/R\$/i, "").replace(/\s/g, "");
  if (!limpo) return { ok: false, motivo: "vazio" };
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return { ok: false, motivo: "formato" };
  const [inteiro, decimal = ""] = limpo.replace(/\./g, "").split(",");
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
  if (centavos <= 0) return { ok: false, motivo: "zero" };
  if (centavos > MAXIMO_EM_CENTAVOS) return { ok: false, motivo: "alto" };
  return { ok: true, valor: centavos };
}

// "01/02/2027" ou "01022027" → "2027-02-01". null para data inexistente (31/02).
export function lerData(texto: string): string | null {
  const m = /^(\d{2})\/?(\d{2})\/?(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [, dia, mes, ano] = m;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  const iso = `${ano}-${mes}-${dia}`;
  return data.toISOString().slice(0, 10) === iso ? iso : null;
}
