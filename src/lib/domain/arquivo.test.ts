import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { alocarPessoa, obterProjetoComPessoas } from "./alocacoes";
import { arquivarCliente, arquivarProjeto, desarquivarCliente, desarquivarProjeto } from "./arquivo";
import { cadastrarCliente, listarClientes } from "./clientes";
import { cadastrarProjeto, listarClientesComProjetos, obterClienteComProjetos } from "./projetos";

const AGORA = new Date("2026-12-02T15:00:00.000Z");
const DEPOIS = new Date("2026-12-10T12:00:00.000Z");

async function cenario() {
  const db = await criarDbDeTeste();
  const g = await criarGestorInicial(db, {
    nome: "Bruno Carvalho",
    email: "bruno.carvalho@estudiopaineira.com.br",
    senhaHash: "h",
  });
  if (!g.ok) throw new Error("gestor não criado");
  const gestor = g.pessoa;
  const c = await cadastrarCliente(db, { nome: "Acme", porId: gestor.id, agora: AGORA });
  if (!c.ok) throw new Error("cliente não criado");
  const projetos: Record<string, string> = {};
  for (const nome of ["Portal", "Loja"]) {
    const p = await cadastrarProjeto(db, { clienteId: c.cliente.id, nome, porId: gestor.id, agora: AGORA });
    if (!p.ok) throw new Error("projeto não criado");
    projetos[nome] = p.projeto.id;
  }
  const interno = await cadastrarProjeto(db, { clienteId: null, nome: "Treinamento", porId: gestor.id, agora: AGORA });
  if (!interno.ok) throw new Error("projeto interno não criado");
  const pro = await criarPessoaComSenha(db, { nome: "Ana", email: "ana@empresa.com", papel: "profissional", senhaHash: "h" });
  if (!pro.ok) throw new Error("pessoa não criada");
  return { db, gestor, profissional: pro.pessoa, cliente: c.cliente, projetos, internoId: interno.projeto.id };
}

async function projetoDoBanco(db: Awaited<ReturnType<typeof cenario>>["db"], clienteId: string, nome: string) {
  const lido = await obterClienteComProjetos(db, clienteId);
  const p = lido?.projetos.find((x) => x.nome === nome);
  if (!p) throw new Error("projeto não encontrado");
  return p;
}

describe("arquivarProjeto", () => {
  it("arquiva o projeto com a data e deixa os outros ativos", async () => {
    const { db, gestor, cliente, projetos } = await cenario();

    const r = await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: true, nome: "Portal", clienteId: cliente.id });
    const portal = await projetoDoBanco(db, cliente.id, "Portal");
    expect(portal.arquivadoEm).toEqual(AGORA);
    expect(portal.arquivadoComCliente).toBe(false);
    expect((await projetoDoBanco(db, cliente.id, "Loja")).arquivadoEm).toBeNull();
  });

  it("repetir é ok e não muda a data", async () => {
    const { db, gestor, cliente, projetos } = await cenario();
    await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: AGORA });

    const r = await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: DEPOIS });

    expect(r.ok).toBe(true);
    expect((await projetoDoBanco(db, cliente.id, "Portal")).arquivadoEm).toEqual(AGORA);
  });

  it("arquiva o projeto interno", async () => {
    const { db, gestor, internoId } = await cenario();

    const r = await arquivarProjeto(db, { projetoId: internoId, porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: true, nome: "Treinamento", clienteId: null });
    expect((await listarClientesComProjetos(db)).internos[0].arquivadoEm).toEqual(AGORA);
  });

  it("não mexe nas alocações", async () => {
    const { db, gestor, profissional, projetos } = await cenario();
    await alocarPessoa(db, { projetoId: projetos.Portal, pessoaId: profissional.id, porId: gestor.id, agora: AGORA });

    await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: AGORA });

    const lido = await obterProjetoComPessoas(db, projetos.Portal);
    expect(lido?.pessoas.map((p) => p.nome)).toEqual(["Ana"]);
    expect(lido?.projeto.arquivadoEm).toEqual(AGORA);
  });

  it("recusa quem não é gestor e não arquiva", async () => {
    const { db, profissional, cliente, projetos } = await cenario();

    const r = await arquivarProjeto(db, { projetoId: projetos.Portal, porId: profissional.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await projetoDoBanco(db, cliente.id, "Portal")).arquivadoEm).toBeNull();
  });

  it("recusa projeto que não existe", async () => {
    const { db, gestor } = await cenario();
    expect(await arquivarProjeto(db, { projetoId: "nao-existe", porId: gestor.id, agora: AGORA })).toEqual({
      ok: false,
      erro: "projeto-inexistente",
    });
  });
});

