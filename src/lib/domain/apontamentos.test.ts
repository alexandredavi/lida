import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { alocarPessoa, removerAlocacao } from "./alocacoes";
import { arquivarCliente, arquivarProjeto } from "./arquivo";
import {
  agruparPorDia,
  duracaoCurta,
  lerDuracao,
  listarApontamentos,
  listarProjetosParaApontar,
  registrarApontamento,
  validarApontamento,
} from "./apontamentos";
import { cadastrarCliente } from "./clientes";
import { cadastrarProjeto } from "./projetos";
import { desativarPessoa } from "./time";

const AGORA = new Date("2026-12-02T15:00:00.000Z");

async function cenario() {
  const db = await criarDbDeTeste();
  const g = await criarGestorInicial(db, {
    nome: "Bruno Carvalho",
    email: "bruno.carvalho@estudiopaineira.com.br",
    senhaHash: "h",
  });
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
  const interno = await cadastrarProjeto(db, { clienteId: null, nome: "Treinamento", porId: gestor.id, agora: AGORA });
  if (!interno.ok) throw new Error("projeto interno não criado");
  for (const projetoId of [p.projeto.id, interno.projeto.id]) {
    await alocarPessoa(db, { projetoId, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
  }
  return { db, gestor, ana, caio, cliente: c.cliente, projeto: p.projeto, interno: interno.projeto };
}

const CAMPOS = { data: "02/12/2026", duracao: "2h30", descricao: "Reunião de kickoff" };

describe("lerDuracao", () => {
  it("lê os formatos aceitos em minutos", () => {
    expect(lerDuracao("2h30")).toBe(150);
    expect(lerDuracao("2h")).toBe(120);
    expect(lerDuracao("45min")).toBe(45);
    expect(lerDuracao("45m")).toBe(45);
    expect(lerDuracao("2:30")).toBe(150);
    expect(lerDuracao("2,5")).toBe(150);
    expect(lerDuracao("2.5")).toBe(150);
    expect(lerDuracao(" 1 h 15 ")).toBe(75);
  });

  it("devolve null para texto que não é duração e 0 para zero", () => {
    expect(lerDuracao("")).toBeNull();
    expect(lerDuracao("abc")).toBeNull();
    expect(lerDuracao("2h75")).toBeNull();
    expect(lerDuracao("2:75")).toBeNull();
    expect(lerDuracao("0")).toBe(0);
    expect(lerDuracao("0h00")).toBe(0);
  });
});

describe("duracaoCurta", () => {
  it("escreve sempre com os minutos", () => {
    expect(duracaoCurta(150)).toBe("2h30");
    expect(duracaoCurta(300)).toBe("5h00");
    expect(duracaoCurta(50)).toBe("0h50");
  });
});

describe("agruparPorDia", () => {
  it("agrupa por dia, do mais recente ao mais antigo, com o total do dia", () => {
    const a = (id: string, data: string, minutos: number) => ({ id, data, minutos });
    const dias = agruparPorDia([a("1", "2026-12-02", 60), a("2", "2026-12-17", 30), a("3", "2026-12-02", 90)]);
    expect(dias.map((d) => d.data)).toEqual(["2026-12-17", "2026-12-02"]);
    expect(dias[1].totalMinutos).toBe(150);
    expect(dias[1].apontamentos.map((x) => x.id)).toEqual(["1", "3"]);
  });
});

describe("validarApontamento", () => {
  it("aceita campos válidos e devolve os dados lidos", () => {
    const r = validarApontamento({ projetoId: "p1", ...CAMPOS, descricao: "  Reunião de kickoff  " });
    expect(r).toEqual({
      ok: true,
      dados: { projetoId: "p1", data: "2026-12-02", minutos: 150, descricao: "Reunião de kickoff" },
    });
  });

  it("devolve um código por campo com problema", () => {
    expect(validarApontamento({ projetoId: "", data: "", duracao: "", descricao: "  " })).toEqual({
      ok: false,
      campos: { projeto: "vazio", data: "vazio", duracao: "vazio", descricao: "vazio" },
    });
    expect(validarApontamento({ projetoId: "p1", data: "31/02/2026", duracao: "abc", descricao: "x" })).toEqual({
      ok: false,
      campos: { data: "formato", duracao: "formato" },
    });
    expect(validarApontamento({ projetoId: "p1", ...CAMPOS, duracao: "0" })).toEqual({
      ok: false,
      campos: { duracao: "zero" },
    });
  });

  it("barra duração acima de 24h e descrição acima de 500 caracteres", () => {
    expect(validarApontamento({ projetoId: "p1", ...CAMPOS, duracao: "24h" }).ok).toBe(true);
    expect(validarApontamento({ projetoId: "p1", ...CAMPOS, duracao: "24h01" })).toEqual({
      ok: false,
      campos: { duracao: "limite" },
    });
    expect(validarApontamento({ projetoId: "p1", ...CAMPOS, descricao: "a".repeat(500) }).ok).toBe(true);
    expect(validarApontamento({ projetoId: "p1", ...CAMPOS, descricao: "a".repeat(501) })).toEqual({
      ok: false,
      campos: { descricao: "limite" },
    });
  });

  it("recusa ano fora de 2000 a 2100", () => {
    expect(validarApontamento({ projetoId: "p1", ...CAMPOS, data: "02/12/1999" })).toEqual({
      ok: false,
      campos: { data: "formato" },
    });
  });
});

describe("registrarApontamento", () => {
  it("grava o apontamento como faturável no projeto com cliente (AC-20.1)", async () => {
    const { db, ana, projeto } = await cenario();
    const r = await registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.apontamento).toMatchObject({
      pessoaId: ana.id,
      projetoId: projeto.id,
      data: "2026-12-02",
      minutos: 150,
      descricao: "Reunião de kickoff",
      faturavel: true,
    });
    expect(r.projetoNome).toBe("Portal");
    expect(r.comCliente).toBe(true);
    const lista = await listarApontamentos(db, ana.id);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ id: r.apontamento.id, minutos: 150, projetoNome: "Portal", clienteNome: "Acme" });
  });

  it("grava como não faturável com a caixa marcada e no projeto interno (AC-20.2)", async () => {
    const { db, ana, projeto, interno } = await cenario();
    const marcado = await registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: true });
    const emInterno = await registrarApontamento(db, { pessoaId: ana.id, projetoId: interno.id, ...CAMPOS, naoFaturavel: false });
    expect(marcado.ok && marcado.apontamento.faturavel).toBe(false);
    expect(emInterno.ok && emInterno.apontamento.faturavel).toBe(false);
    expect(emInterno.ok && emInterno.comCliente).toBe(false);
  });

  it("não grava com campo inválido (AC-20.3)", async () => {
    const { db, ana, projeto } = await cenario();
    const r = await registrarApontamento(db, {
      pessoaId: ana.id,
      projetoId: "",
      data: "02/12/2026",
      duracao: "0",
      descricao: "",
      naoFaturavel: false,
    });
    expect(r).toEqual({
      ok: false,
      erro: "validacao",
      campos: { projeto: "vazio", duracao: "zero", descricao: "vazio" },
    });
    const longa = await registrarApontamento(db, {
      pessoaId: ana.id,
      projetoId: projeto.id,
      ...CAMPOS,
      descricao: "a".repeat(501),
      naoFaturavel: false,
    });
    expect(longa.ok).toBe(false);
    expect(await listarApontamentos(db, ana.id)).toHaveLength(0);
  });

  it("recusa projeto onde a pessoa não está alocada", async () => {
    const { db, caio, projeto } = await cenario();
    const r = await registrarApontamento(db, { pessoaId: caio.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    expect(r).toEqual({ ok: false, erro: "nao-alocada" });
    const fantasma = await registrarApontamento(db, { pessoaId: caio.id, projetoId: "nao-existe", ...CAMPOS, naoFaturavel: false });
    expect(fantasma).toEqual({ ok: false, erro: "nao-alocada" });
  });

  it("recusa projeto arquivado e cliente arquivado", async () => {
    const { db, gestor, ana, projeto, interno, cliente } = await cenario();
    await arquivarProjeto(db, { projetoId: interno.id, porId: gestor.id, agora: AGORA });
    const r1 = await registrarApontamento(db, { pessoaId: ana.id, projetoId: interno.id, ...CAMPOS, naoFaturavel: false });
    expect(r1).toEqual({ ok: false, erro: "projeto-arquivado" });
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: AGORA });
    const r2 = await registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    expect(r2).toEqual({ ok: false, erro: "projeto-arquivado" });
    expect(await listarApontamentos(db, ana.id)).toHaveLength(0);
  });

  it("recusa pessoa inativa", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const r = await registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    expect(r).toEqual({ ok: false, erro: "pessoa-inativa" });
  });
});

