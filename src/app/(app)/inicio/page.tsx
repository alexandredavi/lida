import type { Metadata } from "next";
import { Suspense } from "react";
import { TelaInicio, type EstadoInicio } from "@/components/inicio/tela-inicio";

export const metadata: Metadata = { title: "Início · Lida" };

const ESTADOS: EstadoInicio[] = ["padrao", "carregando", "erro"];

export default function InicioPage({ searchParams }: PageProps<"/inicio">) {
  return (
    <Suspense fallback={<TelaInicio estado="carregando" />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/inicio">, "searchParams">) {
  const { estado } = await searchParams;
  const valido = ESTADOS.find((e) => e === estado);
  return <TelaInicio estado={valido} />;
}
