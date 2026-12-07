import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { account, user } from "@/db/schema";
import { criarDbDeTeste } from "@/db/testing";
import {
  buscarContaParaEntrar,
  buscarPessoaAtiva,
  buscarPessoaAtivaPorEmail,
  criarGestorInicial,
  criarPessoaComSenha,
  normalizarEmail,
  validarNovaSenha,
} from "./acesso";

const GESTOR = { nome: "Helena Duarte Moraes", email: "helena.moraes@estudiopaineira.com.br", senhaHash: "hash-de-teste" };

describe("validarNovaSenha", () => {
  it("recusa senha com 7 caracteres", () => {
    expect(validarNovaSenha("1234567", "1234567")).toEqual({
      ok: false,
      campo: "senha",
      erro: "A senha precisa ter pelo menos 8 caracteres.",
    });
  });

  it("aceita senha com 8 caracteres e confirmação igual", () => {
    expect(validarNovaSenha("12345678", "12345678")).toEqual({ ok: true });
  });

  it("recusa senhas diferentes", () => {
    expect(validarNovaSenha("12345678", "12345679")).toEqual({
      ok: false,
      campo: "confirmacao",
      erro: "As duas senhas não são iguais. Digite de novo.",
    });
  });

  it("a senha curta vence a diferença", () => {
    expect(validarNovaSenha("123", "456")).toMatchObject({ ok: false, campo: "senha" });
  });
});

describe("normalizarEmail", () => {
  it("tira espaços das pontas e põe em minúsculas", () => {
    expect(normalizarEmail("  Helena.Moraes@EstudioPaineira.com.br ")).toBe("helena.moraes@estudiopaineira.com.br");
  });

  it("não mexe no meio do e-mail", () => {
    expect(normalizarEmail("caio.mendes+lida@gmail.com")).toBe("caio.mendes+lida@gmail.com");
  });
});

describe("criarGestorInicial", () => {
  it("cria a pessoa como gestor ativo e a conta de senha", async () => {
    const db = await criarDbDeTeste();
    const resultado = await criarGestorInicial(db, { ...GESTOR, email: " Helena.Moraes@estudiopaineira.com.br" });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.pessoa).toMatchObject({ nome: "Helena Duarte Moraes", email: GESTOR.email, papel: "gestor" });

    const [pessoa] = await db.select().from(user).where(eq(user.id, resultado.pessoa.id));
    expect(pessoa.ativo).toBe(true);
    const contas = await db.select().from(account).where(eq(account.userId, resultado.pessoa.id));
    expect(contas).toHaveLength(1);
    expect(contas[0]).toMatchObject({ providerId: "credential", accountId: resultado.pessoa.id, password: "hash-de-teste" });
  });

  it("não cria nada quando o e-mail já existe", async () => {
    const db = await criarDbDeTeste();
    await criarGestorInicial(db, GESTOR);

    const repetido = await criarGestorInicial(db, { ...GESTOR, nome: "Outra pessoa", senhaHash: "outro-hash" });

    expect(repetido).toEqual({ ok: false, erro: "ja-existe" });
    expect(await db.select().from(user)).toHaveLength(1);
    expect(await db.select().from(account)).toHaveLength(1);
  });
});

describe("criarPessoaComSenha", () => {
  it("cria a pessoa com o papel pedido e a conta de senha", async () => {
    const db = await criarDbDeTeste();
    const resultado = await criarPessoaComSenha(db, {
      nome: "Larissa Nogueira",
      email: " Larissa.Nogueira@estudiopaineira.com.br",
      papel: "profissional",
      senhaHash: "hash-lari",
    });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.pessoa).toMatchObject({
      nome: "Larissa Nogueira",
      email: "larissa.nogueira@estudiopaineira.com.br",
      papel: "profissional",
    });
    const contas = await db.select().from(account).where(eq(account.userId, resultado.pessoa.id));
    expect(contas).toHaveLength(1);
    expect(contas[0]).toMatchObject({ providerId: "credential", password: "hash-lari" });
  });

  it("não cria nada quando o e-mail já existe", async () => {
    const db = await criarDbDeTeste();
    await criarGestorInicial(db, GESTOR);

    const repetido = await criarPessoaComSenha(db, {
      nome: "Outra pessoa",
      email: GESTOR.email,
      papel: "profissional",
      senhaHash: "x",
    });

    expect(repetido).toEqual({ ok: false, erro: "ja-existe" });
    expect(await db.select().from(user)).toHaveLength(1);
    expect(await db.select().from(account)).toHaveLength(1);
  });
});

