import type { Metadata } from "next";
import { Suspense } from "react";
import { TelaTime, TimeCarregando, type EstadoTime } from "@/components/time/tela-time";

export const metadata: Metadata = { title: "Time · Lida" };

const ESTADOS: EstadoTime[] = ["padrao", "vazio", "carregando", "erro"];

export default function TimePage({ searchParams }: PageProps<"/time">) {
  return (
    <Suspense fallback={<TimeCarregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/time">, "searchParams">) {
  const { estado, como } = await searchParams;
  const valido = ESTADOS.find((e) => e === estado);
  return <TelaTime estado={valido} comoProfissional={como === "profissional"} />;
}
