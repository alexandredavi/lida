import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { account, convite, session, user } from "@/db/schema";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import {
  aceitarConvite,
  buscarConvitePorToken,
  criarConvite,
  desativarPessoa,
  gerarTokenConvite,
  hashTokenConvite,
  listarTime,
  reativarPessoa,
  removerConvite,
} from "./time";

const AGORA = new Date("2026-12-02T15:00:00.000Z");
const DIA = 24 * 60 * 60 * 1000;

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

function dadosConvite(convidadoPorId: string, extra: Partial<Parameters<typeof criarConvite>[1]> = {}) {
  return {
    nome: "Ana Beatriz Lopes",
    email: "ana@empresa.com",
    papel: "profissional" as const,
    convidadoPorId,
    tokenHash: gerarTokenConvite().tokenHash,
    agora: AGORA,
    ...extra,
  };
}

describe("criarConvite", () => {
  it("grava o convite com e-mail normalizado e validade de 7 dias", async () => {
    const { db, gestor } = await comGestor();

    const r = await criarConvite(db, dadosConvite(gestor.id, { email: "  Ana@Empresa.com " }));

    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.convite.email).toBe("ana@empresa.com");
    const [linha] = await db.select().from(convite).where(eq(convite.id, r.convite.id));
    expect(linha).toMatchObject({ nome: "Ana Beatriz Lopes", papel: "profissional", convidadoPorId: gestor.id });
    expect(linha.expiraEm.getTime()).toBe(AGORA.getTime() + 7 * DIA);
  });

  it("recusa e-mail de quem já está no time, mesmo em maiúsculas", async () => {
    const { db, gestor } = await comGestor();

    const r = await criarConvite(db, dadosConvite(gestor.id, { email: "BRUNO.carvalho@estudiopaineira.com.br" }));

    expect(r).toEqual({ ok: false, erro: "ja-no-time" });
    expect(await db.select().from(convite)).toHaveLength(0);
  });

  it("recusa e-mail com convite vigente e não mexe nele", async () => {
    const { db, gestor } = await comGestor();
    const primeiro = dadosConvite(gestor.id);
    await criarConvite(db, primeiro);

    const r = await criarConvite(db, dadosConvite(gestor.id, { agora: new Date(AGORA.getTime() + DIA) }));

    expect(r).toEqual({ ok: false, erro: "convite-pendente" });
    const linhas = await db.select().from(convite);
    expect(linhas).toHaveLength(1);
    expect(linhas[0].tokenHash).toBe(primeiro.tokenHash);
  });

  it("substitui convite vencido por um novo, com novo token e nova data", async () => {
    const { db, gestor } = await comGestor();
    const primeiro = dadosConvite(gestor.id);
    await criarConvite(db, primeiro);
    const depois = new Date(AGORA.getTime() + 8 * DIA);
    const segundo = dadosConvite(gestor.id, { agora: depois, papel: "gestor" });

    const r = await criarConvite(db, segundo);

    expect(r.ok).toBe(true);
    const linhas = await db.select().from(convite);
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({ tokenHash: segundo.tokenHash, papel: "gestor" });
    expect(linhas[0].expiraEm.getTime()).toBe(depois.getTime() + 7 * DIA);
  });

  it("recusa quem convida sendo profissional e não grava nada", async () => {
    const { db } = await comGestor();
    const prof = await criarPessoaComSenha(db, {
      nome: "Larissa Nogueira",
      email: "larissa@estudiopaineira.com.br",
      papel: "profissional",
      senhaHash: "h",
    });
    if (!prof.ok) throw new Error("profissional não criada");

    const r = await criarConvite(db, dadosConvite(prof.pessoa.id));

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect(await db.select().from(convite)).toHaveLength(0);
  });

  it("recusa gestor inativo", async () => {
    const { db, gestor } = await comGestor();
    await db.update(user).set({ ativo: false }).where(eq(user.id, gestor.id));

    const r = await criarConvite(db, dadosConvite(gestor.id));

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect(await db.select().from(convite)).toHaveLength(0);
  });
});

