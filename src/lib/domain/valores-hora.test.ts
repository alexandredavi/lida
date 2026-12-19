import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { alocarPessoa, removerAlocacao } from "./alocacoes";
import { arquivarProjeto } from "./arquivo";
import { cadastrarCliente } from "./clientes";
import { cadastrarProjeto } from "./projetos";
import { desativarPessoa } from "./time";
import {
  historico,
  lerData,
  lerReais,
  listarValoresDoProjeto,
  obterValorHoraDaPessoa,
  registrarValoresHora,
  valorEmVigor,
  valorProgramado,
} from "./valores-hora";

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
  return { db, gestor, ana, caio, projeto: p.projeto, interno: interno.projeto };
}

describe("lerReais", () => {
  it("lê os formatos aceitos em centavos", () => {
    expect(lerReais("84,50")).toEqual({ ok: true, centavos: 8450 });
    expect(lerReais("84,5")).toEqual({ ok: true, centavos: 8450 });
    expect(lerReais("84")).toEqual({ ok: true, centavos: 8400 });
    expect(lerReais("1.287,40")).toEqual({ ok: true, centavos: 128740 });
    expect(lerReais("R$ 84,50")).toEqual({ ok: true, centavos: 8450 });
  });

  it("recusa vazio, formato inválido, zero e acima do teto", () => {
    expect(lerReais("  ")).toEqual({ ok: false, motivo: "vazio" });
    expect(lerReais("abc")).toEqual({ ok: false, motivo: "formato" });
    expect(lerReais("84,555")).toEqual({ ok: false, motivo: "formato" });
    expect(lerReais("0,00")).toEqual({ ok: false, motivo: "zero" });
    expect(lerReais("100.000,01")).toEqual({ ok: false, motivo: "limite" });
    expect(lerReais("99999999999999")).toEqual({ ok: false, motivo: "limite" });
    expect(lerReais("100.000,00")).toEqual({ ok: true, centavos: 10_000_000 });
  });
});

describe("lerData", () => {
  it("lê dd/mm/aaaa e os 8 dígitos", () => {
    expect(lerData("01/12/2026")).toBe("2026-12-01");
    expect(lerData("01122026")).toBe("2026-12-01");
  });

  it("recusa dia que não existe e ano fora de 2000 a 2100", () => {
    expect(lerData("31/02/2026")).toBeNull();
    expect(lerData("01/01/1999")).toBeNull();
    expect(lerData("01/01/2101")).toBeNull();
    expect(lerData("amanhã")).toBeNull();
  });
});

describe("valorEmVigor", () => {
  const valores = [
    { tipo: "pago" as const, centavos: 8000, aPartirDe: "2026-06-01" },
    { tipo: "pago" as const, centavos: 9000, aPartirDe: "2027-01-01" },
    { tipo: "cobrado" as const, centavos: 15000, aPartirDe: "2026-06-01" },
  ];

  it("é o de data mais recente que já começou", () => {
    expect(valorEmVigor(valores, "pago", "2026-12-02")?.centavos).toBe(8000);
    expect(valorEmVigor(valores, "pago", "2027-01-01")?.centavos).toBe(9000);
    expect(valorEmVigor(valores, "cobrado", "2026-06-01")?.centavos).toBe(15000);
  });

  it("não há valor em vigor antes do primeiro, só o reajuste futuro", () => {
    expect(valorEmVigor(valores, "pago", "2026-05-31")).toBeNull();
    expect(valorEmVigor([valores[1]], "pago", "2026-12-02")).toBeNull();
  });
});

describe("valorProgramado", () => {
  it("é o primeiro valor que ainda não começou", () => {
    const valores = [
      { tipo: "pago" as const, centavos: 8000, aPartirDe: "2026-06-01" },
      { tipo: "pago" as const, centavos: 9000, aPartirDe: "2027-01-01" },
    ];
    expect(valorProgramado(valores, "pago", "2026-12-02")?.centavos).toBe(9000);
    expect(valorProgramado(valores, "pago", "2027-01-01")).toBeNull();
    expect(valorProgramado(valores, "cobrado", "2026-12-02")).toBeNull();
  });
});

