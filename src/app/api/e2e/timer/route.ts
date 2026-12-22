// Só existe em modo E2E (E2E=1, ligado pelo playwright.config.ts), com a mesma guarda do reset: recua o início do
// timer da pessoa da sessão em `?recuarMinutos=<n>` (#21, AC-21.2 e AC-21.4). O início fica no servidor e o
// page.clock do Playwright não o alcança. Nunca roda contra um banco remoto.
import { getDb } from "@/db";
import { recuarTimer } from "@/lib/domain/timer";
import { obterPessoaAtual } from "@/lib/sessao";

export async function POST(request: Request) {
  if (process.env.E2E !== "1") return new Response("Só existe com E2E=1.", { status: 403 });
  if (process.env.DATABASE_URL || process.env.VERCEL_ENV) {
    return new Response("Recusado: DATABASE_URL/VERCEL_ENV definidos. O E2E roda só com o banco local em memória.", {
      status: 403,
    });
  }
  const minutos = Number(new URL(request.url).searchParams.get("recuarMinutos"));
  if (!Number.isInteger(minutos) || minutos < 0) {
    return new Response("Informe ?recuarMinutos=<inteiro>.", { status: 400 });
  }
  const pessoa = await obterPessoaAtual();
  if (!pessoa) return new Response("Sem sessão.", { status: 403 });
  const recuado = await recuarTimer(await getDb(), pessoa.id, minutos);
  if (!recuado) return new Response("Nenhum timer rodando.", { status: 404 });
  return Response.json({ ok: true });
}
