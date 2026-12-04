// Quem está usando o Lida nesta requisição. Única porta para ler a pessoa logada (docs/arquitetura.md).
import { headers } from "next/headers";
import { getDb } from "@/db";
import { obterAuth } from "@/lib/auth";
import { buscarPessoaAtiva } from "@/lib/domain/acesso";
import type { Pessoa } from "@/lib/types/acesso";

export async function obterPessoaAtual(): Promise<Pessoa | null> {
  // headers() primeiro: no build (prerender) ele suspende antes de qualquer conexão com o banco.
  const cabecalhos = await headers();
  const auth = await obterAuth();
  const sessao = await auth.api.getSession({ headers: cabecalhos });
  if (!sessao) return null;
  // A sessão pode existir para alguém desativado (#13): vale o que está no banco agora.
  return buscarPessoaAtiva(await getDb(), sessao.user.id);
}