describe("listarProjetosParaApontar", () => {
  it("lista só os projetos alocados, em ordem de nome, com o cliente (null no interno)", async () => {
    const { db, ana, projeto, interno } = await cenario();
    expect(await listarProjetosParaApontar(db, ana.id)).toEqual([
      { id: projeto.id, nome: "Portal", clienteNome: "Acme" },
      { id: interno.id, nome: "Treinamento", clienteNome: null },
    ]);
  });

  it("fica vazia sem alocação, com projeto arquivado e com pessoa inativa (AC-20.4)", async () => {
    const { db, gestor, ana, caio, projeto, interno } = await cenario();
    expect(await listarProjetosParaApontar(db, caio.id)).toEqual([]);
    await arquivarProjeto(db, { projetoId: interno.id, porId: gestor.id, agora: AGORA });
    expect((await listarProjetosParaApontar(db, ana.id)).map((p) => p.id)).toEqual([projeto.id]);
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    expect(await listarProjetosParaApontar(db, ana.id)).toEqual([]);
  });
});

describe("listarApontamentos", () => {
  it("ordena pela data mais recente e, no mesmo dia, pelo último lançado", async () => {
    const { db, ana, projeto } = await cenario();
    const lanca = (data: string, descricao: string) =>
      registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, data, duracao: "1h", descricao, naoFaturavel: false });
    await lanca("02/12/2026", "primeira");
    await lanca("17/12/2026", "outro dia");
    await lanca("02/12/2026", "segunda");
    const lista = await listarApontamentos(db, ana.id);
    expect(lista.map((a) => a.descricao)).toEqual(["outro dia", "segunda", "primeira"]);
  });

  it("não devolve horas de outra pessoa", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: gestor.id, porId: gestor.id, agora: AGORA });
    await registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    await registrarApontamento(db, { pessoaId: gestor.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    expect(await listarApontamentos(db, ana.id)).toHaveLength(1);
    expect((await listarApontamentos(db, ana.id))[0].pessoaId).toBe(ana.id);
  });

  it("mantém as horas de projeto arquivado ou do qual a pessoa saiu", async () => {
    const { db, gestor, ana, projeto, interno } = await cenario();
    await registrarApontamento(db, { pessoaId: ana.id, projetoId: projeto.id, ...CAMPOS, naoFaturavel: false });
    await registrarApontamento(db, { pessoaId: ana.id, projetoId: interno.id, ...CAMPOS, naoFaturavel: false });
    await arquivarProjeto(db, { projetoId: interno.id, porId: gestor.id, agora: AGORA });
    await removerAlocacao(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    const lista = await listarApontamentos(db, ana.id);
    expect(lista.map((a) => a.projetoNome).sort()).toEqual(["Portal", "Treinamento"]);
  });
});
