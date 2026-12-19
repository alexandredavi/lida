"use client";

import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ProjetoParaApontar } from "@/lib/types/apontamento";
import { SeletorDeProjeto } from "./seletor-de-projeto";

// Com o timer rodando, tentar começar em outro projeto (AC-21.3): só um timer por vez. O pedido é recusado com o
// aviso, e o timer que já corre não muda.
export function OutroProjeto({
  projetos,
  rodandoEm,
}: {
  // Os outros projetos da pessoa (sem o do timer que corre).
  projetos: ProjetoParaApontar[];
  // O nome do projeto do timer que corre.
  rodandoEm: string;
}) {
  const [projetoId, setProjetoId] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  if (projetos.length === 0) return null;

  function iniciar() {
    if (!projetoId) {
      setErro("Escolha o projeto.");
      setTentou(false);
      return;
    }
    setErro(undefined);
    setTentou(true);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <SeletorDeProjeto
            id="timer-outro-projeto"
            rotulo="Começar em outro projeto"
            projetos={projetos}
            valor={projetoId}
            aoEscolher={(id) => {
              setProjetoId(id);
              setTentou(false);
              setErro(undefined);
            }}
            erro={erro}
          />
        </div>
        <Button type="button" variant="outline" className="sm:mt-6" onClick={iniciar}>
          Iniciar
        </Button>
      </div>
      {tentou && (
        <Alert>
          <AlertTitle>Já há um timer rodando em {rodandoEm}</AlertTitle>
          <AlertDescription>Pare esse timer antes de iniciar outro. Ele continua contando.</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
