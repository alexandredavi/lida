"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GESTOR_INICIAL } from "@/lib/mocks/acesso";
import { PROFISSIONAL_PROTOTIPO } from "@/lib/mocks/time";
import type { Pessoa } from "@/lib/types/acesso";
import { apagarSessao, assinarSessao, interpretarSessao, lerSessaoBruta } from "./acesso/sessao";

const NAVEGACAO = [
  { href: "/inicio", rotulo: "Início" },
  { href: "/time", rotulo: "Time" },
];

const PessoaAtual = createContext<Pessoa | null>(null);

// Quem está usando o Lida agora. Só existe dentro do AppShell, que espera a sessão antes de renderizar a página.
export function usePessoaAtual(): Pessoa {
  const pessoa = useContext(PessoaAtual);
  if (!pessoa) throw new Error("usePessoaAtual fora do AppShell");
  return pessoa;
}

const PAPEL: Record<Pessoa["papel"], string> = { gestor: "Gestor", profissional: "Profissional" };

// undefined = ainda não leu a sessão (render do servidor e hidratação).
function useSessao(): Pessoa | null | undefined {
  const bruta = useSyncExternalStore(assinarSessao, lerSessaoBruta, () => undefined);
  return bruta === undefined ? undefined : interpretarSessao(bruta);
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const comoProfissional = params.get("como") === "profissional";
  const simulando = params.has("estado") || comoProfissional;
  const sessao = useSessao();
  // Com ?estado= a revisão do protótipo vê a tela como o gestor inicial, sem precisar entrar.
  // Com ?como=profissional, como uma profissional do time (story #11).
  const pessoa = simulando ? (comoProfissional ? PROFISSIONAL_PROTOTIPO : GESTOR_INICIAL) : sessao;

  useEffect(() => {
    if (pessoa === null) router.replace("/entrar");
  }, [pessoa, router]);

  if (!pessoa) return <ShellCarregando />;

  function sair() {
    apagarSessao();
    router.replace("/entrar");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/inicio" className="font-heading text-lg font-semibold tracking-tight">
              Lida
            </Link>
            <nav aria-label="Principal" className="flex items-center gap-1">
              {NAVEGACAO.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={buttonVariants({ variant: pathname === item.href ? "secondary" : "ghost", size: "sm" })}
                  aria-current={pathname === item.href ? "page" : undefined}
                >
                  {item.rotulo}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm">
              <span className="font-medium">{pessoa.nome}</span>
              <span className="text-muted-foreground"> · {PAPEL[pessoa.papel]}</span>
            </p>
            <Button variant="outline" size="sm" onClick={sair}>
              Sair
            </Button>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <PessoaAtual.Provider value={pessoa}>{children}</PessoaAtual.Provider>
      </div>
    </div>
  );
}

export function ShellCarregando() {
  return (
    <div className="flex min-h-screen flex-col" aria-busy="true" aria-label="Carregando">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-7 w-40" />
        </div>
      </header>
    </div>
  );
}
