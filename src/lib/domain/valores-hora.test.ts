import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import type { ValorHora } from "@/lib/types/valor-hora";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { alocarPessoa } from "./alocacoes";
import { arquivarProjeto } from "./arquivo";
import { cadastrarCliente } from "./clientes";
import { cadastrarProjeto } from "./projetos";
import { desativarPessoa } from "./time";
import {
  lerData,
  lerReais,
  montarHistorico,
  obterValoresDaPessoa,
  registrarValoresHora,
  valoresDasPessoasDoProjeto,
  valorEmVigor,
  valorProgramado,
} from "./valores-hora";

const AGORA = new Date("2026-12-02T15:00:00.000Z");

async function cenario() {
  const db = await criarDbDeTeste();
  const g = await criarGestorInicial(db, { nome: "Bruno Carvalho", email: "bruno@estudiopaineira.com.br", senhaHash: "h" });
  if (!g.ok) throw new Error("gestor não criado");
  const gestor = g.pessoa;
  const pessoa = async (nome: string, email: string) => {
    const r = await criarPessoaComSenha(db, { nome, email, papel: "profissional", senhaHash: "h" });
    if (!r.ok) throw new Error("pessoa não criada");
    return r.pessoa;
  };
  const ana = await pessoa("Ana Paula Ferreira", "ana@estudiopaineira.com.br");
  const caio = await pessoa("Caio Mendes", "caio@estudiopaineira.com.br");
  const c = await cadastrarCliente(db, { nome: "Acme", porId: gestor.id, agora: AGORA });
  if (!c.ok) throw new Error("cliente não criado");
  const p = await cadastrarProjeto(db, { clienteId: c.cliente.id, nome: "Portal", porId: gestor.id, agora: AGORA });
  if (!p.ok) throw new Error("projeto não criado");
  const outro = await cadastrarProjeto(db, { clienteId: c.cliente.id, nome: "Loja", porId: gestor.id, agora: AGORA });
  if (!outro.ok) throw new Error("projeto não criado");
  const interno = await cadastrarProjeto(db, { clienteId: null, nome: "Institucional", porId: gestor.id, agora: AGORA });
  if (!interno.ok) throw new Error("projeto não criado");
  for (const projetoId of [p.projeto.id, outro.projeto.id, interno.projeto.id]) {
    for (const pessoaId of [ana.id, caio.id]) await alocarPessoa(db, { projetoId, pessoaId, porId: gestor.id, agora: AGORA });
  }
  return { db, gestor, ana, caio, projeto: p.projeto, outro: outro.projeto, interno: interno.projeto };
}

function v(tipo: "pago" | "cobrado", centavos: number, aPartirDe: string): ValorHora {
  return { id: `${tipo}-${aPartirDe}`, projetoId: "p", pessoaId: "x", tipo, centavos, aPartirDe };
}

