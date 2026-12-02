import { FormEntrar, type EstadoEntrar } from "./form-entrar";

export function TelaEntrar({ estado }: { estado?: EstadoEntrar }) {
  return (
    <main className="flex min-h-screen flex-col lg:grid lg:grid-cols-2">
      <section className="flex flex-col justify-between gap-6 border-b bg-muted p-6 sm:p-10 lg:gap-10 lg:border-r lg:border-b-0">
        <p className="font-heading text-2xl font-semibold tracking-tight">Lida</p>
        <div className="flex max-w-md flex-col gap-3">
          <p className="font-heading text-xl font-medium">Apontamento de horas e fechamento do mês da equipe.</p>
          <p className="text-sm text-muted-foreground">
            O acesso é só por convite. Se você ainda não tem conta, peça um convite ao gestor da sua equipe.
          </p>
        </div>
      </section>
      <section className="flex flex-1 items-start justify-center p-6 sm:p-10 lg:items-center">
        <FormEntrar estado={estado} />
      </section>
    </main>
  );
}
