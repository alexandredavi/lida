"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { sair } from "@/app/(app)/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Pessoa } from "@/lib/types/acesso";

const NAVEGACAO = [
  { href: "/inicio", rotulo: "Início" },
  { href: "/clientes", rotulo: "Clientes" },
  { href: "/horas", rotulo: "Horas" },
  { href: "/projetos", rotulo: "Projetos" },
  { href: "/time", rotulo: "Time" },
];

const PessoaAtual = createContext<Pessoa | null>(null);

// Quem está usando o Lida agora. A pessoa vem do servidor (src/app/(app)/layout.tsx), que já conferiu a sessão.
export function usePessoaAtual(): Pessoa {
  const pessoa = useContext(PessoaAtual);
  if (!pessoa) throw new Error("usePessoaAtual fora do AppShell");
  return pessoa;
}

const PAPEL: Record<Pessoa["papel"], string> = { gestor: "Gestor", profissional: "Profissional" };

export function AppShell({
  pessoa,
  children,
}: {
  pessoa: Pessoa;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  // AC-10.4: se o navegador restaurar esta página do cache de ida e volta depois de sair,
  // pede ao servidor para conferir a sessão de novo (sem sessão, o layout manda para /entrar).
  useEffect(() => {
    function aoMostrar(evento: PageTransitionEvent) {
      if (evento.persisted) router.refresh();
    }
    window.addEventListener("pageshow", aoMostrar);
    return () => window.removeEventListener("pageshow", aoMostrar);
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/inicio" className="font-heading text-lg font-semibold tracking-tight">
              Lida
            </Link>
            <nav aria-label="Principal" className="flex flex-wrap items-center gap-1">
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
            <form action={sair}>
              <Button type="submit" variant="outline" size="sm">
                Sair
              </Button>
            </form>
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
