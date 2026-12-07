import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TelaTime, TimeCarregando } from "@/components/time/tela-time";
import { getDb } from "@/db";
import { listarTime } from "@/lib/domain/time";
import { dataCurta } from "@/lib/formato";
import { obterPessoaAtual } from "@/lib/sessao";
import type { Membro } from "@/lib/types/time";

export const metadata: Metadata = { title: "Time · Lida" };

export default function TimePage() {
  return (
    <Suspense fallback={<TimeCarregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  await connection();
  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  const time = await listarTime(await getDb(), new Date());
  const membros: Membro[] = time.map(({ convidadoEm, desativadoEm, ...m }) => ({
    ...m,
    ...(convidadoEm ? { convidadoEm: dataCurta(convidadoEm) } : {}),
    ...(desativadoEm ? { desativadoEm: dataCurta(desativadoEm) } : {}),
  }));
  return <TelaTime membros={membros} pessoa={pessoa} />;
}
