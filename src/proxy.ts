// Barreira cedo para páginas internas (#10, AC-10.3): sem cookie de sessão, vai direto para /entrar.
// É só uma checagem otimista (o cookie pode ser falso ou vencido). A checagem que vale é a do layout
// src/app/(app)/layout.tsx, via obterPessoaAtual().
// Exceção do modo protótipo (src/lib/prototipo.ts): fora da produção, com ?estado=, a tela abre sem login.
import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import {
  CABECALHO_COMO_PROTOTIPO,
  CABECALHO_PROTOTIPO,
  comoNoPrototipo,
  prototipoSemLoginPermitido,
} from "@/lib/prototipo";

export function proxy(request: NextRequest) {
  const cabecalhos = new Headers(request.headers);
  // Nunca confia nos cabeçalhos vindos do navegador: só o proxy os põe.
  cabecalhos.delete(CABECALHO_PROTOTIPO);
  cabecalhos.delete(CABECALHO_COMO_PROTOTIPO);
  if (!getSessionCookie(request)) {
    const prototipo = prototipoSemLoginPermitido() && request.nextUrl.searchParams.has("estado");
    if (!prototipo) return NextResponse.redirect(new URL("/entrar", request.url));
    cabecalhos.set(CABECALHO_PROTOTIPO, "1");
    // #18: ?como=profissional mostra a simulação como a profissional (AC-18.4).
    cabecalhos.set(CABECALHO_COMO_PROTOTIPO, comoNoPrototipo(request.nextUrl.searchParams.get("como")));
  }
  const resposta = NextResponse.next({ request: { headers: cabecalhos } });
  // AC-10.4: depois de sair, o Voltar do navegador não pode mostrar a página interna guardada no cache.
  resposta.headers.set("Cache-Control", "no-store");
  return resposta;
}

export const config = {
  // Tudo, menos a entrada, o aceite de convite (#12, quem abre ainda não tem conta), as rotas de API
  // (autenticação e reset do E2E), a vitrine do DS e os arquivos do Next.
  matcher: ["/((?!entrar|convite/|api|design|_next|favicon\\.ico|.*\\.(?:svg|png|jpg|ico|webp|woff2?)$).*)"],
};