describe("listarTime", () => {
  it("devolve só o gestor quando não há mais ninguém", async () => {
    const { db, gestor } = await comGestor();

    const time = await listarTime(db, AGORA);

    expect(time).toHaveLength(1);
    expect(time[0]).toMatchObject({ id: gestor.id, situacao: "ativo", papel: "gestor" });
  });

  it("lista as pessoas ativas e depois os convites vigentes, com a data do envio", async () => {
    const { db, gestor } = await comGestor();
    await criarConvite(db, dadosConvite(gestor.id));
    await criarConvite(db, dadosConvite(gestor.id, { email: "velho@empresa.com", agora: new Date(AGORA.getTime() - 10 * DIA) }));

    const time = await listarTime(db, AGORA);

    expect(time.map((m) => [m.email, m.situacao])).toEqual([
      ["bruno.carvalho@estudiopaineira.com.br", "ativo"],
      ["ana@empresa.com", "convite-pendente"],
    ]);
    expect(time[1].convidadoEm?.getTime()).toBe(AGORA.getTime());
  });

  it("inclui a pessoa inativa, com a data, na mesma ordem das ativas e antes dos convites", async () => {
    const { db, gestor } = await comGestor();
    const caio = await novaPessoa(db, "caio@x.com");
    const dana = await novaPessoa(db, "dana@x.com");
    await db.update(user).set({ createdAt: new Date(AGORA.getTime() - 3 * DIA) }).where(eq(user.id, gestor.id));
    await db.update(user).set({ createdAt: new Date(AGORA.getTime() - 2 * DIA) }).where(eq(user.id, caio));
    await db.update(user).set({ createdAt: new Date(AGORA.getTime() - 1 * DIA) }).where(eq(user.id, dana));
    await desativarPessoa(db, { id: caio, porId: gestor.id, agora: AGORA });
    await criarConvite(db, dadosConvite(gestor.id));

    const time = await listarTime(db, AGORA);

    expect(time.map((m) => [m.email, m.situacao])).toEqual([
      ["bruno.carvalho@estudiopaineira.com.br", "ativo"],
      ["caio@x.com", "inativo"],
      ["dana@x.com", "ativo"],
      ["ana@empresa.com", "convite-pendente"],
    ]);
    expect(time[1].desativadoEm?.getTime()).toBe(AGORA.getTime());
    expect(time[0].desativadoEm).toBeUndefined();
  });
});

async function novaPessoa(db: Awaited<ReturnType<typeof criarDbDeTeste>>, email: string, papel: "gestor" | "profissional" = "profissional") {
  const r = await criarPessoaComSenha(db, { nome: email, email, papel, senhaHash: "h" });
  if (!r.ok) throw new Error("pessoa não criada");
  return r.pessoa.id;
}

async function statusDe(db: Awaited<ReturnType<typeof criarDbDeTeste>>, id: string) {
  const [linha] = await db.select({ ativo: user.ativo, desativadoEm: user.desativadoEm }).from(user).where(eq(user.id, id));
  return linha;
}

