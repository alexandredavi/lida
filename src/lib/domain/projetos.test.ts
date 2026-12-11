import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { arquivarCliente, arquivarProjeto } from "./arquivo";
import { cadastrarCliente } from "./clientes";
import {
  cadastrarProjeto,
  chaveNomeProjeto,
  listarClientesComProjetos,
  normalizarNomeProjeto,
  obterClienteComProjetos,
} from "./projetos";

const AGORA = new Date("2026-12-02T15:00:00.000Z");

async function comGestor() {
  const db = await criarDbDeTeste();
  const gestor = await criarGestorInicial(db, {
    nome: "Bruno Carvalho",
    email: "bruno.carvalho@estudiopaineira.com.br",
    senhaHash: "h",
  });
  if (!gestor.ok) throw new Error("gestor não criado");
  return { db, gestor: gestor.pessoa };
}

async function comCliente(nome = "Acme") {
  const base = await comGestor();
  const c = await cadastrarCliente(base.db, { nome, porId: base.gestor.id, agora: AGORA });
  if (!c.ok) throw new Error("cliente não criado");
  return { ...base, cliente: c.cliente };
}

describe("normalizarNomeProjeto", () => {
  it("tira as pontas e colapsa os espaços internos, mantendo caixa e acento", () => {
    expect(normalizarNomeProjeto("  Loja   Virtual ")).toBe("Loja Virtual");
  });
});

describe("chaveNomeProjeto", () => {
  it("ignora caixa, acento e espaços a mais", () => {
    expect(chaveNomeProjeto("Cardápio  Digital")).toBe("cardapio digital");
    expect(chaveNomeProjeto("cardapio digital")).toBe("cardapio digital");
  });
});

describe("cadastrarProjeto", () => {
  it("grava o projeto no cliente com o nome normalizado", async () => {
    const { db, gestor, cliente } = await comCliente();

    const r = await cadastrarProjeto(db, { clienteId: cliente.id, nome: "  Portal ", porId: gestor.id, agora: AGORA });

    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.projeto.nome).toBe("Portal");
      expect(r.projeto.clienteNome).toBe("Acme");
    }
    const lido = await obterClienteComProjetos(db, cliente.id);
    expect(lido?.projetos.map((p) => p.nome)).toEqual(["Portal"]);
  });

  it("sem cliente (null) cria um projeto interno", async () => {
    const { db, gestor } = await comGestor();

    const r = await cadastrarProjeto(db, { clienteId: null, nome: "Treinamento", porId: gestor.id, agora: AGORA });

    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.projeto.clienteId).toBeNull();
      expect(r.projeto.clienteNome).toBeNull();
    }
    expect((await listarClientesComProjetos(db)).internos.map((p) => p.nome)).toEqual(["Treinamento"]);
  });

  it("recusa cliente que não existe", async () => {
    const { db, gestor } = await comGestor();

    const r = await cadastrarProjeto(db, { clienteId: "nao-existe", nome: "Portal", porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "cliente-inexistente" });
    expect((await listarClientesComProjetos(db)).internos).toEqual([]);
  });

  it("recusa cliente arquivado (#17) e não grava", async () => {
    const { db, gestor, cliente } = await comCliente();
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: AGORA });

    const r = await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Portal", porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "cliente-arquivado" });
    expect((await obterClienteComProjetos(db, cliente.id))?.projetos).toEqual([]);
  });

  it("recusa nome repetido no mesmo cliente (caixa, acento, espaços) e devolve o nome existente", async () => {
    const { db, gestor, cliente } = await comCliente();
    await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Cardápio Digital", porId: gestor.id, agora: AGORA });

    const r = await cadastrarProjeto(db, {
      clienteId: cliente.id,
      nome: "  cardapio   digital ",
      porId: gestor.id,
      agora: AGORA,
    });

    expect(r).toEqual({ ok: false, erro: "nome-repetido", nome: "Cardápio Digital", clienteNome: "Acme" });
    expect((await obterClienteComProjetos(db, cliente.id))?.projetos).toHaveLength(1);
  });

  it("aceita o mesmo nome em clientes diferentes", async () => {
    const { db, gestor, cliente } = await comCliente();
    const outro = await cadastrarCliente(db, { nome: "Beta", porId: gestor.id, agora: AGORA });
    if (!outro.ok) throw new Error("cliente não criado");

    const a = await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Portal", porId: gestor.id, agora: AGORA });
    const b = await cadastrarProjeto(db, { clienteId: outro.cliente.id, nome: "Portal", porId: gestor.id, agora: AGORA });

    expect(a.ok && b.ok).toBe(true);
  });

  it("recusa nome repetido entre projetos internos", async () => {
    const { db, gestor } = await comGestor();
    await cadastrarProjeto(db, { clienteId: null, nome: "Treinamento", porId: gestor.id, agora: AGORA });

    const r = await cadastrarProjeto(db, { clienteId: null, nome: "TREINAMENTO", porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "nome-repetido", nome: "Treinamento", clienteNome: null });
    expect((await listarClientesComProjetos(db)).internos).toHaveLength(1);
  });

  it("cria um só quando dois cadastros do mesmo nome chegam juntos", async () => {
    const { db, gestor, cliente } = await comCliente();

    const rs = await Promise.all([
      cadastrarProjeto(db, { clienteId: cliente.id, nome: "Portal", porId: gestor.id, agora: AGORA }),
      cadastrarProjeto(db, { clienteId: cliente.id, nome: "PORTAL", porId: gestor.id, agora: AGORA }),
    ]);

    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect((await obterClienteComProjetos(db, cliente.id))?.projetos).toHaveLength(1);
  });

  it("recusa quem não é gestor", async () => {
    const { db, cliente } = await comCliente();
    const pessoa = await criarPessoaComSenha(db, {
      nome: "Ana",
      email: "ana@empresa.com",
      papel: "profissional",
      senhaHash: "h",
    });
    if (!pessoa.ok) throw new Error("pessoa não criada");

    const r = await cadastrarProjeto(db, {
      clienteId: cliente.id,
      nome: "Portal",
      porId: pessoa.pessoa.id,
      agora: AGORA,
    });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await obterClienteComProjetos(db, cliente.id))?.projetos).toEqual([]);
  });
});

