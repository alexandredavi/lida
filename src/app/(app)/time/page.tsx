import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TelaTime, TimeCarregando } from "@/components/time/tela-time";
import { getDb } from "@/db";
import { listarTime } from "@/lib/domain/time";
import { dataCurta } from "@/lib/formato";
import { GESTOR_SIMULADO, TIME_COM_ANA_INATIVA, TIME_SIMULADO } from "@/lib/mocks/time";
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
  // Protótipo da #13: com ?estado=, o time simulado com desativar e reativar em memória, sem tocar no banco.
  // O /fsf:dev da #13 apaga esta simulação. Sem ?estado=, a página segue real.
  const { estado } = await searchParams;
  if (estado === "carregando") return <TimeCarregando />;
  if (estado === "padrao" || estado === "inativa" || estado === "erro") {
    return (
      <TelaTime
        membros={estado === "inativa" ? TIME_COM_ANA_INATIVA : TIME_SIMULADO}
        pessoa={GESTOR_SIMULADO}
        simulacao={{ falhar: estado === "erro" }}
      />
    );
  }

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
