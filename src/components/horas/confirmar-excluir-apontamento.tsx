"use client";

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

// AC-22.2: excluir não tem volta, então pede confirmação e diz qual apontamento sai (DS: Dialog para ação
// irreversível, botão destructive).
export function ConfirmarExcluirApontamento({
  apontamento,
  aoConfirmar,
  aoFechar,
}: {
  // null: fechado.
  apontamento: ApontamentoNaLista | null;
  aoConfirmar: (apontamento: ApontamentoNaLista) => void;
  aoFechar: () => void;
}) {
  return (
    <Dialog open={apontamento !== null} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Excluir apontamento?</DialogTitle>
          <DialogDescription>
            {apontamento && (
              <>
                <span className="font-medium text-foreground">{apontamento.descricao}</span>
                <span className="mt-1 block">
                  {apontamento.projetoNome} ·{" "}
                  <span className="font-mono tabular-nums">
                    {dataDoIso(apontamento.data)} · {duracaoCurta(apontamento.minutos)}
                  </span>
                </span>
                <span className="mt-2 block">As horas saem do fechamento do mês. Não dá para desfazer.</span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
          <Button variant="destructive" onClick={() => apontamento && aoConfirmar(apontamento)}>
            Excluir apontamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
