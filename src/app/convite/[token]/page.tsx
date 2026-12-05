import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ConviteCarregando, ConviteErro, ConviteInvalido, TelaConvite } from "@/components/acesso/tela-convite";
import { getDb } from "@/db";
import { buscarConvitePorToken, type ResultadoBuscarConvite } from "@/lib/domain/time";
import { dataCurta } from "@/lib/formato";

export const metadata: Metadata = { title: "Aceitar convite · Lida" };

export default function ConvitePage({ params }: PageProps<"/convite/[token]">) {
  return (
    <Suspense fallback={<ConviteCarregando />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: Pick<PageProps<"/convite/[token]">, "params">) {
  const { token } = await params;
  await connection();

  let resultado: ResultadoBuscarConvite;
  try {
    resultado = await buscarConvitePorToken(await getDb(), token, new Date());
  } catch (erro) {
    console.error("Falha ao ler o convite", erro);
    return <ConviteErro tentarDeNovo={`/convite/${token}`} />;
  }

  if (!resultado.ok) return <ConviteInvalido motivo={resultado.erro === "expirado" ? "expirado" : "usado"} />;
  const { expiraEm, ...convite } = resultado.convite;
  return <TelaConvite convite={{ ...convite, validoAte: dataCurta(expiraEm) }} token={token} />;
}