describe("desativarPessoa", () => {
  it("marca ativo=false com a data e apaga as sessões da pessoa", async () => {
    const { db, gestor } = await comGestor();
    const ana = await novaPessoa(db, "ana@x.com");
    await db.insert(session).values({ id: "s1", token: "t1", userId: ana, expiresAt: new Date(AGORA.getTime() + DIA) });
    await db.insert(session).values({ id: "s2", token: "t2", userId: gestor.id, expiresAt: new Date(AGORA.getTime() + DIA) });

    const r = await desativarPessoa(db, { id: ana, porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: true });
    const linha = await statusDe(db, ana);
    expect(linha.ativo).toBe(false);
    expect(linha.desativadoEm?.getTime()).toBe(AGORA.getTime());
    const sessoes = await db.select({ id: session.id }).from(session);
    expect(sessoes.map((s) => s.id)).toEqual(["s2"]);
  });

  it("recusa quem não é gestor ativo", async () => {
    const { db } = await comGestor();
    const ana = await novaPessoa(db, "ana@x.com");
    const caio = await novaPessoa(db, "caio@x.com");

    const r = await desativarPessoa(db, { id: caio, porId: ana, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await statusDe(db, caio)).ativo).toBe(true);
  });

  it("recusa gestor que já foi desativado", async () => {
    const { db, gestor } = await comGestor();
    const outro = await novaPessoa(db, "outro@x.com", "gestor");
    const ana = await novaPessoa(db, "ana@x.com");
    await desativarPessoa(db, { id: outro, porId: gestor.id, agora: AGORA });

    const r = await desativarPessoa(db, { id: ana, porId: outro, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
  });

  it("recusa o próprio id e nada muda: sobra sempre um gestor ativo", async () => {
    const { db, gestor } = await comGestor();

    const r = await desativarPessoa(db, { id: gestor.id, porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "proprio" });
    const linha = await statusDe(db, gestor.id);
    expect(linha).toEqual({ ativo: true, desativadoEm: null });
  });

  it("recusa id inexistente", async () => {
    const { db, gestor } = await comGestor();

    const r = await desativarPessoa(db, { id: "nao-existe", porId: gestor.id, agora: AGORA });

    expect(r).toEqual({ ok: false, erro: "nao-encontrada" });
  });

  it("recusa pessoa que já está inativa e não muda a data", async () => {
    const { db, gestor } = await comGestor();
    const ana = await novaPessoa(db, "ana@x.com");
    await desativarPessoa(db, { id: ana, porId: gestor.id, agora: AGORA });

    const r = await desativarPessoa(db, { id: ana, porId: gestor.id, agora: new Date(AGORA.getTime() + DIA) });

    expect(r).toEqual({ ok: false, erro: "ja-inativa" });
    expect((await statusDe(db, ana)).desativadoEm?.getTime()).toBe(AGORA.getTime());
  });
});

describe("reativarPessoa", () => {
  it("volta ativo=true, zera a data e mantém a senha", async () => {
    const { db, gestor } = await comGestor();
    const ana = await novaPessoa(db, "ana@x.com");
    await desativarPessoa(db, { id: ana, porId: gestor.id, agora: AGORA });

    const r = await reativarPessoa(db, { id: ana, porId: gestor.id });

    expect(r).toEqual({ ok: true });
    expect(await statusDe(db, ana)).toEqual({ ativo: true, desativadoEm: null });
    const [conta] = await db.select({ senha: account.password }).from(account).where(eq(account.userId, ana));
    expect(conta.senha).toBe("h");
  });

  it("recusa quem não é gestor ativo", async () => {
    const { db, gestor } = await comGestor();
    const ana = await novaPessoa(db, "ana@x.com");
    const caio = await novaPessoa(db, "caio@x.com");
    await desativarPessoa(db, { id: caio, porId: gestor.id, agora: AGORA });

    const r = await reativarPessoa(db, { id: caio, porId: ana });

    expect(r).toEqual({ ok: false, erro: "sem-permissao" });
    expect((await statusDe(db, caio)).ativo).toBe(false);
  });

  it("recusa id inexistente", async () => {
    const { db, gestor } = await comGestor();

    const r = await reativarPessoa(db, { id: "nao-existe", porId: gestor.id });

    expect(r).toEqual({ ok: false, erro: "nao-encontrada" });
  });

  it("recusa pessoa que já está ativa", async () => {
    const { db, gestor } = await comGestor();
    const ana = await novaPessoa(db, "ana@x.com");

    const r = await reativarPessoa(db, { id: ana, porId: gestor.id });

    expect(r).toEqual({ ok: false, erro: "ja-ativa" });
  });
});

describe("gerarTokenConvite", () => {
  it("devolve token em base64url e o SHA-256 dele em hexadecimal", () => {
    const { token, tokenHash } = gerarTokenConvite();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(tokenHash).not.toContain(token);
  });

  it("gera um token diferente a cada chamada", () => {
    expect(gerarTokenConvite().token).not.toBe(gerarTokenConvite().token);
  });
});

describe("removerConvite", () => {
  it("apaga o convite e libera o e-mail para um novo", async () => {
    const { db, gestor } = await comGestor();
    const r = await criarConvite(db, dadosConvite(gestor.id));
    if (!r.ok) throw new Error("convite não criado");

    await removerConvite(db, r.convite.id);

    expect(await db.select().from(convite)).toHaveLength(0);
    expect((await criarConvite(db, dadosConvite(gestor.id))).ok).toBe(true);
  });
});

async function comConvite(extra: Partial<Parameters<typeof criarConvite>[1]> = {}) {
  const { db, gestor } = await comGestor();
  const { token, tokenHash } = gerarTokenConvite();
  const r = await criarConvite(db, dadosConvite(gestor.id, { tokenHash, ...extra }));
  if (!r.ok) throw new Error("convite não criado");
  return { db, gestor, token };
}

describe("hashTokenConvite", () => {
  it("é o SHA-256 em hexadecimal do token, sempre o mesmo para o mesmo token", () => {
    expect(hashTokenConvite("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hashTokenConvite("abc")).toBe(hashTokenConvite("abc"));
    expect(hashTokenConvite("abd")).not.toBe(hashTokenConvite("abc"));
  });

  it("é o que gerarTokenConvite grava", () => {
    const { token, tokenHash } = gerarTokenConvite();
    expect(hashTokenConvite(token)).toBe(tokenHash);
  });
});

describe("buscarConvitePorToken", () => {
  it("devolve o convite com o nome de quem convidou e a validade", async () => {
    const { db, token } = await comConvite();

    const r = await buscarConvitePorToken(db, token, AGORA);

    expect(r).toEqual({
      ok: true,
      convite: {
        nome: "Ana Beatriz Lopes",
        email: "ana@empresa.com",
        papel: "profissional",
        convidadoPor: "Bruno Carvalho",
        expiraEm: new Date(AGORA.getTime() + 7 * DIA),
      },
    });
  });

  it("token que não existe dá invalido", async () => {
    const { db } = await comConvite();

    expect(await buscarConvitePorToken(db, "nao-existe", AGORA)).toEqual({ ok: false, erro: "invalido" });
  });

  it("convite vencido dá expirado, inclusive no instante exato do vencimento", async () => {
    const { db, token } = await comConvite();

    const depois = new Date(AGORA.getTime() + 8 * DIA);
    const limite = new Date(AGORA.getTime() + 7 * DIA);
    expect(await buscarConvitePorToken(db, token, depois)).toEqual({ ok: false, erro: "expirado" });
    expect(await buscarConvitePorToken(db, token, limite)).toEqual({ ok: false, erro: "expirado" });
  });
});

describe("aceitarConvite", () => {
  it("cria a pessoa ativa e a conta de senha, apaga o convite e a pessoa aparece no time", async () => {
    const { db, token } = await comConvite({ papel: "gestor" });

    const r = await aceitarConvite(db, { token, senhaHash: "hash-da-senha", agora: AGORA });

    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pessoa).toMatchObject({ nome: "Ana Beatriz Lopes", email: "ana@empresa.com", papel: "gestor" });
    const [pessoa] = await db.select().from(user).where(eq(user.id, r.pessoa.id));
    expect(pessoa.ativo).toBe(true);
    const [conta] = await db.select().from(account).where(eq(account.userId, r.pessoa.id));
    expect(conta).toMatchObject({ providerId: "credential", password: "hash-da-senha" });
    expect(await db.select().from(convite)).toHaveLength(0);
    const time = await listarTime(db, AGORA);
    expect(time.find((m) => m.email === "ana@empresa.com")).toMatchObject({ situacao: "ativo" });
    expect(time.filter((m) => m.situacao === "convite-pendente")).toHaveLength(0);
  });

  it("convite vencido dá expirado e nada é criado nem apagado", async () => {
    const { db, token } = await comConvite();

    const r = await aceitarConvite(db, { token, senhaHash: "h", agora: new Date(AGORA.getTime() + 8 * DIA) });

    expect(r).toEqual({ ok: false, erro: "expirado" });
    expect(await db.select().from(user)).toHaveLength(1);
    expect(await db.select().from(convite)).toHaveLength(1);
  });

  it("no instante exato do vencimento dá expirado", async () => {
    const { db, token } = await comConvite();

    const r = await aceitarConvite(db, { token, senhaHash: "h", agora: new Date(AGORA.getTime() + 7 * DIA) });

    expect(r).toEqual({ ok: false, erro: "expirado" });
    expect(await db.select().from(user)).toHaveLength(1);
  });

  it("o segundo aceite do mesmo token dá invalido e cria uma conta só", async () => {
    const { db, token } = await comConvite();

    const primeiro = await aceitarConvite(db, { token, senhaHash: "h1", agora: AGORA });
    const segundo = await aceitarConvite(db, { token, senhaHash: "h2", agora: AGORA });

    expect(primeiro.ok).toBe(true);
    expect(segundo).toEqual({ ok: false, erro: "invalido" });
    expect(await db.select().from(user)).toHaveLength(2);
    expect(await db.select().from(account)).toHaveLength(2);
  });

  it("token que não existe dá invalido", async () => {
    const { db } = await comConvite();

    expect(await aceitarConvite(db, { token: "nao-existe", senhaHash: "h", agora: AGORA })).toEqual({
      ok: false,
      erro: "invalido",
    });
    expect(await db.select().from(user)).toHaveLength(1);
  });
});
