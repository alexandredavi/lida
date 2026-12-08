"use client";

import { MoreHorizontalIcon } from "lucide-react";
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import { contarProjetos } from "./comum";
import { juntarNomes } from "./simulacao";

// Peças do arquivo (#17) usadas nas listas e nas páginas de cliente e de projeto.

// O menu "…" de uma linha: as ações secundárias ficam fora da vista até alguém pedir (DS: DropdownMenu).
export function MenuDaLinha({ nome, acoes }: { nome: string; acoes: { texto: string; aoEscolher: () => void }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Ações de ${nome}`} />}>
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {acoes.map((acao) => (
          <DropdownMenuItem key={acao.texto} onClick={acao.aoEscolher}>
            {acao.texto}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// AC-17.2: arquivar um cliente leva junto os projetos ativos dele. A confirmação diz quais, antes de arquivar.
export function ConfirmarArquivarCliente({
  cliente,
  projetosAtivos,
  onConfirmar,
  onFechar,
}: {
  cliente: Cliente | null;
  projetosAtivos: Projeto[];
  onConfirmar: () => void;
  onFechar: () => void;
}) {
  const nome = cliente?.nome ?? "";
  const n = projetosAtivos.length;
  return (
    <Dialog open={cliente !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Arquivar {nome}?</DialogTitle>
          <DialogDescription>
            {n === 0
              ? `${nome} sai da lista de clientes e das escolhas de novos projetos.`
              : `${nome} e ${n === 1 ? "o projeto" : `os ${n} projetos`} dele (${juntarNomes(
                  projetosAtivos.map((p) => p.nome),
                )}) saem das listas e das escolhas de apontamento.`}{" "}
            As horas já apontadas continuam nos relatórios dos meses passados. Dá para desarquivar depois.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
          <Button onClick={onConfirmar}>{n === 0 ? "Arquivar cliente" : `Arquivar cliente e ${contarProjetos(n)}`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// A frase do role="status" depois de arquivar ou desarquivar um cliente.
export function avisoDoCliente(acao: "arquivado" | "desarquivado", nome: string, projetos: Projeto[]): string {
  const n = projetos.length;
  if (acao === "arquivado") {
    return n === 0
      ? `${nome} foi arquivado. O histórico continua nos relatórios.`
      : `${nome} foi arquivado com ${n === 1 ? "o projeto" : `os ${n} projetos`} ${juntarNomes(
          projetos.map((p) => p.nome),
        )}. O histórico continua nos relatórios.`;
  }
  return n === 0
    ? `${nome} voltou para os clientes ativos.`
    : `${nome} voltou para os clientes ativos, com ${juntarNomes(projetos.map((p) => p.nome))}.`;
}
