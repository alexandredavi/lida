import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TelaTime, TimeCarregando } from "@/components/time/tela-time";
import { getDb } from "@/db";
import { listarTime } from "@/lib/domain/time";
import { dataCurta } from "@/lib/formato";
import { PESSOA_QUE_ACEITOU, TIME_DEPOIS_DO_ACEITE } from "@/lib/mocks/convite";
import { obterPessoaAtual } from "@/lib/sessao";
import type { Membro } from "@/lib/types/time";

export const metadata: Metadata = { title: "Time · Lida" };

export default function TimePage({ searchParams }: PageProps<"/time">) {
  return (
    <Suspense fallback={<TimeCarregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/time">, "searchParams">) {
  // Protótipo da #12 (AC-12.1): o time visto por quem acabou de aceitar o convite, sem tocar no banco.
  // O /fsf:dev da #12 apaga esta simulação.
  const { estado } = await searchParams;
  if (estado === "aceito") return <TelaTime membros={TIME_DEPOIS_DO_ACEITE} pessoa={PESSOA_QUE_ACEITOU} />;

  await connection();
  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  const time = await listarTime(await getDb(), new Date());
  const membros: Membro[] = time.map(({ convidadoEm, ...m }) => ({
    ...m,
    ...(convidadoEm ? { convidadoEm: dataCurta(convidadoEm) } : {}),
  }));
  return <TelaTime membros={membros} pessoa={pessoa} />;
}
