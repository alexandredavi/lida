// Regras do lançamento de horas (#20) como o protótipo as simula, em memória. O /fsf:dev leva as regras para o
// domínio (src/lib/domain) com testes de unidade e faz a action validar de novo no servidor.
import type { Apontamento, ProjetoParaApontar } from "@/lib/types/apontamento";

const MINUTOS_POR_DIA = 24 * 60;

// "2h30", "2h", "45min", "45m", "2:30", "2,5" ou "2.5" → minutos. Texto que não é duração → null.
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

// "02/12/2026" → "2026-12-02". Data que não existe no calendário → null.
export function lerData(texto: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [, dia, mes, ano] = m;
  const d = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  if (d.getUTCDate() !== Number(dia) || d.getUTCMonth() !== Number(mes) - 1) return null;
  return `${ano}-${mes}-${dia}`;
}

const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

// "2026-12-02" → "Quarta".
export function diaDaSemana(iso: string): string {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return SEMANA[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
}

export type CamposDoApontamento = {
  projetoId: string | null;
  data: string;
  duracao: string;
  descricao: string;
  naoFaturavel: boolean;
};

export type ErrosDoApontamento = Partial<Record<"projeto" | "data" | "duracao" | "descricao", string>>;

// AC-20.3: confere tudo antes de salvar e devolve o que falta em cada campo. Só projetos da lista (alocados e
// ativos) são aceitos. Projeto interno nunca é cobrado, então fica não faturável de qualquer jeito.
export function validarApontamento(
  campos: CamposDoApontamento,
  projetos: ProjetoParaApontar[],
  pessoaId: string,
): { ok: true; apontamento: Omit<Apontamento, "id"> } | { ok: false; erros: ErrosDoApontamento } {
  const erros: ErrosDoApontamento = {};
  const projeto = projetos.find((p) => p.id === campos.projetoId);
  if (!projeto) erros.projeto = "Escolha o projeto.";

  const data = lerData(campos.data);
  if (!campos.data.trim()) erros.data = "Informe a data.";
  else if (!data) erros.data = "Use a data no formato dd/mm/aaaa.";

  const minutos = lerDuracao(campos.duracao);
  if (!campos.duracao.trim()) erros.duracao = "Informe a duração. Ex.: 2h30.";
  else if (minutos === null) erros.duracao = "Não entendi a duração. Escreva como 2h30, 45min ou 1,5.";
  else if (minutos === 0) erros.duracao = "A duração precisa ser maior que zero.";
  else if (minutos > MINUTOS_POR_DIA) erros.duracao = "A duração passa de 24h num dia só.";

  const descricao = campos.descricao.trim();
  if (!descricao) erros.descricao = "Escreva o que você fez.";

  if (!projeto || !data || !minutos || minutos > MINUTOS_POR_DIA || !descricao) return { ok: false, erros };
  return {
    ok: true,
    apontamento: {
      pessoaId,
      projetoId: projeto.id,
      data,
      minutos,
      descricao,
      faturavel: projeto.clienteNome !== null && !campos.naoFaturavel,
    },
  };
}

export type DiaDeApontamentos = { data: string; totalMinutos: number; apontamentos: Apontamento[] };

// A lista da pessoa, um grupo por dia, do mais recente para o mais antigo. Dentro do dia, o último lançado vem antes.
export function agruparPorDia(apontamentos: Apontamento[]): DiaDeApontamentos[] {
  const porDia = new Map<string, Apontamento[]>();
  for (const a of apontamentos) porDia.set(a.data, [...(porDia.get(a.data) ?? []), a]);
  return [...porDia.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([data, lista]) => ({
      data,
      totalMinutos: lista.reduce((soma, a) => soma + a.minutos, 0),
      apontamentos: lista,
    }));
}
