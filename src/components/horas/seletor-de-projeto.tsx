"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ProjetoParaApontar } from "@/lib/types/apontamento";

// O campo Projeto do timer (#21): "Projeto · Cliente" (ou "Interno"), com o rótulo e o erro do campo.
export function SeletorDeProjeto({
  id,
  rotulo,
  projetos,
  valor,
  aoEscolher,
  erro,
}: {
  id: string;
  rotulo: string;
  projetos: ProjetoParaApontar[];
  valor: string | null;
  aoEscolher: (projetoId: string | null) => void;
  erro?: string;
}) {
  const itens = projetos.map((p) => ({ value: p.id, label: `${p.nome} · ${p.clienteNome ?? "Interno"}` }));
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      <Select items={itens} value={valor} onValueChange={(v) => aoEscolher(v as string | null)}>
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
        >
          <SelectValue placeholder="Escolha o projeto" />
        </SelectTrigger>
        <SelectContent>
          {itens.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  );
}
