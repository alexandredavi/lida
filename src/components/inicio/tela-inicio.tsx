import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { HOJE_PROTOTIPO } from "@/lib/mocks/acesso";

export type EstadoInicio = "padrao" | "carregando" | "erro";

const PASSOS = [
  {
    titulo: "Convidar o time",
    descricao: "Chame por e-mail os profissionais e os outros gestores.",
  },
  {
    titulo: "Cadastrar clientes e projetos",
    descricao: "Cada projeto pertence a um cliente e tem as pessoas que trabalham nele.",
  },
  {
    titulo: "Definir os valores hora",
    descricao: "Valor pago e valor cobrado de cada pessoa em cada projeto, com a data de início.",
  },
];

export function TelaInicio({ estado = "padrao" }: { estado?: EstadoInicio }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Início</h1>
        <p className="text-sm text-muted-foreground">{HOJE_PROTOTIPO}</p>
      </div>
      {estado === "carregando" && <InicioCarregando />}
      {estado === "erro" && <InicioErro />}
      {estado === "padrao" && <PrimeirosPassos />}
    </div>
  );
}

function PrimeirosPassos() {
  return (
    <section aria-labelledby="primeiros-passos" className="flex max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="primeiros-passos" className="font-heading text-xl font-medium">
          Para fechar o primeiro mês no Lida
        </h2>
        <p className="text-sm text-muted-foreground">
          Ainda não há horas apontadas. Siga estes passos, nesta ordem, para o time começar a apontar.
        </p>
      </div>
      <ol className="flex flex-col">
        {PASSOS.map((passo, i) => (
          <li key={passo.titulo} className="flex flex-col">
            {i > 0 && <Separator />}
            <div className="flex items-baseline gap-4 py-4">
              <span className="font-mono text-sm tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <div className="flex flex-1 flex-col gap-1">
                <p className="font-medium">{passo.titulo}</p>
                <p className="text-sm text-muted-foreground">{passo.descricao}</p>
              </div>
              {i === 0 && <span className="text-sm font-medium text-primary">Próximo passo</span>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function InicioCarregando() {
  return (
    <div className="flex max-w-2xl flex-col gap-4" aria-busy="true" aria-label="Carregando o início">
      <Skeleton className="h-6 w-72" />
      <Skeleton className="h-4 w-96 max-w-full" />
      {PASSOS.map((p) => (
        <Skeleton key={p.titulo} className="h-14 w-full" />
      ))}
    </div>
  );
}

function InicioErro() {
  return (
    <div className="flex max-w-2xl flex-col items-start gap-3">
      <Alert variant="destructive">
        <AlertTitle>Não foi possível carregar o início</AlertTitle>
        <AlertDescription>O Lida não respondeu. Nada foi perdido; tente de novo.</AlertDescription>
      </Alert>
      <Link href="/inicio" className={buttonVariants({ variant: "outline", size: "sm" })}>
        Tentar de novo
      </Link>
    </div>
  );
}
