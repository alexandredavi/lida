import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import {
  alocarPessoa,
  listarPessoasParaAlocar,
  obterProjetoComPessoas,
  removerAlocacao,
} from "./alocacoes";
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
  return { db, gestor, ana, caio, projeto: p.projeto };
}

describe("alocarPessoa", () => {
  it("aloca a pessoa e devolve os nomes", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await alocarPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    expect(r).toEqual({ ok: true, pessoaNome: "Ana Paula Ferreira", projetoNome: "Portal" });
  });

  it("o gestor também pode ser alocado", async () => {
    const { db, gestor, projeto } = await cenario();
    const r = await alocarPessoa(db, { projetoId: projeto.id, pessoaId: gestor.id, porId: gestor.id, agora: AGORA });
    expect(r.ok).toBe(true);
  });

  it("recusa quem não é gestor", async () => {
    const { db, ana, caio, projeto } = await cenario();
    const r = await alocarPessoa(db, { projetoId: projeto.id, pessoaId: caio.id, porId: ana.id, agora: AGORA });
    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await obterProjetoComPessoas(db, projeto.id))?.pessoas).toEqual([]);
  });

  it("recusa projeto que não existe", async () => {
    const { db, gestor, ana } = await cenario();
    const r = await alocarPessoa(db, { projetoId: "nao-existe", pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    expect(r).toEqual({ ok: false, erro: "projeto-inexistente" });
  });

  it("recusa pessoa inativa ou inexistente", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const inativa = await alocarPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    expect(inativa).toEqual({ ok: false, erro: "pessoa-inativa" });
    const sumida = await alocarPessoa(db, { projetoId: projeto.id, pessoaId: "x", porId: gestor.id, agora: AGORA });
    expect(sumida).toEqual({ ok: false, erro: "pessoa-inativa" });
  });

  it("recusa a pessoa que já está no projeto", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const dados = { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA };
    await alocarPessoa(db, dados);
    expect(await alocarPessoa(db, dados)).toEqual({ ok: false, erro: "ja-alocada" });
    expect((await obterProjetoComPessoas(db, projeto.id))?.pessoas).toHaveLength(1);
  });
});

describe("removerAlocacao", () => {
  it("remove a alocação", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    const r = await removerAlocacao(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(r).toEqual({ ok: true, pessoaNome: "Ana Paula Ferreira", projetoNome: "Portal" });
    expect((await obterProjetoComPessoas(db, projeto.id))?.pessoas).toEqual([]);
  });

  it("remove também quem já foi desativado", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const r = await removerAlocacao(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(r.ok).toBe(true);
  });

  it("recusa quem não é gestor e mantém a alocação", async () => {
    const { db, gestor, ana, caio, projeto } = await cenario();
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: caio.id, porId: gestor.id, agora: AGORA });
    const r = await removerAlocacao(db, { projetoId: projeto.id, pessoaId: caio.id, porId: ana.id });
    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await obterProjetoComPessoas(db, projeto.id))?.pessoas).toHaveLength(1);
  });

  it("avisa quando a pessoa não está no projeto", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    const r = await removerAlocacao(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id });
    expect(r).toEqual({ ok: false, erro: "nao-alocada" });
  });
});

describe("obterProjetoComPessoas", () => {
  it("devolve o projeto com o cliente e as pessoas em ordem alfabética", async () => {
    const { db, gestor, ana, caio, projeto } = await cenario();
    for (const pessoaId of [caio.id, gestor.id, ana.id]) {
      await alocarPessoa(db, { projetoId: projeto.id, pessoaId, porId: gestor.id, agora: AGORA });
    }
    const r = await obterProjetoComPessoas(db, projeto.id);
    expect(r?.projeto).toMatchObject({ id: projeto.id, nome: "Portal", clienteNome: "Acme" });
    expect(r?.pessoas.map((p) => p.nome)).toEqual(["Ana Paula Ferreira", "Bruno Carvalho", "Caio Mendes"]);
    expect(r?.pessoas.find((p) => p.nome === "Bruno Carvalho")?.papel).toBe("gestor");
  });

  it("mantém quem foi desativado depois, com ativo falso", async () => {
    const { db, gestor, ana, projeto } = await cenario();
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    await desativarPessoa(db, { id: ana.id, porId: gestor.id, agora: AGORA });
    const r = await obterProjetoComPessoas(db, projeto.id);
    expect(r?.pessoas).toEqual([expect.objectContaining({ id: ana.id, ativo: false })]);
  });

  it("devolve null para um id que não existe", async () => {
    const { db } = await cenario();
    expect(await obterProjetoComPessoas(db, "nao-existe")).toBeNull();
  });

  it("projeto interno vem sem cliente", async () => {
    const { db, gestor } = await cenario();
    const p = await cadastrarProjeto(db, { clienteId: null, nome: "Interno", porId: gestor.id, agora: AGORA });
    if (!p.ok) throw new Error("projeto não criado");
    const r = await obterProjetoComPessoas(db, p.projeto.id);
    expect(r?.projeto).toMatchObject({ clienteId: null, clienteNome: null });
  });
});

describe("listarPessoasParaAlocar", () => {
  it("lista só pessoas ativas fora do projeto, em ordem alfabética", async () => {
    const { db, gestor, ana, caio, projeto } = await cenario();
    expect((await listarPessoasParaAlocar(db, projeto.id)).map((p) => p.nome)).toEqual([
      "Ana Paula Ferreira",
      "Bruno Carvalho",
      "Caio Mendes",
    ]);
    await alocarPessoa(db, { projetoId: projeto.id, pessoaId: ana.id, porId: gestor.id, agora: AGORA });
    await desativarPessoa(db, { id: caio.id, porId: gestor.id, agora: AGORA });
    expect((await listarPessoasParaAlocar(db, projeto.id)).map((p) => p.nome)).toEqual(["Bruno Carvalho"]);
  });
});
