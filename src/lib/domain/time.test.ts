import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { convite, user } from "@/db/schema";
import { criarDbDeTeste } from "@/db/testing";
import { criarGestorInicial, criarPessoaComSenha } from "./acesso";
import { criarConvite, gerarTokenConvite, listarTime, removerConvite } from "./time";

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

  it("não lista pessoa inativa", async () => {
    const { db, gestor } = await comGestor();
    const outra = await criarPessoaComSenha(db, { nome: "Caio", email: "caio@x.com", papel: "profissional", senhaHash: "h" });
    if (!outra.ok) throw new Error("pessoa não criada");
    await db.update(user).set({ ativo: false }).where(eq(user.id, outra.pessoa.id));

    const time = await listarTime(db, AGORA);

    expect(time.map((m) => m.id)).toEqual([gestor.id]);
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
