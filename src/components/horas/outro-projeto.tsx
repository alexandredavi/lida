"use client";

import { useActionState, useState } from "react";
import type { ResultadoIniciarTimer } from "@/app/(app)/horas/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ProjetoParaApontar } from "@/lib/types/apontamento";
import type { AcaoIniciarTimer } from "./cartao-de-ponto";
import { MensagemDoCampo } from "./mensagem-do-campo";
import { SeletorDeProjeto } from "./seletor-de-projeto";

// Com o timer rodando, tentar começar em outro projeto (AC-21.3): só um timer por vez. Quem recusa é o servidor
// (ou a simulação), e o timer que já corre não muda.
export function OutroProjeto({
  projetos,
  iniciar,
}: {
  // Os outros projetos da pessoa (sem o do timer que corre).
  projetos: ProjetoParaApontar[];
  iniciar: AcaoIniciarTimer;
}) {
  const [projetoId, setProjetoId] = useState<string | null>(null);
  const [visto, setVisto] = useState(true);
  const [resultado, executar, iniciando] = useActionState<ResultadoIniciarTimer | null, FormData>(
    async (anterior, formData) => {
      const r = await iniciar(anterior, formData);
      setVisto(false);
      return r;
    },
    null,
  );

  if (projetos.length === 0) return null;

  const recusa = resultado && !resultado.ok && !visto ? resultado : null;

  return (
    <form action={executar} className="flex flex-col gap-3">
      <input type="hidden" name="projetoId" value={projetoId ?? ""} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <SeletorDeProjeto
            id="timer-outro-projeto"
            rotulo="Começar em outro projeto"
            projetos={projetos}
            valor={projetoId}
            aoEscolher={(id) => {
              setProjetoId(id);
              setVisto(true);
            }}
            erro={recusa?.campos.projeto}
          />
        </div>
        <Button type="submit" variant="outline" className="sm:mt-6" disabled={iniciando}>
          Iniciar
        </Button>
      </div>
      {recusa && !recusa.campos.projeto && recusa.detalhe ? (
        <Alert>
          <AlertTitle>{recusa.erro}</AlertTitle>
          <AlertDescription>{recusa.detalhe}</AlertDescription>
        </Alert>
      ) : (
        <MensagemDoCampo id="timer-outro-projeto-aviso" texto={recusa && !recusa.campos.projeto ? recusa.erro : undefined} />
      )}
    </form>
  );
}