describe("registrarValoresHora", () => {
  it("grava um tipo ou os dois", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const um = await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: ana.id, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2026-12-01", porId: gestor.id,
    });
    expect(um).toEqual({ ok: true, gravados: [{ tipo: "pago", centavos: 8000 }], aPartirDe: "2026-12-01" });
    const dois = await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: ana.id, pagoCentavos: 9000, cobradoCentavos: 15000, aPartirDe: "2027-02-01", porId: gestor.id,
    });
    expect(dois).toEqual({
      ok: true,
      gravados: [{ tipo: "pago", centavos: 9000 }, { tipo: "cobrado", centavos: 15000 }],
      aPartirDe: "2027-02-01",
    });
  });

  it("uma data posterior encerra o anterior na véspera (AC-19.1)", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, cobradoCentavos: null, porId: gestor.id };
    await registrarValoresHora(db, { ...base, pagoCentavos: 8000, aPartirDe: "2026-12-01" });
    const r = await registrarValoresHora(db, { ...base, pagoCentavos: 9000, aPartirDe: "2027-02-01" });
    expect(r.ok).toBe(true);
    const dados = await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    const historico = montarHistorico(dados?.valores ?? [], "pago", "2027-03-01");
    expect(historico.map((p) => [p.valor.centavos, p.valor.aPartirDe, p.ate, p.situacao])).toEqual([
      [9000, "2027-02-01", null, "em-vigor"],
      [8000, "2026-12-01", "2027-01-31", "encerrado"],
    ]);
  });

  it("aceita data anterior ao primeiro valor e entre dois valores", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, cobradoCentavos: null, porId: gestor.id };
    await registrarValoresHora(db, { ...base, pagoCentavos: 8000, aPartirDe: "2026-06-01" });
    await registrarValoresHora(db, { ...base, pagoCentavos: 9000, aPartirDe: "2027-06-01" });
    expect((await registrarValoresHora(db, { ...base, pagoCentavos: 7000, aPartirDe: "2026-01-01" })).ok).toBe(true);
    expect((await registrarValoresHora(db, { ...base, pagoCentavos: 8500, aPartirDe: "2026-12-01" })).ok).toBe(true);
    const dados = await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect((dados?.valores ?? []).map((x) => x.aPartirDe)).toEqual(["2026-01-01", "2026-06-01", "2026-12-01", "2027-06-01"]);
  });

  it("recusa a mesma data do mesmo tipo (conflito, AC-19.2)", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, cobradoCentavos: null, porId: gestor.id };
    await registrarValoresHora(db, { ...base, pagoCentavos: 8000, aPartirDe: "2027-02-01" });
    const r = await registrarValoresHora(db, { ...base, pagoCentavos: 9000, aPartirDe: "2027-02-01" });
    expect(r).toEqual({ ok: false, erro: "conflito", tipos: ["pago"] });
    const dados = await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(dados?.valores).toHaveLength(1);
  });

  it("com os dois tipos e só um em conflito, nada é gravado", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id };
    await registrarValoresHora(db, { ...base, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01" });
    const r = await registrarValoresHora(db, { ...base, pagoCentavos: 9000, cobradoCentavos: 15000, aPartirDe: "2027-02-01" });
    expect(r).toEqual({ ok: false, erro: "conflito", tipos: ["pago"] });
    const dados = await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(dados?.valores.map((x) => x.tipo)).toEqual(["pago"]);
  });

  it("a mesma data em tipo diferente, outra pessoa ou outro projeto não conflita", async () => {
    const { db, gestor, ana, caio, projeto, outro } = await cenario();
    const base = { pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01", porId: gestor.id };
    await registrarValoresHora(db, { ...base, projetoId: projeto.id, pessoaId: ana.id });
    const cobrado = await registrarValoresHora(db, {
      ...base, projetoId: projeto.id, pessoaId: ana.id, pagoCentavos: null, cobradoCentavos: 15000,
    });
    expect(cobrado.ok).toBe(true);
    expect((await registrarValoresHora(db, { ...base, projetoId: projeto.id, pessoaId: caio.id })).ok).toBe(true);
    expect((await registrarValoresHora(db, { ...base, projetoId: outro.id, pessoaId: ana.id })).ok).toBe(true);
  });

  it("o índice único barra a corrida com 23505", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: ana.id, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01", porId: gestor.id,
    });
    await expect(
      db.execute(sql`
        insert into valor_hora (id, projeto_id, pessoa_id, tipo, centavos, a_partir_de)
        values ('x', ${projeto.id}::text, ${ana.id}::text, 'pago', 9000, '2027-02-01'::date)
      `),
    ).rejects.toMatchObject({ cause: { code: "23505" } });
  });

  it("recusa quem não é gestor (sem-permissao)", async () => {
    const { db, ana, caio, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: caio.id, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01", porId: ana.id,
    });
    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
  });

  it("recusa quem não está alocado (nao-alocada)", async () => {
    const { db, gestor, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: gestor.id, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01", porId: gestor.id,
    });
    expect(r).toEqual({ ok: false, erro: "nao-alocada" });
  });

  it("recusa pessoa inativa (pessoa-inativa)", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: ana.id, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01", porId: gestor.id,
    });
    expect(r).toEqual({ ok: false, erro: "pessoa-inativa" });
  });

  it("recusa projeto arquivado (projeto-arquivado)", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await arquivarProjeto(db, { projetoId: projeto.id, porId: gestor.id, agora: AGORA });
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id, pessoaId: ana.id, pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2027-02-01", porId: gestor.id,
    });
    expect(r).toEqual({ ok: false, erro: "projeto-arquivado" });
  });

  it("recusa valor cobrado em projeto interno (sem-cobranca)", async () => {
    const { db, gestor, ana, interno } = await cenario();
    const base = { projetoId: interno.id, pessoaId: ana.id, aPartirDe: "2027-02-01", porId: gestor.id };
    expect(await registrarValoresHora(db, { ...base, pagoCentavos: 8000, cobradoCentavos: 15000 })).toEqual({
      ok: false,
      erro: "sem-cobranca",
    });
    expect((await registrarValoresHora(db, { ...base, pagoCentavos: 8000, cobradoCentavos: null })).ok).toBe(true);
  });
});

