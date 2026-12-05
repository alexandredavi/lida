import type { Metadata } from "next";
import { Suspense } from "react";
import { ConviteCarregando, ConviteErro, ConviteInvalido, TelaConvite } from "@/components/acesso/tela-convite";
import { CONVITE_ABERTO } from "@/lib/mocks/convite";

export const metadata: Metadata = { title: "Aceitar convite · Lida" };

// Protótipo da #12: o convite vem do mock, qualquer token abre o mesmo convite.
// ?estado=expirado | usado | carregando | erro mostra os outros estados. O /fsf:dev busca o convite pelo token.
export default function ConvitePage({ params, searchParams }: PageProps<"/convite/[token]">) {
  return (
    <Suspense fallback={<ConviteCarregando />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/convite/[token]">) {
  const { token } = await params;
  const { estado } = await searchParams;
  if (estado === "carregando") return <ConviteCarregando />;
  if (estado === "erro") return <ConviteErro tentarDeNovo={`/convite/${token}`} />;
  if (estado === "expirado" || estado === "usado") return <ConviteInvalido motivo={estado} />;
  return <TelaConvite convite={CONVITE_ABERTO} />;
}
