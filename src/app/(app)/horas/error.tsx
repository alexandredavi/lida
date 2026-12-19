"use client";

import { AvisoDeErro } from "@/components/estados/aviso-de-erro";
import { ERRO_DAS_HORAS } from "@/components/horas/textos";

export default function ErroDasHoras({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <AvisoDeErro titulo={ERRO_DAS_HORAS.titulo} descricao={ERRO_DAS_HORAS.descricao} onTentarDeNovo={retry} />;
}
