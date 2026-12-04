import { afterEach, describe, expect, it, vi } from "vitest";
import { enviarConviteEmail, type ConviteEmail } from "./email";

const CONVITE: ConviteEmail = {
  para: "ana@empresa.com",
  nome: "Ana Beatriz Lopes",
  convidadoPor: "Bruno Carvalho",
  papel: "profissional",
  link: "https://lida.example/convite/abc123",
};

afterEach(() => vi.restoreAllMocks());

describe("enviarConviteEmail", () => {
  it("no transporte de log registra o e-mail e não chama a rede", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const rede = vi.fn();

    await enviarConviteEmail(CONVITE, { env: { EMAIL_TRANSPORTE: "log" }, fetch: rede });

    expect(rede).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledOnce();
    expect(String(info.mock.calls[0][0])).toContain(CONVITE.link);
  });

  it("no Resend envia por HTTP com o link, quem convidou, o papel e a validade", async () => {
    const rede = vi.fn(async () => new Response("{}", { status: 200 }));

    await enviarConviteEmail(CONVITE, {
      env: { EMAIL_TRANSPORTE: "resend", RESEND_API_KEY: "chave-de-teste", EMAIL_REMETENTE: "Lida <oi@lida.example>" },
      fetch: rede as unknown as typeof fetch,
    });

    expect(rede).toHaveBeenCalledOnce();
    const [url, init] = rede.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer chave-de-teste");
    const corpo = JSON.parse(String(init.body));
    expect(corpo).toMatchObject({ from: "Lida <oi@lida.example>", to: ["ana@empresa.com"] });
    expect(corpo.text).toContain(CONVITE.link);
    expect(corpo.text).toContain("Bruno Carvalho");
    expect(corpo.text).toContain("profissional");
    expect(corpo.text).toContain("7 dias");
  });

  it("lança erro quando o provedor recusa", async () => {
    const rede = vi.fn(async () => new Response("{}", { status: 422 }));

    await expect(
      enviarConviteEmail(CONVITE, {
        env: { EMAIL_TRANSPORTE: "resend", RESEND_API_KEY: "k", EMAIL_REMETENTE: "oi@lida.example" },
        fetch: rede as unknown as typeof fetch,
      }),
    ).rejects.toThrow("422");
  });

  it("lança erro quando faltam a chave ou o remetente", async () => {
    await expect(enviarConviteEmail(CONVITE, { env: { EMAIL_TRANSPORTE: "resend" } })).rejects.toThrow("RESEND_API_KEY");
  });
});
