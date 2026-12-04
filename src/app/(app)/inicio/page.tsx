import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { InicioCarregando, TelaInicio } from "@/components/inicio/tela-inicio";
import { hojePorExtenso } from "@/lib/formato";

export const metadata: Metadata = { title: "Início · Lida" };

export default function InicioPage() {
  return (
    <Suspense fallback={<InicioCarregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  // A data é a de hoje, a cada requisição (não a do build).
  await connection();
  return <TelaInicio hoje={hojePorExtenso()} />;
}
