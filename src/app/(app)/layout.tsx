import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell, ShellCarregando } from "@/components/app-shell";
import {
  CABECALHO_COMO_PROTOTIPO,
  CABECALHO_PROTOTIPO,
  PESSOA_DO_PROTOTIPO,
  PROFISSIONAL_DO_PROTOTIPO,
  prototipoSemLoginPermitido,
} from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellCarregando />}>
      <ShellComSessao>{children}</ShellComSessao>
    </Suspense>
  );
}

// A checagem de acesso que vale (AC-10.3): sem pessoa ativa na sessão, a página interna não abre.
// Exceção do modo protótipo (src/lib/prototipo.ts): fora da produção, a tela aberta com ?estado=
// (marcada pelo proxy, que só marca quando não há cookie de sessão) mostra a simulação com uma pessoa
// simulada, sem consultar a sessão nem o banco.
async function ShellComSessao({ children }: { children: React.ReactNode }) {
  const cabecalhos = await headers();
  const comPrototipo = prototipoSemLoginPermitido();
  const prototipo = comPrototipo && cabecalhos.get(CABECALHO_PROTOTIPO) === "1";
  if (prototipo) {
    const profissional = cabecalhos.get(CABECALHO_COMO_PROTOTIPO) === "profissional";
    return (
      <AppShell pessoa={profissional ? PROFISSIONAL_DO_PROTOTIPO : PESSOA_DO_PROTOTIPO} comPrototipo>
        {children}
      </AppShell>
    );
  }
  const pessoa = await obterPessoaAtual();
  if (!pessoa) redirect("/entrar");
  return (
    <AppShell pessoa={pessoa} comPrototipo={comPrototipo}>
      {children}
    </AppShell>
  );
}