describe("obterValoresDaPessoa", () => {
  it("devolve os valores do mais antigo para o mais novo e o contexto da tela", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, cobradoCentavos: null, porId: gestor.id };
    await registrarValoresHora(db, { ...base, pagoCentavos: 9000, aPartirDe: "2027-02-01" });
    await registrarValoresHora(db, { ...base, pagoCentavos: 8000, aPartirDe: "2026-12-01" });
    const r = await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(r?.valores.map((x) => [x.centavos, x.aPartirDe])).toEqual([[8000, "2026-12-01"], [9000, "2027-02-01"]]);
    expect(r?.projeto).toMatchObject({ nome: "Portal", clienteNome: "Acme", arquivadoEm: null });
    expect(r?.pessoa).toMatchObject({ id: ana.id, nome: "Ana Paula Ferreira", ativo: true });
  });

  it("devolve null para quem não é gestor, projeto inexistente e pessoa não alocada", async () => {
    const { db, gestor, ana, caio, projeto } = await cenario();
    expect(await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: caio.id, porId: ana.id })).toBeNull();
    expect(await obterValoresDaPessoa(db, { projetoId: "nao-existe", pessoaId: ana.id, porId: gestor.id })).toBeNull();
    expect(await obterValoresDaPessoa(db, { projetoId: projeto.id, pessoaId: gestor.id, porId: gestor.id })).toBeNull();
  });
});

describe("valoresDasPessoasDoProjeto", () => {
  it("devolve os valores de todas as pessoas do projeto, só para o gestor", async () => {
    const { db, gestor, ana, caio, projeto, outro } = await cenario();
    const base = { pagoCentavos: 8000, cobradoCentavos: null, aPartirDe: "2026-12-01", porId: gestor.id };
    await registrarValoresHora(db, { ...base, projetoId: projeto.id, pessoaId: ana.id });
    await registrarValoresHora(db, { ...base, projetoId: projeto.id, pessoaId: caio.id });
    await registrarValoresHora(db, { ...base, projetoId: outro.id, pessoaId: ana.id });
    const r = await valoresDasPessoasDoProjeto(db, { projetoId: projeto.id, porId: gestor.id });
    expect(r.map((x) => x.pessoaId).sort()).toEqual([ana.id, caio.id].sort());
    expect(await valoresDasPessoasDoProjeto(db, { projetoId: projeto.id, porId: ana.id })).toEqual([]);
  });
});

