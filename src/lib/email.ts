// Todo e-mail do Lida sai por aqui (docs/arquitetura.md). Não é domínio e não consulta o banco.
// Resend por HTTP em preview e produção; em dev e teste só registra no log do servidor.
import type { Papel } from "@/lib/types/acesso";

export type Mensagem = { para: string; assunto: string; texto: string };

export type ConviteEmail = {
  para: string;
  nome: string;
  convidadoPor: string;
  papel: Papel;
  link: string;
};

type Ambiente = Record<string, string | undefined>;
type Opcoes = { env?: Ambiente; fetch?: typeof fetch };

const PAPEL: Record<Papel, string> = { gestor: "gestor", profissional: "profissional" };

export function montarConviteEmail(dados: ConviteEmail): Mensagem {
  return {
    para: dados.para,
    assunto: `${dados.convidadoPor} convidou você para o Lida`,
    texto: [
      `Olá, ${dados.nome}!`,
      "",
      `${dados.convidadoPor} convidou você para o Lida como ${PAPEL[dados.papel]}.`,
      "Use o link abaixo para criar a sua senha. Ele vale 7 dias.",
      "",
      dados.link,
      "",
      "Se você não esperava este convite, pode ignorar este e-mail.",
    ].join("\n"),
  };
}

function transporte(env: Ambiente): "resend" | "log" {
  const escolhido = env.EMAIL_TRANSPORTE;
  if (escolhido === "resend" || escolhido === "log") return escolhido;
  return env.NODE_ENV === "production" ? "resend" : "log";
}

// Falha de envio lança erro: quem chama decide o que fazer (a action desfaz o convite).
export async function enviarConviteEmail(dados: ConviteEmail, opcoes: Opcoes = {}): Promise<void> {
  const env = opcoes.env ?? process.env;
  const mensagem = montarConviteEmail(dados);

  if (transporte(env) === "log") {
    console.info(`[e-mail simulado] para ${mensagem.para}: ${mensagem.assunto}\n${mensagem.texto}`);
    return;
  }

  const chave = env.RESEND_API_KEY;
  const remetente = env.EMAIL_REMETENTE;
  if (!chave || !remetente) throw new Error("RESEND_API_KEY e EMAIL_REMETENTE precisam estar definidos para enviar e-mail.");

  const resposta = await (opcoes.fetch ?? fetch)("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: remetente, to: [mensagem.para], subject: mensagem.assunto, text: mensagem.texto }),
  });
  if (!resposta.ok) throw new Error(`O envio do e-mail falhou (${resposta.status}).`);
}
