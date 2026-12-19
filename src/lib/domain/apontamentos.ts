// Regras do lançamento de horas (#20): o apontamento de uma pessoa num projeto, num dia. Recebem o banco por
// parâmetro; quem chama getDb() é a action ou a página. O domínio devolve códigos por campo, nunca texto de tela
// (o texto é de src/lib/textos-apontamento.ts). Quem lança é sempre a pessoa da sessão: a action passa o id dela.
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { alocacao, apontamento, cliente, projeto, user } from "@/db/schema";
import type { Apontamento, ApontamentoNaLista, ProjetoParaApontar } from "@/lib/types/apontamento";
import { lerData } from "./valores-hora";

export const MINUTOS_POR_DIA = 24 * 60;
export const LIMITE_DA_DESCRICAO = 500;
const LIMITE_DA_LISTA = 200;

// "2h30", "2h", "45min", "45m", "2:30", "2,5" ou "2.5" → minutos. Texto que não é duração → null; "0" → 0.
export function lerDuracao(texto: string): number | null {
  const t = texto.trim().toLowerCase().replace(/\s+/g, "");
  if (!t) return null;
  let m = /^(\d{1,2})h(\d{1,2})?(min|m)?$/.exec(t);
  if (m) {
    const minutos = Number(m[2] ?? 0);
    return minutos < 60 ? Number(m[1]) * 60 + minutos : null;
  }
  m = /^(\d{1,4})(min|m)$/.exec(t);
  if (m) return Number(m[1]);
  m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (m) return Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
  m = /^(\d{1,2})(?:[.,](\d{1,2}))?$/.exec(t);
  if (m) return Math.round(Number(`${m[1]}.${m[2] ?? 0}`) * 60);
  return null;
}