describe("listarClientesComProjetos", () => {
  it("devolve listas vazias quando não há cliente nem projeto", async () => {
    const { db } = await comGestor();
    expect(await listarClientesComProjetos(db)).toEqual({ clientes: [], internos: [] });
  });

  it("agrupa por cliente em ordem alfabética, com cliente sem projeto e os internos à parte", async () => {
    const { db, gestor, cliente } = await comCliente("Transportadora Rota Sul");
    const outro = await cadastrarCliente(db, { nome: "Ótica Visão Clara", porId: gestor.id, agora: AGORA });
    if (!outro.ok) throw new Error("cliente não criado");
    for (const nome of ["Provador virtual", "Ácido rótulos"]) {
      await cadastrarProjeto(db, { clienteId: outro.cliente.id, nome, porId: gestor.id, agora: AGORA });
    }
    await cadastrarProjeto(db, { clienteId: null, nome: "Treinamento", porId: gestor.id, agora: AGORA });

    const { clientes, internos } = await listarClientesComProjetos(db);

    expect(clientes.map((c) => c.nome)).toEqual(["Ótica Visão Clara", "Transportadora Rota Sul"]);
    expect(clientes[0].projetos.map((p) => p.nome)).toEqual(["Ácido rótulos", "Provador virtual"]);
    expect(clientes[1].id).toBe(cliente.id);
    expect(clientes[1].projetos).toEqual([]);
    expect(internos.map((p) => p.nome)).toEqual(["Treinamento"]);
  });

  it("devolve ativos e arquivados, com a data e a marca de arquivado com o cliente (#17)", async () => {
    const { db, gestor, cliente } = await comCliente();
    const a = await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Alfa", porId: gestor.id, agora: AGORA });
    await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Beta", porId: gestor.id, agora: AGORA });
    if (!a.ok) throw new Error("projeto não criado");
    await arquivarProjeto(db, { projetoId: a.projeto.id, porId: gestor.id, agora: AGORA });

    const { clientes } = await listarClientesComProjetos(db);

    expect(clientes[0].arquivadoEm).toBeNull();
    expect(clientes[0].projetos.map((p) => [p.nome, p.arquivadoEm, p.arquivadoComCliente])).toEqual([
      ["Alfa", AGORA, false],
      ["Beta", null, false],
    ]);
  });
});

describe("obterClienteComProjetos", () => {
  it("devolve o cliente com projetos vazios quando não há nenhum", async () => {
    const { db, cliente } = await comCliente();

    const lido = await obterClienteComProjetos(db, cliente.id);

    expect(lido?.nome).toBe("Acme");
    expect(lido?.projetos).toEqual([]);
  });

  it("devolve os projetos em ordem alfabética e não mistura os de outro cliente", async () => {
    const { db, gestor, cliente } = await comCliente();
    const outro = await cadastrarCliente(db, { nome: "Beta", porId: gestor.id, agora: AGORA });
    if (!outro.ok) throw new Error("cliente não criado");
    await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Zeta", porId: gestor.id, agora: AGORA });
    await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Alfa", porId: gestor.id, agora: AGORA });
    await cadastrarProjeto(db, { clienteId: outro.cliente.id, nome: "Beta app", porId: gestor.id, agora: AGORA });

    const lido = await obterClienteComProjetos(db, cliente.id);

    expect(lido?.projetos.map((p) => p.nome)).toEqual(["Alfa", "Zeta"]);
  });

  it("devolve o cliente arquivado e os projetos que foram junto (#17)", async () => {
    const { db, gestor, cliente } = await comCliente();
    await cadastrarProjeto(db, { clienteId: cliente.id, nome: "Portal", porId: gestor.id, agora: AGORA });
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: AGORA });

    const lido = await obterClienteComProjetos(db, cliente.id);

    expect(lido?.arquivadoEm).toEqual(AGORA);
    expect(lido?.projetos[0]).toMatchObject({ nome: "Portal", arquivadoEm: AGORA, arquivadoComCliente: true });
  });

  it("devolve null para id que não existe", async () => {
    const { db } = await comGestor();
    expect(await obterClienteComProjetos(db, "nao-existe")).toBeNull();
  });
});
