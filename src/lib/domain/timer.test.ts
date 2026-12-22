import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { alocarPessoa, removerAlocacao } from "./alocacoes";
import { listarApontamentos } from "./apontamentos";
import { arquivarProjeto } from "./arquivo";
import { cadastrarCliente } from "./clientes";
import { cadastrarProjeto } from "./projetos";
import { desativarPessoa } from "./time";
import {
  abrirTimer,
  desfechoPelaDuracao,
  fecharTimer,
  minutosDoTimer,
  obterTimerRodando,
  recuarTimer,
  relogio,
  segundosDesde,
  validarDescricaoDoTimer,
  valorAteAgora,
} from "./timer";

const INICIO = new Date("2026-12-02T15:00:00.000Z");
const depois = (segundos: number, de: Date = INICIO) => new Date(de.getTime() + segundos * 1000);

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
  const c = await cadastrarCliente(db, { nome: "Acme", porId: gestor.id, agora: INICIO });
  if (!c.ok) throw new Error("cliente não criado");
  const p = await cadastrarProjeto(db, { clienteId: c.cliente.id, nome: "Portal", porId: gestor.id, agora: INICIO });
  if (!p.ok) throw new Error("projeto não criado");
  const l = await cadastrarProjeto(db, { clienteId: c.cliente.id, nome: "Loja", porId: gestor.id, agora: INICIO });
  if (!l.ok) throw new Error("projeto não criado");
  const interno = await cadastrarProjeto(db, { clienteId: null, nome: "Treinamento", porId: gestor.id, agora: INICIO });
  if (!interno.ok) throw new Error("projeto interno não criado");
  for (const projetoId of [p.projeto.id, l.projeto.id, interno.projeto.id]) {
    await alocarPessoa(db, { projetoId, pessoaId: ana.id, porId: gestor.id, agora: INICIO });
    await alocarPessoa(db, { projetoId, pessoaId: caio.id, porId: gestor.id, agora: INICIO });
  }
  return { db, gestor, ana, caio, portal: p.projeto, loja: l.projeto, interno: interno.projeto };
}

describe("relogio", () => {
  it("escreve horas, minutos e segundos com dois dígitos", () => {
    expect(relogio(0)).toBe("00:00:00");
    expect(relogio(2712)).toBe("00:45:12");
    expect(relogio(3600 + 61)).toBe("01:01:01");
  });

  it("negativo vira zero e passa de 99h sem cortar", () => {
    expect(relogio(-5)).toBe("00:00:00");
    expect(relogio(100 * 3600)).toBe("100:00:00");
  });
});

describe("minutosDoTimer", () => {
  it("arredonda ao minuto mais próximo", () => {
    expect(minutosDoTimer(2712)).toBe(45);
    expect(minutosDoTimer(2731)).toBe(46);
    expect(minutosDoTimer(29)).toBe(0);
    expect(minutosDoTimer(30)).toBe(1);
    expect(minutosDoTimer(-10)).toBe(0);
  });
});

describe("validarDescricaoDoTimer", () => {
  it("aceita a descrição sem os espaços das pontas", () => {
    expect(validarDescricaoDoTimer("  Ajuste no layout  ")).toEqual({ ok: true, descricao: "Ajuste no layout" });
    expect(validarDescricaoDoTimer("a".repeat(500))).toEqual({ ok: true, descricao: "a".repeat(500) });
  });

  it("recusa a vazia e a acima do limite", () => {
    expect(validarDescricaoDoTimer("   ")).toEqual({ ok: false, campo: "vazio" });
    expect(validarDescricaoDoTimer("a".repeat(501))).toEqual({ ok: false, campo: "limite" });
  });
});

describe("desfechoPelaDuracao", () => {
  it("diz curto abaixo de 1 minuto, longo acima de 24h e null no meio", () => {
    expect(desfechoPelaDuracao(0)).toBe("curto");
    expect(desfechoPelaDuracao(1)).toBeNull();
    expect(desfechoPelaDuracao(24 * 60)).toBeNull();
    expect(desfechoPelaDuracao(24 * 60 + 1)).toBe("longo");
  });
});

describe("segundosDesde", () => {
  it("conta os segundos desde o início e nunca é negativo", () => {
    const inicio = "2026-12-02T15:00:00.000Z";
    const emSegundos = Date.parse(inicio) / 1000;
    expect(segundosDesde(inicio, emSegundos + 600)).toBe(600);
    expect(segundosDesde(inicio, emSegundos - 10)).toBe(0);
  });
});

describe("valorAteAgora", () => {
  it("calcula o valor do tempo pelo valor por hora, em centavos", () => {
    expect(valorAteAgora(2712, 8450)).toBe(6366);
    expect(valorAteAgora(-1, 8450)).toBe(0);
  });
});

