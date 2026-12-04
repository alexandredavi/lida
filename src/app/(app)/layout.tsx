import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell, ShellCarregando } from "@/components/app-shell";
import { obterPessoaAtual } from "@/lib/sessao";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellCarregando />}>
      <ShellComSessao>{children}</ShellComSessao>
    </Suspense>
  );
}

// A checagem de acesso que vale (AC-10.3): sem pessoa ativa na sessão, a página interna não abre.
async function ShellComSessao({ children }: { children: React.ReactNode }) {
  const pessoa = await obterPessoaAtual();
  if (!pessoa) redirect("/entrar");
  return <AppShell pessoa={pessoa}>{children}</AppShell>;
}
