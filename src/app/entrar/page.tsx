import type { Metadata } from "next";
import { Suspense } from "react";
import { TelaEntrar } from "@/components/acesso/tela-entrar";

export const metadata: Metadata = { title: "Entrar · Lida" };

const ESTADOS = ["padrao", "carregando", "erro"] as const;
type Estado = (typeof ESTADOS)[number];

export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <Suspense fallback={<TelaEntrar />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { estado } = await searchParams;
  const valido = ESTADOS.find((e) => e === estado) as Estado | undefined;
  return <TelaEntrar key={valido ?? "padrao"} estado={valido} />;
}
