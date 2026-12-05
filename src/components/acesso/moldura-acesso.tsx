import type { ReactNode } from "react";

// Moldura das telas de fora do app (entrar, aceitar convite): faixa com o nome do produto e a explicação,
// e o formulário ao lado (embaixo no celular).
export function MolduraAcesso({ lateral, children }: { lateral: ReactNode; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col lg:grid lg:grid-cols-2">
      <section className="flex flex-col justify-between gap-6 border-b bg-muted p-6 sm:p-10 lg:gap-10 lg:border-r lg:border-b-0">
        <p className="font-heading text-2xl font-semibold tracking-tight">Lida</p>
        <div className="flex max-w-md flex-col gap-3">{lateral}</div>
      </section>
      <section className="flex flex-1 items-start justify-center p-6 sm:p-10 lg:items-center">{children}</section>
    </main>
  );
}
