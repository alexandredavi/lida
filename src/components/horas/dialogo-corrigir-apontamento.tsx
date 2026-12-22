"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { duracaoCurta } from "@/lib/domain/apontamentos";
import { dataDoIso } from "@/lib/formato";
import type { ApontamentoNaLista } from "@/lib/types/apontamento";
import { CamposDoApontamento, type ValoresDoApontamento } from "./campos-do-apontamento";
import { MensagemDoCampo } from "./mensagem-do-campo";
import type { ResultadoCorrigirApontamento } from "./simulacao";

type Corrigir = (formData: FormData, original: ApontamentoNaLista) => Promise<ResultadoCorrigirApontamento>;

// AC-22.1: corrigir data, duração, descrição ou "não faturável" de um apontamento da própria pessoa. O projeto fica
// fixo: trocar de projeto é excluir e lançar de novo. Fecha só quando a correção foi aceita.
export function DialogoCorrigirApontamento({
  apontamento,
  corrigir,
  aoFechar,
}: {
  // null: fechado.
  apontamento: ApontamentoNaLista | null;
  corrigir: Corrigir;
  aoFechar: (resultado?: ResultadoCorrigirApontamento & { ok: true }) => void;
}) {
  return (
    <Dialog open={apontamento !== null} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent>
        {apontamento && (
          // key: abrir outro apontamento recomeça os campos com os valores dele.
          <Formulario key={apontamento.id} apontamento={apontamento} corrigir={corrigir} aoFechar={aoFechar} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Formulario({
  apontamento,
  corrigir,
  aoFechar,
}: {
  apontamento: ApontamentoNaLista;
  corrigir: Corrigir;
  aoFechar: (resultado?: ResultadoCorrigirApontamento & { ok: true }) => void;
}) {
  const interno = apontamento.clienteNome === null;
  const [valores, setValores] = useState<ValoresDoApontamento>({
    data: dataDoIso(apontamento.data),
    duracao: duracaoCurta(apontamento.minutos),
    descricao: apontamento.descricao,
    naoFaturavel: !interno && !apontamento.faturavel,
  });
  const [falha, setFalha] = useState<(ResultadoCorrigirApontamento & { ok: false }) | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(formData: FormData) {
    setEnviando(true);
    const resultado = await corrigir(formData, apontamento);
    setEnviando(false);
    if (resultado.ok) aoFechar(resultado);
    else setFalha(resultado);
  }

  const erros = falha?.campos ?? {};
  const erroGeral = falha && Object.keys(falha.campos).length === 0 ? falha.erro : undefined;

  return (
    <form action={enviar} aria-label="Corrigir apontamento" className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Corrigir apontamento</DialogTitle>
        <DialogDescription>
          {apontamento.projetoNome} · {apontamento.clienteNome ?? "Interno"}. O fechamento do mês usa o que ficar aqui.
        </DialogDescription>
      </DialogHeader>
      <CamposDoApontamento prefixo="corrigir" valores={valores} aoMudar={setValores} erros={erros} interno={interno} />
      <MensagemDoCampo id="corrigir-erro-geral" texto={erroGeral} />
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="submit" disabled={enviando}>
          Salvar correção
        </Button>
      </DialogFooter>
    </form>
  );
}