describe("historico", () => {
  it("vai do mais novo ao mais antigo, com o fim na véspera do seguinte", () => {
    const valores = [
      { tipo: "pago" as const, centavos: 6835, aPartirDe: "2025-03-05" },
      { tipo: "pago" as const, centavos: 7615, aPartirDe: "2026-03-01" },
      { tipo: "pago" as const, centavos: 7840, aPartirDe: "2027-01-01" },
    ];
    const h = historico(valores, "pago", "2026-12-02");
    expect(h.map((p) => [p.valor.centavos, p.ate, p.situacao])).toEqual([
      [7840, null, "programado"],
      [7615, "2026-12-31", "em-vigor"],
      [6835, "2026-02-28", "encerrado"],
    ]);
  });
});

describe("registrarValoresHora", () => {
  const data = "01/12/2026";

  it("grava os dois valores com a mesma data", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80,00",
      cobrado: "150,00",
      data,
      porId: gestor.id,
    });
    expect(r).toEqual({
      ok: true,
      registrados: [
        { tipo: "pago", centavos: 8000 },
        { tipo: "cobrado", centavos: 15000 },
      ],
      aPartirDe: "2026-12-01",
    });
    const lista = await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id });
    expect(lista).toHaveLength(2);
  });

  it("grava só um dos tipos quando o outro vem vazio", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    expect(r.ok && r.registrados).toEqual([{ tipo: "pago", centavos: 8000 }]);
  });

  it("é tudo ou nada: um campo inválido não grava o outro", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "0,00",
      cobrado: "150,00",
      data,
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "validacao", campos: { pago: "zero" } });
    expect(await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id })).toEqual([]);
  });

  it("devolve os erros de todos os campos juntos", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "abc",
      cobrado: "200.000,00",
      data: "31/02/2026",
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "validacao", campos: { pago: "formato", cobrado: "limite", data: "formato" } });
  });

  it("pede ao menos um valor", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "validacao", campos: { geral: "nenhum" } });
  });

  it("recusa quem não é gestor", async () => {
    const { db, ana, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
      data,
      porId: ana.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "sem-permissao" });
  });

  it("recusa pessoa que não está alocada", async () => {
    const { db, gestor, caio, projeto } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: caio.id,
      pago: "80",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "nao-alocada" });
  });

  it("recusa projeto arquivado", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await arquivarProjeto(db, { projetoId: projeto.id, porId: gestor.id, agora: AGORA });
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "projeto-arquivado" });
  });

  it("recusa pessoa inativa", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const r = await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "pessoa-inativa" });
  });

  it("recusa valor cobrado em projeto interno, sem gravar o pago", async () => {
    const { db, gestor, ana, interno } = await cenario();
    const r = await registrarValoresHora(db, {
      projetoId: interno.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "150",
      data,
      porId: gestor.id,
    });
    expect(r).toMatchObject({ ok: false, erro: "projeto-interno" });
    expect(await listarValoresDoProjeto(db, { projetoId: interno.id, porId: gestor.id })).toEqual([]);
    const soPago = await registrarValoresHora(db, {
      projetoId: interno.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    expect(soPago.ok).toBe(true);
  });

  it("recusa o mesmo tipo na mesma data e não grava o outro tipo", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id };
    await registrarValoresHora(db, { ...base, pago: "80", cobrado: "", data });
    const r = await registrarValoresHora(db, { ...base, pago: "90", cobrado: "160", data });
    expect(r).toMatchObject({ ok: false, erro: "conflito", campos: { pago: "conflito" }, aPartirDe: "2026-12-01" });
    expect(r.ok === false && r.campos.cobrado).toBeUndefined();
    const lista = await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id });
    expect(lista).toHaveLength(1);
  });

  it("na corrida pelo mesmo tipo e dia, só um dos pedidos grava", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const pedido = (pago: string) =>
      registrarValoresHora(db, { projetoId: projeto.id, pessoaId: ana.id, pago, cobrado: "", data, porId: gestor.id });
    const [a, b] = await Promise.all([pedido("80"), pedido("90")]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const perdeu = a.ok ? b : a;
    expect(perdeu).toMatchObject({ ok: false, erro: "conflito" });
  });

  it("aceita um reajuste com data nova e guarda os dois", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, cobrado: "" };
    await registrarValoresHora(db, { ...base, pago: "80", data });
    const r = await registrarValoresHora(db, { ...base, pago: "78,40", data: "01/01/2027" });
    expect(r.ok).toBe(true);
    const lista = await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id });
    expect(lista?.map((v) => v.centavos)).toEqual([8000, 7840]);
  });

  it("uma data posterior encerra o anterior na véspera (AC-19.1)", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, cobrado: "" };
    await registrarValoresHora(db, { ...base, pago: "80,00", data: "01/12/2026" });
    const r = await registrarValoresHora(db, { ...base, pago: "90,00", data: "01/02/2027" });
    expect(r.ok).toBe(true);
    const dados = await obterValorHoraDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    const h = historico(dados?.valores ?? [], "pago", "2027-03-01");
    expect(h.map((p) => [p.valor.centavos, p.valor.aPartirDe, p.ate, p.situacao])).toEqual([
      [9000, "2027-02-01", null, "em-vigor"],
      [8000, "2026-12-01", "2027-01-31", "encerrado"],
    ]);
  });

  it("aceita data anterior ao primeiro valor e entre dois valores", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const base = { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, cobrado: "" };
    await registrarValoresHora(db, { ...base, pago: "80", data: "01/06/2026" });
    await registrarValoresHora(db, { ...base, pago: "90", data: "01/06/2027" });
    expect((await registrarValoresHora(db, { ...base, pago: "70", data: "01/01/2026" })).ok).toBe(true);
    expect((await registrarValoresHora(db, { ...base, pago: "85", data: "01/12/2026" })).ok).toBe(true);
    const lista = await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id });
    expect(lista?.map((v) => v.aPartirDe)).toEqual(["2026-01-01", "2026-06-01", "2026-12-01", "2027-06-01"]);
  });

  it("a mesma data em tipo diferente, outra pessoa ou outro projeto não conflita (AC-19.2)", async () => {
    const { db, gestor, ana, caio, projeto, interno } = await cenario();
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: caio.id, porId: gestor.id, agora: AGORA });
    const base = { porId: gestor.id, data: "01/02/2027" };
    await registrarValoresHora(db, { ...base, projetoId: projeto.id, pessoaId: ana.id, pago: "80", cobrado: "" });
    const cobrado = await registrarValoresHora(db, {
      ...base,
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "",
      cobrado: "150",
    });
    expect(cobrado.ok).toBe(true);
    const outraPessoa = await registrarValoresHora(db, {
      ...base,
      projetoId: projeto.id,
      pessoaId: caio.id,
      pago: "80",
      cobrado: "",
    });
    expect(outraPessoa.ok).toBe(true);
    const outroProjeto = await registrarValoresHora(db, {
      ...base,
      projetoId: interno.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
    });
    expect(outroProjeto.ok).toBe(true);
  });

  it("o valor sobrevive a remover e realocar a pessoa", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "",
      data,
      porId: gestor.id,
    });
    await removerAlocacao(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    const lista = await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id });
    expect(lista).toHaveLength(1);
  });
});

