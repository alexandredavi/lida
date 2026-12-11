"use client";

import { MoreHorizontalIcon } from "lucide-react";
import { useState, useTransition } from "react";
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

type Resposta<D> = ({ ok: true } & D) | { ok: false; erro: string };

// Chama uma action de arquivo (onClick + useTransition) e guarda a frase do role="status" ou o erro do role="alert".
// Na simulação (`?estado=`), as telas usam só `setAviso` e as regras em memória.
export function useAcaoDeArquivo() {
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  function limpar() {
    setAviso("");
    setErro("");
  }

  function rodar<D extends object>(chamada: () => Promise<Resposta<D>>, mensagem: (dados: D) => string) {
    limpar();
    iniciar(async () => {
      const r = await chamada();
      if (r.ok) setAviso(mensagem(r));
      else setErro(r.erro);
    });
  }

  return { aviso, erro, pendente, setAviso, limpar, rodar };
}

export function AvisoDeArquivo({ aviso, erro }: { aviso: string; erro: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p role="status" className="text-sm empty:hidden">
        {aviso}
      </p>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  );
}

// A frase do role="status" com dados reais, em que a action devolve só quantos projetos foram junto.
export function avisoDoClientePorContagem(acao: "arquivado" | "desarquivado", nome: string, projetos: number): string {
  const junto = projetos === 1 ? "1 projeto" : `${projetos} projetos`;
  if (acao === "arquivado") {
    return projetos === 0
      ? `${nome} foi arquivado. O histórico continua nos relatórios.`
      : `${nome} foi arquivado com ${junto}. O histórico continua nos relatórios.`;
  }
  return projetos === 0 ? `${nome} voltou para os clientes ativos.` : `${nome} voltou para os clientes ativos, com ${junto}.`;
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