describe("montarHistorico", () => {
  const valores = [v("pago", 8000, "2026-12-01"), v("pago", 9000, "2027-02-01"), v("cobrado", 15000, "2026-12-01")];

  it("termina cada período na véspera do seguinte, do mais novo para o mais antigo", () => {
    const h = montarHistorico(valores, "pago", "2027-01-15");
    expect(h.map((p) => [p.valor.centavos, p.ate, p.situacao])).toEqual([
      [9000, null, "programado"],
      [8000, "2027-01-31", "em-vigor"],
    ]);
  });

  it("marca encerrado e em vigor, e vira o ano na véspera", () => {
    const h = montarHistorico([v("pago", 1, "2027-01-01"), v("pago", 2, "2027-03-01")], "pago", "2027-04-01");
    expect(h.map((p) => [p.ate, p.situacao])).toEqual([[null, "em-vigor"], ["2027-02-28", "encerrado"]]);
    expect(montarHistorico([v("pago", 1, "2026-03-01"), v("pago", 2, "2027-01-01")], "pago", "2027-02-01")[1].ate).toBe(
      "2026-12-31",
    );
  });

  it("é vazio para um tipo sem valores", () => {
    expect(montarHistorico([v("pago", 1, "2027-01-01")], "cobrado", "2027-02-01")).toEqual([]);
  });
});

describe("valorEmVigor", () => {
  const valores = [v("pago", 8000, "2026-12-01"), v("pago", 9000, "2027-02-01")];
  it("devolve o valor de data mais recente que já começou", () => {
    expect(valorEmVigor(valores, "pago", "2027-01-31")?.centavos).toBe(8000);
    expect(valorEmVigor(valores, "pago", "2027-02-01")?.centavos).toBe(9000);
  });
  it("é null antes do primeiro valor ou sem o tipo", () => {
    expect(valorEmVigor(valores, "pago", "2026-11-30")).toBeNull();
    expect(valorEmVigor(valores, "cobrado", "2027-02-01")).toBeNull();
  });
});

describe("valorProgramado", () => {
  const valores = [v("pago", 8000, "2026-12-01"), v("pago", 9000, "2027-02-01"), v("pago", 9500, "2027-08-01")];
  it("devolve o próximo valor que ainda não começou", () => {
    expect(valorProgramado(valores, "pago", "2027-01-01")?.centavos).toBe(9000);
  });
  it("é null sem reajuste à frente", () => {
    expect(valorProgramado(valores, "pago", "2027-08-01")).toBeNull();
    expect(valorProgramado(valores, "cobrado", "2027-01-01")).toBeNull();
  });
});

describe("lerReais", () => {
  it("lê os formatos em reais como centavos", () => {
    for (const [texto, centavos] of [["84,50", 8450], ["84,5", 8450], ["84", 8400], ["1.287,40", 128740], ["R$ 84,50", 8450]] as const) {
      expect(lerReais(texto)).toEqual({ ok: true, valor: centavos });
    }
  });
  it("distingue vazio, formato inválido e zero", () => {
    expect(lerReais("  ")).toEqual({ ok: false, motivo: "vazio" });
    expect(lerReais("abc")).toEqual({ ok: false, motivo: "formato" });
    expect(lerReais("84,555")).toEqual({ ok: false, motivo: "formato" });
    expect(lerReais("0,00")).toEqual({ ok: false, motivo: "zero" });
  });
  it("recusa valor acima do que cabe em centavos (integer)", () => {
    expect(lerReais("21.474.836,47")).toEqual({ ok: true, valor: 2147483647 });
    expect(lerReais("21.474.836,48")).toEqual({ ok: false, motivo: "alto" });
    expect(lerReais("99999999")).toEqual({ ok: false, motivo: "alto" });
    expect(lerReais("30.000.000,00")).toEqual({ ok: false, motivo: "alto" });
  });
});

describe("lerData", () => {
  it("lê dd/mm/aaaa e 8 dígitos como aaaa-mm-dd", () => {
    expect(lerData("01/02/2027")).toBe("2027-02-01");
    expect(lerData("01022027")).toBe("2027-02-01");
  });
  it("é null para formato errado e data inexistente", () => {
    expect(lerData("31/02/2027")).toBeNull();
    expect(lerData("1/2/2027")).toBeNull();
    expect(lerData("")).toBeNull();
  });
});
