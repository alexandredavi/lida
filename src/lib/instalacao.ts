// Criação do primeiro gestor: usada pelo script de instalação (npm run gestor:criar) e pelo reset do E2E.
import { getDb } from "@/db";
import { gerarHashDeSenha } from "@/lib/auth";
import { criarGestorInicial, type ResultadoGestorInicial } from "@/lib/domain/acesso";

export type DadosGestor = { nome: string; email: string; senha: string };

export const SENHA_MINIMA = 8;

// Lê LIDA_GESTOR_NOME, LIDA_GESTOR_EMAIL e LIDA_GESTOR_SENHA. Devolve null se faltar algum.
export function dadosGestorDoAmbiente(env: NodeJS.ProcessEnv = process.env): DadosGestor | null {
  const nome = env.LIDA_GESTOR_NOME?.trim();
  const email = env.LIDA_GESTOR_EMAIL?.trim();
  const senha = env.LIDA_GESTOR_SENHA;
  if (!nome || !email || !senha) return null;
  return { nome, email, senha };
}

export async function instalarGestorInicial(dados: DadosGestor): Promise<ResultadoGestorInicial> {
  if (dados.senha.length < SENHA_MINIMA) {
    throw new Error(`A senha do gestor precisa ter pelo menos ${SENHA_MINIMA} caracteres.`);
  }
  const senhaHash = await gerarHashDeSenha(dados.senha);
  return criarGestorInicial(await getDb(), { nome: dados.nome, email: dados.email, senhaHash });
}