describe("desarquivarProjeto", () => {
  it("volta o projeto para os ativos", async () => {
    const { db, gestor, cliente, projetos } = await cenario();
    await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: AGORA });

    const r = await desarquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id });

    expect(r).toEqual({ ok: true, nome: "Portal", clienteId: cliente.id });
    expect((await projetoDoBanco(db, cliente.id, "Portal")).arquivadoEm).toBeNull();
  });

  it("já ativo é ok e não muda nada", async () => {
    const { db, gestor, projetos } = await cenario();
    expect((await desarquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id })).ok).toBe(true);
  });

  it("projeto interno, sem cliente, volta", async () => {
    const { db, gestor, internoId } = await cenario();
    await arquivarProjeto(db, { projetoId: internoId, porId: gestor.id, agora: AGORA });

    const r = await desarquivarProjeto(db, { projetoId: internoId, porId: gestor.id });

    expect(r.ok).toBe(true);
    expect((await listarClientesComProjetos(db)).internos[0].arquivadoEm).toBeNull();
  });

  it("projeto de cliente arquivado só volta com o cliente (arquivado junto ou sozinho)", async () => {
    const { db, gestor, cliente, projetos } = await cenario();
    await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: AGORA });
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: DEPOIS });

    const junto = await desarquivarProjeto(db, { projetoId: projetos.Loja, porId: gestor.id });
    const sozinho = await desarquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id });

    expect(junto).toEqual({ ok: false, erro: "cliente-arquivado" });
    expect(sozinho).toEqual({ ok: false, erro: "cliente-arquivado" });
    expect((await projetoDoBanco(db, cliente.id, "Loja")).arquivadoEm).toEqual(DEPOIS);
  });

  it("recusa quem não é gestor", async () => {
    const { db, gestor, profissional, cliente, projetos } = await cenario();
    await arquivarProjeto(db, { projetoId: projetos.Portal, porId: gestor.id, agora: AGORA });

    const r = await desarquivarProjeto(db, { projetoId: projetos.Portal, porId: profissional.id });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await projetoDoBanco(db, cliente.id, "Portal")).arquivadoEm).toEqual(AGORA);
  });

  it("recusa projeto que não existe", async () => {
    const { db, gestor } = await cenario();
    expect(await desarquivarProjeto(db, { projetoId: "nao-existe", porId: gestor.id })).toEqual({
      ok: false,
      erro: "projeto-inexistente",
    });
  });
});