describe("buscarPessoaAtivaPorEmail", () => {
  it("acha a pessoa ativa pelo e-mail, sem diferença de maiúsculas", async () => {
    const db = await criarDbDeTeste();
    await criarGestorInicial(db, GESTOR);

    const pessoa = await buscarPessoaAtivaPorEmail(db, "HELENA.MORAES@estudiopaineira.com.br ");

    expect(pessoa).toMatchObject({ nome: "Helena Duarte Moraes", papel: "gestor" });
  });

  it("devolve null para e-mail que não existe", async () => {
    const db = await criarDbDeTeste();
    await criarGestorInicial(db, GESTOR);

    expect(await buscarPessoaAtivaPorEmail(db, "rafael.tavares.sa@gmail.com")).toBeNull();
  });

  it("devolve null para pessoa inativa", async () => {
    const db = await criarDbDeTeste();
    const criado = await criarGestorInicial(db, GESTOR);
    if (!criado.ok) throw new Error("gestor não criado");
    await db.update(user).set({ ativo: false }).where(eq(user.id, criado.pessoa.id));

    expect(await buscarPessoaAtivaPorEmail(db, GESTOR.email)).toBeNull();
  });
});

describe("buscarPessoaAtiva", () => {
  it("devolve id, nome, e-mail e papel da pessoa ativa", async () => {
    const db = await criarDbDeTeste();
    const criado = await criarGestorInicial(db, GESTOR);
    if (!criado.ok) throw new Error("gestor não criado");

    expect(await buscarPessoaAtiva(db, criado.pessoa.id)).toEqual(criado.pessoa);
  });

  it("devolve null para id inexistente", async () => {
    const db = await criarDbDeTeste();

    expect(await buscarPessoaAtiva(db, "id-que-nao-existe")).toBeNull();
  });

  it("deixa de devolver a pessoa depois de inativada", async () => {
    const db = await criarDbDeTeste();
    const criado = await criarGestorInicial(db, GESTOR);
    if (!criado.ok) throw new Error("gestor não criado");

    await db.update(user).set({ ativo: false }).where(eq(user.id, criado.pessoa.id));

    expect(await buscarPessoaAtiva(db, criado.pessoa.id)).toBeNull();
  });
});

describe("buscarContaParaEntrar", () => {
  it("devolve ativo e o hash da senha da conta ativa, com o e-mail normalizado", async () => {
    const db = await criarDbDeTeste();
    await criarGestorInicial(db, GESTOR);

    expect(await buscarContaParaEntrar(db, `  ${GESTOR.email.toUpperCase()} `)).toEqual({
      ativo: true,
      senhaHash: GESTOR.senhaHash,
    });
  });

  it("devolve a conta inativa, com ativo=false", async () => {
    const db = await criarDbDeTeste();
    const criado = await criarGestorInicial(db, GESTOR);
    if (!criado.ok) throw new Error("gestor não criado");
    await db.update(user).set({ ativo: false }).where(eq(user.id, criado.pessoa.id));

    expect(await buscarContaParaEntrar(db, GESTOR.email)).toEqual({ ativo: false, senhaHash: GESTOR.senhaHash });
  });

  it("devolve null para e-mail inexistente", async () => {
    const db = await criarDbDeTeste();

    expect(await buscarContaParaEntrar(db, "ninguem@x.com")).toBeNull();
  });
});
