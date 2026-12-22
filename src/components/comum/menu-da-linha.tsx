"use client";

import { MoreHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// O menu "…" de uma linha: as ações secundárias ficam fora da vista até alguém pedir (DS: DropdownMenu).
// Usado nas listas de clientes e de projetos (#17) e na lista de horas (#22). `rotulo` é o nome acessível do botão.
export function MenuDaLinha({
  rotulo,
  acoes,
}: {
  rotulo: string;
  acoes: { texto: string; aoEscolher: () => void; destrutiva?: boolean }[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={rotulo} />}>
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {acoes.map((acao) => (
          <DropdownMenuItem
            key={acao.texto}
            variant={acao.destrutiva ? "destructive" : "default"}
            onClick={acao.aoEscolher}
          >
            {acao.texto}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
