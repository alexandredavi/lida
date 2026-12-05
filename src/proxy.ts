// Barreira cedo para páginas internas (#10, AC-10.3): sem cookie de sessão, vai direto para /entrar.
// É só uma checagem otimista (o cookie pode ser falso ou vencido). A checagem que vale é a do layout
// src/app/(app)/layout.tsx, via obterPessoaAtual().
import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/entrar", request.url));
  }
  const resposta = NextResponse.next();
  // AC-10.4: depois de sair, o Voltar do navegador não pode mostrar a página interna guardada no cache.
  resposta.headers.set("Cache-Control", "no-store");
  return resposta;
}

export const config = {
  // Tudo, menos a entrada, o aceite de convite (#12, quem abre ainda não tem conta), as rotas de API
  // (autenticação e reset do E2E), a vitrine do DS e os arquivos do Next.
  matcher: ["/((?!entrar|convite/|api|design|_next|favicon\\.ico|.*\\.(?:svg|png|jpg|ico|webp|woff2?)$).*)"],
};