describe("abrirTimer", () => {
  it("grava o timer com projeto, cliente e segundos 0", async () => {
    const { db, ana, portal } = await cenario();
    const r = await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    expect(r).toEqual({
      ok: true,
      timer: {
        projetoId: portal.id,
        projetoNome: "Portal",
        clienteNome: "Acme",
        iniciadoEm: INICIO.toISOString(),
        segundos: 0,
      },
    });
  });

  it("projeto vazio dá validacao", async () => {
    const { db, ana } = await cenario();
    expect(await abrirTimer(db, { pessoaId: ana.id, projetoId: "  ", agora: INICIO })).toEqual({
      ok: false,
      erro: "validacao",
      campos: { projeto: "vazio" },
    });
  });

  it("segunda chamada da mesma pessoa dá ja-rodando e não troca o timer; outra pessoa inicia o dela", async () => {
    const { db, ana, caio, portal, loja } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    const segunda = await abrirTimer(db, { pessoaId: ana.id, projetoId: loja.id, agora: depois(60) });
    expect(segunda).toEqual({ ok: false, erro: "ja-rodando", projetoNome: "Portal" });
    const timerDela = await obterTimerRodando(db, ana.id, depois(120));
    expect(timerDela?.projetoNome).toBe("Portal");
    expect(timerDela?.segundos).toBe(120);

    const dele = await abrirTimer(db, { pessoaId: caio.id, projetoId: loja.id, agora: depois(60) });
    expect(dele.ok).toBe(true);
  });

  it("recusa pessoa não alocada, projeto arquivado e pessoa inativa", async () => {
    const { db, gestor, ana, caio, portal, interno } = await cenario();
    await removerAlocacao(db, { projetoId: portal.id, pessoaId: ana.id, porId: gestor.id });
    expect(await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO })).toEqual({
      ok: false,
      erro: "nao-alocada",
    });
    await arquivarProjeto(db, { projetoId: interno.id, porId: gestor.id, agora: INICIO });
    expect(await abrirTimer(db, { pessoaId: ana.id, projetoId: interno.id, agora: INICIO })).toEqual({
      ok: false,
      erro: "projeto-arquivado",
    });
    await desativarPessoa(db, { id: caio.id, porId: gestor.id, agora: INICIO });
    expect(await abrirTimer(db, { pessoaId: caio.id, projetoId: portal.id, agora: INICIO })).toEqual({
      ok: false,
      erro: "pessoa-inativa",
    });
    expect(await obterTimerRodando(db, ana.id, INICIO)).toBeNull();
  });
});

describe("obterTimerRodando", () => {
  it("devolve null sem timer e segundos 0 logo no início", async () => {
    const { db, ana, portal } = await cenario();
    expect(await obterTimerRodando(db, ana.id, INICIO)).toBeNull();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    expect(await obterTimerRodando(db, ana.id, INICIO)).toEqual({
      projetoId: portal.id,
      projetoNome: "Portal",
      clienteNome: "Acme",
      iniciadoEm: INICIO.toISOString(),
      segundos: 0,
    });
  });

  it("segundos = agora − início, só o da pessoa", async () => {
    const { db, ana, caio, interno } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: interno.id, agora: INICIO });
    const dela = await obterTimerRodando(db, ana.id, depois(2712));
    expect(dela?.segundos).toBe(2712);
    expect(dela?.clienteNome).toBeNull();
    expect(await obterTimerRodando(db, caio.id, depois(2712))).toBeNull();
  });

  it("devolve o timer de projeto arquivado depois de iniciar", async () => {
    const { db, gestor, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    await arquivarProjeto(db, { projetoId: portal.id, porId: gestor.id, agora: depois(10) });
    expect((await obterTimerRodando(db, ana.id, depois(60)))?.projetoNome).toBe("Portal");
  });
});