// 150 → "2h30"; 50 → "0h50"; 300 → "5h00". Sempre com os minutos, para a coluna alinhar.
export function duracaoCurta(minutos: number): string {
  return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, "0")}`;
}

const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

// "2026-12-02" → "Quarta".
export function diaDaSemana(iso: string): string {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return SEMANA[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
}

export type CamposDoApontamento = {
  projetoId: string;
  // dd/mm/aaaa
  data: string;
  duracao: string;
  descricao: string;
};

export type CodigoDoCampo = "vazio" | "formato" | "zero" | "limite";
export type CodigosPorCampo = Partial<Record<"projeto" | "data" | "duracao" | "descricao", CodigoDoCampo>>;
export type ApontamentoValido = { projetoId: string; data: string; minutos: number; descricao: string };

// AC-20.3: confere tudo antes de gravar e devolve um código por campo com problema.
export function validarApontamento(
  campos: CamposDoApontamento,
): { ok: true; dados: ApontamentoValido } | { ok: false; campos: CodigosPorCampo } {
  const codigos: CodigosPorCampo = {};
  const projetoId = campos.projetoId.trim();
  if (!projetoId) codigos.projeto = "vazio";

  const data = lerData(campos.data);
  if (!campos.data.trim()) codigos.data = "vazio";
  else if (!data) codigos.data = "formato";

  const minutos = lerDuracao(campos.duracao);
  if (!campos.duracao.trim()) codigos.duracao = "vazio";
  else if (minutos === null) codigos.duracao = "formato";
  else if (minutos === 0) codigos.duracao = "zero";
  else if (minutos > MINUTOS_POR_DIA) codigos.duracao = "limite";

  const descricao = campos.descricao.trim();
  if (!descricao) codigos.descricao = "vazio";
  else if (descricao.length > LIMITE_DA_DESCRICAO) codigos.descricao = "limite";

  if (Object.keys(codigos).length > 0 || !data || !minutos) return { ok: false, campos: codigos };
  return { ok: true, dados: { projetoId, data, minutos, descricao } };
}

type ComDia = { data: string; minutos: number };
export type DiaDeApontamentos<T extends ComDia = ApontamentoNaLista> = { data: string; totalMinutos: number; apontamentos: T[] };

// A lista da pessoa, um grupo por dia, do mais recente para o mais antigo. Dentro do dia, a ordem de chegada
// (o último lançado vem antes, como `listarApontamentos` entrega).
export function agruparPorDia<T extends ComDia>(apontamentos: T[]): DiaDeApontamentos<T>[] {
  const porDia = new Map<string, T[]>();
  for (const a of apontamentos) porDia.set(a.data, [...(porDia.get(a.data) ?? []), a]);
  return [...porDia.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([data, lista]) => ({
      data,
      totalMinutos: lista.reduce((soma, a) => soma + a.minutos, 0),
      apontamentos: lista,
    }));
}

export type ErroDoLancamento = "validacao" | "nao-alocada" | "projeto-arquivado" | "pessoa-inativa";
export type ResultadoRegistrarApontamento =
  | {
      ok: true;
      apontamento: Apontamento;
      projetoNome: string;
      // Projeto com cliente: só nele "não faturável" é uma escolha da pessoa.
      comCliente: boolean;
    }
  | { ok: false; erro: "validacao"; campos: CodigosPorCampo }
  | { ok: false; erro: Exclude<ErroDoLancamento, "validacao"> };

// Valida e grava num único INSERT … SELECT … RETURNING: só grava se a pessoa está ativa, alocada no projeto, e o
// projeto e o cliente dele não estão arquivados. `faturavel` é falso no projeto interno ou com a caixa marcada.
// Sem linha devolvida, uma leitura diz o motivo.
export async function registrarApontamento(
  db: Db,
  dados: CamposDoApontamento & { pessoaId: string; naoFaturavel: boolean },
): Promise<ResultadoRegistrarApontamento> {
  const validado = validarApontamento(dados);
  if (!validado.ok) return { ok: false, erro: "validacao", campos: validado.campos };
  const { projetoId, data, minutos, descricao } = validado.dados;
  const id = crypto.randomUUID();

  const resultado = await db.execute(sql`
    with novo as (
      insert into apontamento (id, pessoa_id, projeto_id, data, minutos, descricao, faturavel)
      select ${id}::text, u.id, p.id, ${data}::date, ${minutos}::integer, ${descricao}::text,
        (p.cliente_id is not null and ${!dados.naoFaturavel}::boolean)
      from "user" u
      join alocacao a on a.pessoa_id = u.id
      join projeto p on p.id = a.projeto_id
      left join cliente c on c.id = p.cliente_id
      where u.id = ${dados.pessoaId}::text and u.ativo = true
        and p.id = ${projetoId}::text and p.arquivado_em is null
        and (c.id is null or c.arquivado_em is null)
      returning id, projeto_id, faturavel
    )
    select novo.id, novo.faturavel, p.nome as projeto_nome, (p.cliente_id is not null) as com_cliente
    from novo join projeto p on p.id = novo.projeto_id
  `);
  const [gravada] = linhas<{ id: string; faturavel: boolean; projeto_nome: string; com_cliente: boolean }>(resultado);
  if (gravada) {
    return {
      ok: true,
      apontamento: {
        id: gravada.id,
        pessoaId: dados.pessoaId,
        projetoId,
        data,
        minutos,
        descricao,
        faturavel: gravada.faturavel,
      },
      projetoNome: gravada.projeto_nome,
      comCliente: gravada.com_cliente,
    };
  }
  return { ok: false, erro: await motivoDaRecusa(db, dados.pessoaId, projetoId) };
}

// Nada foi gravado: uma leitura diz por quê, nesta ordem.
async function motivoDaRecusa(
  db: Db,
  pessoaId: string,
  projetoId: string,
): Promise<Exclude<ErroDoLancamento, "validacao">> {
  const [pessoa] = await db.select({ ativo: user.ativo }).from(user).where(eq(user.id, pessoaId)).limit(1);
  if (!pessoa?.ativo) return "pessoa-inativa";

  const [alocada] = await db
    .select({ id: alocacao.pessoaId })
    .from(alocacao)
    .where(and(eq(alocacao.projetoId, projetoId), eq(alocacao.pessoaId, pessoaId)))
    .limit(1);
  if (!alocada) return "nao-alocada";

  return "projeto-arquivado";
}

// Só os projetos em que a pessoa está alocada, sem arquivamento do projeto nem do cliente, em ordem de nome.
// Pessoa inativa não tem nenhum.
export async function listarProjetosParaApontar(db: Db, pessoaId: string): Promise<ProjetoParaApontar[]> {
  const linhasDoBanco = await db
    .select({ id: projeto.id, nome: projeto.nome, clienteNome: cliente.nome })
    .from(alocacao)
    .innerJoin(user, eq(user.id, alocacao.pessoaId))
    .innerJoin(projeto, eq(projeto.id, alocacao.projetoId))
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(
      and(
        eq(alocacao.pessoaId, pessoaId),
        eq(user.ativo, true),
        isNull(projeto.arquivadoEm),
        // Cliente arquivado leva o projeto junto; a conferência é por garantia.
        isNull(cliente.arquivadoEm),
      ),
    )
    .orderBy(asc(projeto.nome));
  return linhasDoBanco.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// As últimas 200 linhas da pessoa, da data mais recente para a mais antiga e, no mesmo dia, o último lançado
// primeiro. Só as dela. Inclui projeto hoje arquivado ou do qual ela saiu (o nome do projeto vem junto).
export async function listarApontamentos(db: Db, pessoaId: string): Promise<ApontamentoNaLista[]> {
  return db
    .select({
      id: apontamento.id,
      pessoaId: apontamento.pessoaId,
      projetoId: apontamento.projetoId,
      data: apontamento.data,
      minutos: apontamento.minutos,
      descricao: apontamento.descricao,
      faturavel: apontamento.faturavel,
      projetoNome: projeto.nome,
      clienteNome: cliente.nome,
    })
    .from(apontamento)
    .innerJoin(projeto, eq(projeto.id, apontamento.projetoId))
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(eq(apontamento.pessoaId, pessoaId))
    .orderBy(desc(apontamento.data), desc(apontamento.createdAt))
    .limit(LIMITE_DA_LISTA);
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
