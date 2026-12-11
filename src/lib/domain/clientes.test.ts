import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { arquivarCliente } from "./arquivo";
import { cadastrarCliente, chaveNomeCliente, listarClientes, normalizarNomeCliente } from "./clientes";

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

describe("normalizarNomeCliente", () => {
  it("tira as pontas e colapsa os espaços internos, mantendo caixa e acento", () => {
    expect(normalizarNomeCliente("  Ótica   Visão  Clara ")).toBe("Ótica Visão Clara");
  });
});

describe("chaveNomeCliente", () => {
  it("ignora caixa, acento e espaços a mais", () => {
    expect(chaveNomeCliente("Ótica  Visão Clara")).toBe("otica visao clara");
    expect(chaveNomeCliente("otica visao clara")).toBe("otica visao clara");
  });
});

describe("cadastrarCliente", () => {
  it("grava o cliente com o nome normalizado", async () => {
    const { db, gestor } = await comGestor();

    const r = await cadastrarCliente(db, { nome: "  Acme  ", porId: gestor.id, agora: AGORA });

    expect(r.ok).toBe(true);
    if (r.ok) expect(r.cliente.nome).toBe("Acme");
    expect((await listarClientes(db)).map((c) => c.nome)).toEqual(["Acme"]);
  });

  it("recusa nome repetido com outra caixa, acento e espaços, e devolve o nome existente", async () => {
    const { db, gestor } = await comGestor();
    await cadastrarCliente(db, { nome: "Ótica Visão Clara", porId: gestor.id, agora: AGORA });

    const r = await cadastrarCliente(db, { nome: "  otica   visao clara ", porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "nome-repetido", nome: "Ótica Visão Clara" });
    expect(await listarClientes(db)).toHaveLength(1);
  });

  it("cria um só quando dois cadastros do mesmo nome chegam juntos", async () => {
    const { db, gestor } = await comGestor();

    const rs = await Promise.all([
      cadastrarCliente(db, { nome: "Acme", porId: gestor.id, agora: AGORA }),
      cadastrarCliente(db, { nome: "ACME", porId: gestor.id, agora: AGORA }),
    ]);

    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(await listarClientes(db)).toHaveLength(1);
  });

  it("recusa quem não é gestor", async () => {
    const { db } = await comGestor();
    const pessoa = await criarPessoaComSenha(db, {
      nome: "Ana",
      email: "ana@empresa.com",
      papel: "profissional",
      senhaHash: "h",
    });
    if (!pessoa.ok) throw new Error("pessoa não criada");

    const r = await cadastrarCliente(db, { nome: "Acme", porId: pessoa.pessoa.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect(await listarClientes(db)).toEqual([]);
  });
});

describe("listarClientes", () => {
  it("devolve lista vazia quando não há clientes", async () => {
    const { db } = await comGestor();
    expect(await listarClientes(db)).toEqual([]);
  });

  it("devolve também os arquivados, com a data (#17)", async () => {
    const { db, gestor } = await comGestor();
    const a = await cadastrarCliente(db, { nome: "Acme", porId: gestor.id, agora: AGORA });
    await cadastrarCliente(db, { nome: "Beta", porId: gestor.id, agora: AGORA });
    if (!a.ok) throw new Error("cliente não criado");
    await arquivarCliente(db, { clienteId: a.cliente.id, porId: gestor.id, agora: AGORA });

    expect((await listarClientes(db)).map((c) => [c.nome, c.arquivadoEm])).toEqual([
      ["Acme", AGORA],
      ["Beta", null],
    ]);
  });

  it("ordena alfabeticamente sem depender de acento ou caixa", async () => {
    const { db, gestor } = await comGestor();
    for (const nome of ["Transportadora Rota Sul", "ótica Visão Clara", "Acme", "Clínica Amaral"]) {
      await cadastrarCliente(db, { nome, porId: gestor.id, agora: AGORA });
    }

    expect((await listarClientes(db)).map((c) => c.nome)).toEqual([
      "Acme",
      "Clínica Amaral",
      "ótica Visão Clara",
      "Transportadora Rota Sul",
    ]);
  });
});