describe("fecharTimer", () => {
  it("45:12 lança 45 minutos, faturável, no dia de hoje, e apaga o timer", async () => {
    const { db, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    const r = await fecharTimer(db, { pessoaId: ana.id, descricao: "  Ajuste no layout ", agora: depois(2712) });
    expect(r).toMatchObject({
      ok: true,
      desfecho: "lancado",
      segundos: 2712,
      projetoNome: "Portal",
      apontamento: { projetoId: portal.id, data: "2026-12-02", minutos: 45, descricao: "Ajuste no layout", faturavel: true },
    });
    expect(await obterTimerRodando(db, ana.id, depois(2800))).toBeNull();
    const lista = await listarApontamentos(db, ana.id);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ minutos: 45, descricao: "Ajuste no layout", data: "2026-12-02" });
  });

  it("45:31 arredonda para 46, como minutosDoTimer", async () => {
    const { db, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    const r = await fecharTimer(db, { pessoaId: ana.id, descricao: "Revisão", agora: depois(2731) });
    expect(r.ok && r.desfecho === "lancado" ? r.apontamento.minutos : null).toBe(minutosDoTimer(2731));
  });

  it("29 segundos dá curto, apaga o timer e não lança nada", async () => {
    const { db, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    expect(await fecharTimer(db, { pessoaId: ana.id, descricao: "Rápido", agora: depois(29) })).toEqual({
      ok: true,
      desfecho: "curto",
      segundos: 29,
      projetoNome: "Portal",
    });
    expect(await obterTimerRodando(db, ana.id, depois(30))).toBeNull();
    expect(await listarApontamentos(db, ana.id)).toHaveLength(0);
  });

  it("mais de 24h dá longo e não lança nada", async () => {
    const { db, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    const r = await fecharTimer(db, { pessoaId: ana.id, descricao: "Esquecido", agora: depois(26 * 3600 + 600) });
    expect(r).toMatchObject({ ok: true, desfecho: "longo", segundos: 26 * 3600 + 600 });
    expect(await listarApontamentos(db, ana.id)).toHaveLength(0);
    expect(await obterTimerRodando(db, ana.id, depois(27 * 3600))).toBeNull();
  });

  it("descrição vazia ou longa dá validacao e o timer continua", async () => {
    const { db, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    expect(await fecharTimer(db, { pessoaId: ana.id, descricao: "   ", agora: depois(600) })).toEqual({
      ok: false,
      erro: "validacao",
      campos: { descricao: "vazio" },
    });
    expect(await fecharTimer(db, { pessoaId: ana.id, descricao: "x".repeat(501), agora: depois(600) })).toEqual({
      ok: false,
      erro: "validacao",
      campos: { descricao: "limite" },
    });
    expect((await obterTimerRodando(db, ana.id, depois(700)))?.segundos).toBe(700);
  });

  it("sem timer dá sem-timer", async () => {
    const { db, ana } = await cenario();
    expect(await fecharTimer(db, { pessoaId: ana.id, descricao: "Nada", agora: INICIO })).toEqual({
      ok: false,
      erro: "sem-timer",
    });
  });

  it("pessoa removida do projeto dá nao-alocada, apaga o timer e não lança", async () => {
    const { db, gestor, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    await removerAlocacao(db, { projetoId: portal.id, pessoaId: ana.id, porId: gestor.id });
    expect(await fecharTimer(db, { pessoaId: ana.id, descricao: "Ajuste", agora: depois(4200) })).toEqual({
      ok: true,
      desfecho: "nao-alocada",
      segundos: 4200,
      projetoNome: "Portal",
    });
    expect(await obterTimerRodando(db, ana.id, depois(4300))).toBeNull();
    expect(await listarApontamentos(db, ana.id)).toHaveLength(0);
  });

  it("projeto arquivado durante o timer dá projeto-arquivado e apaga o timer", async () => {
    const { db, gestor, ana, portal } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    await arquivarProjeto(db, { projetoId: portal.id, porId: gestor.id, agora: depois(60) });
    expect(await fecharTimer(db, { pessoaId: ana.id, descricao: "Ajuste", agora: depois(4200) })).toMatchObject({
      ok: true,
      desfecho: "projeto-arquivado",
    });
    expect(await obterTimerRodando(db, ana.id, depois(4300))).toBeNull();
    expect(await listarApontamentos(db, ana.id)).toHaveLength(0);
  });

  it("grava o dia em São Paulo e não faturável no projeto interno", async () => {
    const { db, ana, interno } = await cenario();
    const inicio = new Date("2026-12-03T01:30:00.000Z");
    await abrirTimer(db, { pessoaId: ana.id, projetoId: interno.id, agora: inicio });
    const r = await fecharTimer(db, {
      pessoaId: ana.id,
      descricao: "Estudo",
      agora: new Date("2026-12-03T02:30:00.000Z"),
    });
    expect(r).toMatchObject({ ok: true, desfecho: "lancado", apontamento: { data: "2026-12-02", minutos: 60, faturavel: false } });
  });

  it("parar o timer de uma pessoa não mexe no de outra", async () => {
    const { db, ana, caio, portal, loja } = await cenario();
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    await abrirTimer(db, { pessoaId: caio.id, projetoId: loja.id, agora: INICIO });
    await fecharTimer(db, { pessoaId: ana.id, descricao: "Ajuste", agora: depois(600) });
    expect((await obterTimerRodando(db, caio.id, depois(600)))?.projetoNome).toBe("Loja");
    expect(await listarApontamentos(db, caio.id)).toHaveLength(0);
  });
});

describe("recuarTimer", () => {
  it("recua o início do timer da pessoa e diz se havia timer", async () => {
    const { db, ana, caio, portal } = await cenario();
    expect(await recuarTimer(db, ana.id, 45)).toBe(false);
    await abrirTimer(db, { pessoaId: ana.id, projetoId: portal.id, agora: INICIO });
    expect(await recuarTimer(db, ana.id, 45)).toBe(true);
    expect((await obterTimerRodando(db, ana.id, INICIO))?.segundos).toBe(45 * 60);
    expect(await recuarTimer(db, caio.id, 45)).toBe(false);
  });
});