describe("listarValoresDoProjeto", () => {
  it("devolve lista vazia para quem está sem valor", async () => {
    const { db, gestor, projeto } = await cenario();
    expect(await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: gestor.id })).toEqual([]);
  });

  it("devolve null para profissional e para gestor inativo", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    expect(await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: ana.id })).toBeNull();
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const outro = await criarPessoaComSenha(db, {
      nome: "Gestora Dois",
      email: "g2@estudiopaineira.com.br",
      papel: "gestor",
      senhaHash: "h",
    });
    if (!outro.ok) throw new Error("gestora não criada");
    await desativarPessoa(db, { id: outro.pessoa.id, porId: gestor.id, agora: AGORA });
    expect(await listarValoresDoProjeto(db, { projetoId: projeto.id, porId: outro.pessoa.id })).toBeNull();
  });
});

describe("obterValorHoraDaPessoa", () => {
  it("devolve projeto, pessoa e valores para o gestor", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await registrarValoresHora(db, {
      projetoId: projeto.id,
      pessoaId: ana.id,
      pago: "80",
      cobrado: "150",
      data: "01/12/2026",
      porId: gestor.id,
    });
    const r = await obterValorHoraDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(r?.projeto.nome).toBe("Portal");
    expect(r?.projeto.clienteNome).toBe("Acme");
    expect(r?.pessoa).toMatchObject({ nome: "Ana Paula Ferreira", ativo: true });
    expect(r?.valores).toHaveLength(2);
  });

  it("devolve null para não gestor, projeto inexistente e pessoa fora do projeto", async () => {
    const { db, gestor, ana, caio, projeto } = await cenario();
    expect(await obterValorHoraDaPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: ana.id })).toBeNull();
    expect(await obterValorHoraDaPessoa(db, { projetoId: "x", pessoaId: ana.id, porId: gestor.id })).toBeNull();
    expect(await obterValorHoraDaPessoa(db, { projetoId: projeto.id, pessoaId: caio.id, porId: gestor.id })).toBeNull();
  });
});
