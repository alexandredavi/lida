// Regras do timer (#21): no máximo um timer rodando por pessoa (a PK de `timer` é a própria pessoa). Iniciar e
// parar são, cada um, um único comando SQL; parar grava o apontamento da #20 com a duração arredondada ao minuto.
// O instante vem sempre do `agora` passado por quem chama (a action passa new Date()), nunca do now() do banco.
// O domínio só devolve códigos; os textos de tela ficam em src/lib/textos-timer.ts.
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { alocacao, cliente, projeto, timer, user } from "@/db/schema";
import type { Apontamento } from "@/lib/types/apontamento";
import type { TimerRodando } from "@/lib/types/timer";
import { LIMITE_DA_DESCRICAO, MINUTOS_POR_DIA } from "./apontamentos";

// 2712 → "00:45:12". Negativo → "00:00:00". Passa de 99 horas? Continua contando ("100:00:00").
export function relogio(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor((s % 3600) / 60);
  return [horas, minutos, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

// A duração do apontamento que o timer gera: arredondada ao minuto mais próximo (2712 → 45; 2731 → 46; 29 → 0).
// É a mesma conta do SQL de `fecharTimer`: floor((segundos + 30) / 60).
export function minutosDoTimer(segundos: number): number {
  return Math.floor((Math.max(0, Math.floor(segundos)) + 30) / 60);
}

// A descrição com que o timer para: sem espaços nas pontas, não vazia e até o limite da #20. Usada por `fecharTimer`
// e pela simulação do protótipo, para os dois recusarem a mesma coisa.
export function validarDescricaoDoTimer(
  descricao: string,
): { ok: true; descricao: string } | { ok: false; campo: "vazio" | "limite" } {
  const limpa = descricao.trim();
  if (!limpa) return { ok: false, campo: "vazio" };
  if (limpa.length > LIMITE_DA_DESCRICAO) return { ok: false, campo: "limite" };
  return { ok: true, descricao: limpa };
}

// Pela duração em minutos, o motivo de o timer parar sem lançar: "curto" abaixo de 1 minuto, "longo" acima de 24h.
// null quando a duração cabe num apontamento.
export function desfechoPelaDuracao(minutos: number): "curto" | "longo" | null {
  if (minutos < 1) return "curto";
  if (minutos > MINUTOS_POR_DIA) return "longo";
  return null;
}

// Segundos entre o início (ISO) e agora (em segundos desde 1970). Nunca negativo.
export function segundosDesde(iniciadoEm: string, agoraEmSegundos: number): number {
  return Math.max(0, Math.floor(agoraEmSegundos - Date.parse(iniciadoEm) / 1000));
}

// Quanto o tempo já rendeu, em centavos, pelo valor por hora (00:45:12 a R$ 84,50/h → 6366). Sem uso na tela da
// #21 (a profissional não vê o próprio valor até a #26).
export function valorAteAgora(segundos: number, centavosPorHora: number): number {
  return Math.round((Math.max(0, segundos) * centavosPorHora) / 3600);
}

const diaEmSaoPaulo = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export type ErroAoAbrir = "validacao" | "ja-rodando" | "pessoa-inativa" | "nao-alocada" | "projeto-arquivado";
export type ResultadoAbrirTimer =
  | { ok: true; timer: TimerRodando }
  | { ok: false; erro: "validacao"; campos: { projeto: "vazio" } }
  | { ok: false; erro: "ja-rodando"; projetoNome: string }
  | { ok: false; erro: Exclude<ErroAoAbrir, "validacao" | "ja-rodando"> };

// AC-21.1 e AC-21.3: um único INSERT … SELECT … ON CONFLICT (pessoa_id) DO NOTHING RETURNING, que só grava com a
// pessoa ativa, alocada no projeto, e o projeto e o cliente sem arquivamento. Sem linha, uma leitura diz o motivo.
export async function abrirTimer(
  db: Db,
  dados: { pessoaId: string; projetoId: string; agora: Date },
): Promise<ResultadoAbrirTimer> {
  const projetoId = dados.projetoId.trim();
  if (!projetoId) return { ok: false, erro: "validacao", campos: { projeto: "vazio" } };
  const agora = dados.agora.toISOString();

  const resultado = await db.execute(sql`
    with novo as (
      insert into timer (pessoa_id, projeto_id, iniciado_em)
      select u.id, p.id, ${agora}::timestamptz
      from "user" u
      join alocacao a on a.pessoa_id = u.id
      join projeto p on p.id = a.projeto_id
      left join cliente c on c.id = p.cliente_id
      where u.id = ${dados.pessoaId}::text and u.ativo = true
        and p.id = ${projetoId}::text and p.arquivado_em is null
        and (c.id is null or c.arquivado_em is null)
      on conflict (pessoa_id) do nothing
      returning projeto_id
    )
    select novo.projeto_id, p.nome as projeto_nome, c.nome as cliente_nome
    from novo
    join projeto p on p.id = novo.projeto_id
    left join cliente c on c.id = p.cliente_id
  `);
  const [gravado] = linhas<{ projeto_id: string; projeto_nome: string; cliente_nome: string | null }>(resultado);
  if (gravado) {
    return {
      ok: true,
      timer: {
        projetoId: gravado.projeto_id,
        projetoNome: gravado.projeto_nome,
        clienteNome: gravado.cliente_nome,
        iniciadoEm: agora,
        segundos: 0,
      },
    };
  }

  // Nada foi gravado: uma leitura diz por quê, nesta ordem.
  const [rodando] = await db
    .select({ projetoNome: projeto.nome })
    .from(timer)
    .innerJoin(projeto, eq(projeto.id, timer.projetoId))
    .where(eq(timer.pessoaId, dados.pessoaId))
    .limit(1);
  if (rodando) return { ok: false, erro: "ja-rodando", projetoNome: rodando.projetoNome };

  const [pessoa] = await db.select({ ativo: user.ativo }).from(user).where(eq(user.id, dados.pessoaId)).limit(1);
  if (!pessoa?.ativo) return { ok: false, erro: "pessoa-inativa" };

  const [alocada] = await db
    .select({ id: alocacao.pessoaId })
    .from(alocacao)
    .where(and(eq(alocacao.projetoId, projetoId), eq(alocacao.pessoaId, dados.pessoaId)))
    .limit(1);
  if (!alocada) return { ok: false, erro: "nao-alocada" };

  return { ok: false, erro: "projeto-arquivado" };
}

// AC-21.1 e AC-21.4: o timer da pessoa (só o dela), com `segundos` = agora − início. null sem timer. Devolve também o
// timer de projeto hoje arquivado ou do qual a pessoa saiu, para ela poder pará-lo.
export async function obterTimerRodando(db: Db, pessoaId: string, agora: Date): Promise<TimerRodando | null> {
  const [linha] = await db
    .select({
      projetoId: timer.projetoId,
      projetoNome: projeto.nome,
      clienteNome: cliente.nome,
      iniciadoEm: timer.iniciadoEm,
    })
    .from(timer)
    .innerJoin(projeto, eq(projeto.id, timer.projetoId))
    .leftJoin(cliente, eq(cliente.id, projeto.clienteId))
    .where(eq(timer.pessoaId, pessoaId))
    .limit(1);
  if (!linha) return null;
  const iniciadoEm = linha.iniciadoEm.toISOString();
  return {
    projetoId: linha.projetoId,
    projetoNome: linha.projetoNome,
    clienteNome: linha.clienteNome,
    iniciadoEm,
    segundos: segundosDesde(iniciadoEm, agora.getTime() / 1000),
  };
}

export type DesfechoSemLancamento = "curto" | "longo" | "nao-alocada" | "projeto-arquivado" | "pessoa-inativa";
export type ResultadoFecharTimer =
  | { ok: true; desfecho: "lancado"; segundos: number; projetoNome: string; apontamento: Apontamento }
  | { ok: true; desfecho: DesfechoSemLancamento; segundos: number; projetoNome: string }
  | { ok: false; erro: "validacao"; campos: { descricao: "vazio" | "limite" } }
  | { ok: false; erro: "sem-timer" };

// AC-21.2: descrição inválida não toca o timer (ele continua contando). Senão, um único comando apaga o timer e,
// com a duração entre 1 minuto e 24h e a pessoa ativa, alocada e o projeto e o cliente sem arquivamento, grava o
// apontamento do dia de `agora` em São Paulo (faturável no projeto com cliente). O desfecho diz o que aconteceu.
export async function fecharTimer(
  db: Db,
  dados: { pessoaId: string; descricao: string; agora: Date },
): Promise<ResultadoFecharTimer> {
  const validada = validarDescricaoDoTimer(dados.descricao);
  if (!validada.ok) return { ok: false, erro: "validacao", campos: { descricao: validada.campo } };
  const descricao = validada.descricao;

  const agora = dados.agora.toISOString();
  const data = diaEmSaoPaulo.format(dados.agora);
  const id = crypto.randomUUID();

  const resultado = await db.execute(sql`
    with parado as (
      delete from timer where pessoa_id = ${dados.pessoaId}::text
      returning pessoa_id, projeto_id, iniciado_em
    ),
    medido as (
      select pessoa_id, projeto_id, s.segundos, floor((s.segundos + 30) / 60)::integer as minutos
      from parado,
        lateral (select greatest(0, floor(extract(epoch from (${agora}::timestamptz - parado.iniciado_em))))::integer as segundos) s
    ),
    novo as (
      insert into apontamento (id, pessoa_id, projeto_id, data, minutos, descricao, faturavel)
      select ${id}::text, m.pessoa_id, p.id, ${data}::date, m.minutos, ${descricao}::text, (p.cliente_id is not null)
      from medido m
      join "user" u on u.id = m.pessoa_id
      join projeto p on p.id = m.projeto_id
      join alocacao a on a.projeto_id = p.id and a.pessoa_id = m.pessoa_id
      left join cliente c on c.id = p.cliente_id
      where m.minutos between 1 and ${MINUTOS_POR_DIA}::integer
        and u.ativo = true
        and p.arquivado_em is null
        and (c.id is null or c.arquivado_em is null)
      returning id, projeto_id, faturavel
    )
    select m.segundos, m.minutos, m.projeto_id, p.nome as projeto_nome, u.ativo,
      exists (select 1 from alocacao a where a.projeto_id = m.projeto_id and a.pessoa_id = m.pessoa_id) as alocada,
      novo.id as apontamento_id, novo.faturavel
    from medido m
    join projeto p on p.id = m.projeto_id
    join "user" u on u.id = m.pessoa_id
    left join novo on novo.projeto_id = m.projeto_id
  `);
  const [linha] = linhas<{
    segundos: number;
    minutos: number;
    projeto_id: string;
    projeto_nome: string;
    ativo: boolean;
    alocada: boolean;
    apontamento_id: string | null;
    faturavel: boolean | null;
  }>(resultado);
  if (!linha) return { ok: false, erro: "sem-timer" };

  const segundos = Number(linha.segundos);
  const minutos = Number(linha.minutos);
  const base = { segundos, projetoNome: linha.projeto_nome };
  if (linha.apontamento_id) {
    return {
      ok: true,
      desfecho: "lancado",
      ...base,
      apontamento: {
        id: linha.apontamento_id,
        pessoaId: dados.pessoaId,
        projetoId: linha.projeto_id,
        data,
        minutos,
        descricao,
        faturavel: Boolean(linha.faturavel),
      },
    };
  }
  const pelaDuracao = desfechoPelaDuracao(minutos);
  if (pelaDuracao) return { ok: true, desfecho: pelaDuracao, ...base };
  if (!linha.ativo) return { ok: true, desfecho: "pessoa-inativa", ...base };
  if (!linha.alocada) return { ok: true, desfecho: "nao-alocada", ...base };
  return { ok: true, desfecho: "projeto-arquivado", ...base };
}

// Só para o teste de aceite (rota /api/e2e/timer): recua o início do timer da pessoa em `minutos`. Devolve se
// havia timer.
export async function recuarTimer(db: Db, pessoaId: string, minutos: number): Promise<boolean> {
  const recuados = await db
    .update(timer)
    .set({ iniciadoEm: sql`${timer.iniciadoEm} - make_interval(mins => ${Math.floor(minutos)}::integer)` })
    .where(eq(timer.pessoaId, pessoaId))
    .returning({ pessoaId: timer.pessoaId });
  return recuados.length > 0;
}

// O driver local (PGlite) e o do Neon devolvem as linhas em `rows`.
function linhas<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] }).rows ?? []) as T[];
}