describe("arquivarCliente", () => {
  it("arquiva o cliente e leva só os projetos ativos, marcando que foram junto", async () => {
    const { db, gestor, cliente, projetos } = await cenario();
    await arquivarProjeto(db, { projetoId: projetos.Loja, porId: gestor.id, agora: AGORA });

    const r = await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: DEPOIS });

    expect(r).toEqual({ ok: true, nome: "Acme", projetosArquivados: 1 });
    const lido = await obterClienteComProjetos(db, cliente.id);
    expect(lido?.arquivadoEm).toEqual(DEPOIS);
    const portal = lido?.projetos.find((p) => p.nome === "Portal");
    expect(portal?.arquivadoEm).toEqual(DEPOIS);
    expect(portal?.arquivadoComCliente).toBe(true);
    // Arquivado antes e sozinho: mantém a data e não ganha a marca.
    const loja = lido?.projetos.find((p) => p.nome === "Loja");
    expect(loja?.arquivadoEm).toEqual(AGORA);
    expect(loja?.arquivadoComCliente).toBe(false);
  });

  it("não mexe nos projetos de outro cliente nem nos internos", async () => {
    const { db, gestor, cliente } = await cenario();
    const outro = await cadastrarCliente(db, { nome: "Beta", porId: gestor.id, agora: AGORA });
    if (!outro.ok) throw new Error("cliente não criado");
    await cadastrarProjeto(db, { clienteId: outro.cliente.id, nome: "App", porId: gestor.id, agora: AGORA });

    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: DEPOIS });

    expect((await obterClienteComProjetos(db, outro.cliente.id))?.projetos[0].arquivadoEm).toBeNull();
    expect((await listarClientesComProjetos(db)).internos[0].arquivadoEm).toBeNull();
  });

  it("repetir é ok, devolve 0 projetos e não muda a data", async () => {
    const { db, gestor, cliente } = await cenario();
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: AGORA });

    const r = await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: DEPOIS });

    expect(r).toEqual({ ok: true, nome: "Acme", projetosArquivados: 0 });
    expect((await obterClienteComProjetos(db, cliente.id))?.arquivadoEm).toEqual(AGORA);
  });

  it("recusa quem não é gestor e não arquiva nada", async () => {
    const { db, profissional, cliente } = await cenario();

    const r = await arquivarCliente(db, { clienteId: cliente.id, porId: profissional.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    const lido = await obterClienteComProjetos(db, cliente.id);
    expect(lido?.arquivadoEm).toBeNull();
    expect(lido?.projetos.every((p) => p.arquivadoEm === null)).toBe(true);
  });

  it("recusa cliente que não existe", async () => {
    const { db, gestor } = await cenario();
    expect(await arquivarCliente(db, { clienteId: "nao-existe", porId: gestor.id, agora: AGORA })).toEqual({
      ok: false,
      erro: "cliente-inexistente",
    });
  });
});

describe("desarquivarCliente", () => {
  it("traz de volta o cliente e só os projetos arquivados com ele", async () => {
    const { db, gestor, cliente, projetos } = await cenario();
    await arquivarProjeto(db, { projetoId: projetos.Loja, porId: gestor.id, agora: AGORA });
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: DEPOIS });

    const r = await desarquivarCliente(db, { clienteId: cliente.id, porId: gestor.id });

    expect(r).toEqual({ ok: true, nome: "Acme", projetosDesarquivados: 1 });
    const lido = await obterClienteComProjetos(db, cliente.id);
    expect(lido?.arquivadoEm).toBeNull();
    const portal = lido?.projetos.find((p) => p.nome === "Portal");
    expect(portal?.arquivadoEm).toBeNull();
    expect(portal?.arquivadoComCliente).toBe(false);
    // Arquivado antes e sozinho: continua arquivado.
    expect(lido?.projetos.find((p) => p.nome === "Loja")?.arquivadoEm).toEqual(AGORA);
  });

  it("cliente ativo é ok e não muda nada", async () => {
    const { db, gestor, cliente } = await cenario();
    expect(await desarquivarCliente(db, { clienteId: cliente.id, porId: gestor.id })).toEqual({
      ok: true,
      nome: "Acme",
      projetosDesarquivados: 0,
    });
  });

  it("recusa quem não é gestor", async () => {
    const { db, gestor, profissional, cliente } = await cenario();
    await arquivarCliente(db, { clienteId: cliente.id, porId: gestor.id, agora: AGORA });

    const r = await desarquivarCliente(db, { clienteId: cliente.id, porId: profissional.id });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await listarClientes(db))[0].arquivadoEm).toEqual(AGORA);
  });

  it("recusa cliente que não existe", async () => {
    const { db, gestor } = await cenario();
    expect(await desarquivarCliente(db, { clienteId: "nao-existe", porId: gestor.id })).toEqual({
      ok: false,
      erro: "cliente-inexistente",
    });
  });
});
