import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ConviteAberto, MotivoConviteInvalido } from "@/lib/types/convite";
import { FormAceitarConvite } from "./form-aceitar-convite";
import { MolduraAcesso } from "./moldura-acesso";

const PAPEL = { gestor: "gestor", profissional: "profissional" } as const;

// AC-12.1 / AC-12.3: convite válido, com o formulário da senha.
export function TelaConvite({ convite, token }: { convite: ConviteAberto; token: string }) {
  return (
    <MolduraAcesso
      lateral={
        <>
          <p className="font-heading text-xl font-medium">
            {convite.convidadoPor} convidou você para o time como {PAPEL[convite.papel]}.
          </p>
          <p className="text-sm text-muted-foreground">
            Olá, {convite.nome}. Depois de criar a senha, você já entra no Lida. O convite vale até{" "}
            <span className="font-mono tabular-nums">{convite.validoAte}</span> e serve uma vez só.
          </p>
        </>
      }
    >
      <FormAceitarConvite convite={convite} token={token} />
    </MolduraAcesso>
  );
}

const MOTIVO: Record<MotivoConviteInvalido, string> = {
  expirado: "O link passou dos 7 dias de validade.",
  usado: "O link já foi usado ou não é válido.",
};

// AC-12.2: expirado, já usado ou inexistente. Um link que não existe mostra a mesma tela do expirado.
export function ConviteInvalido({ motivo }: { motivo: MotivoConviteInvalido }) {
  return (
    <MolduraAcesso lateral={<LateralPadrao />}>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Este convite não vale mais</h1>
          <p className="text-sm text-muted-foreground">{MOTIVO[motivo]}</p>
        </div>
        <p className="text-sm">
          Peça um novo convite ao gestor da sua equipe. O novo link chega por e-mail e vale 7 dias.
        </p>
        <Link href="/entrar" className={buttonVariants({ variant: "secondary", className: "self-start" })}>
          Já tenho conta: entrar
        </Link>
      </div>
    </MolduraAcesso>
  );
}

// Falha ao conferir o link (o banco não respondeu). Não é culpa do convite.
export function ConviteErro({ tentarDeNovo }: { tentarDeNovo: string }) {
  return (
    <MolduraAcesso lateral={<LateralPadrao />}>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Crie a sua senha</h1>
        <Alert variant="destructive">
          <AlertTitle>Não foi possível abrir o convite agora</AlertTitle>
          <AlertDescription>O Lida não respondeu. O seu convite continua valendo; tente de novo em alguns segundos.</AlertDescription>
        </Alert>
        <Link href={tentarDeNovo} className={buttonVariants({ className: "self-start" })}>
          Tentar de novo
        </Link>
      </div>
    </MolduraAcesso>
  );
}

export function ConviteCarregando() {
  return (
    <MolduraAcesso lateral={<LateralPadrao />}>
      <div className="flex w-full max-w-sm flex-col gap-6" aria-busy="true" aria-label="Abrindo o convite">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Crie a sua senha</h1>
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
        <Skeleton className="h-9 w-full" />
      </div>
    </MolduraAcesso>
  );
}

function LateralPadrao() {
  return (
    <p className="font-heading text-xl font-medium">Apontamento de horas e fechamento do mês da equipe.</p>
  );
}
