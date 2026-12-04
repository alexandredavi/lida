"use client";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Papel, Pessoa } from "@/lib/types/acesso";
import type { Membro } from "@/lib/types/time";
import { FormConvite } from "./form-convite";

const PAPEL: Record<Papel, string> = { gestor: "Gestor", profissional: "Profissional" };

// Esconder o formulário do profissional é só visual: quem barra de verdade é a action (AC-11.3).
export function TelaTime({ membros, pessoa }: { membros: Membro[]; pessoa: Pessoa }) {
  const ehGestor = pessoa.papel === "gestor";
  const soVoce = membros.length === 1;

  return (
    <div className="flex flex-col gap-8">
      <Cabecalho membros={membros} />
      <div className="grid gap-8 lg:grid-cols-3">
        {ehGestor && (
          <div className="lg:order-last">
            <FormConvite primeiro={soVoce} />
          </div>
        )}
        <section aria-labelledby="pessoas-do-time" className="flex flex-col gap-4 lg:col-span-2">
          <h2 id="pessoas-do-time" className="font-heading text-xl font-medium">
            Pessoas
          </h2>
          <ListaTime membros={membros} idAtual={pessoa.id} />
          {soVoce && ehGestor && (
            <p className="text-sm text-muted-foreground">
              Por enquanto, o time é só você. Convide a primeira pessoa: um profissional que vai apontar horas ou
              outro gestor para dividir o fechamento.
            </p>
          )}
          {!ehGestor && (
            <p className="text-sm text-muted-foreground">Para chamar alguém para o time, fale com um gestor.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Cabecalho({ membros }: { membros: Membro[] }) {
  const pendentes = membros.filter((m) => m.situacao === "convite-pendente").length;
  const ativos = membros.length - pendentes;
  return (
    <div className="flex flex-col gap-1">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Time</h1>
      <p className="text-sm text-muted-foreground">
        <span className="tabular-nums">{ativos}</span> {ativos === 1 ? "pessoa ativa" : "pessoas ativas"}
        {pendentes > 0 && (
          <>
            {" · "}
            <span className="tabular-nums">{pendentes}</span>{" "}
            {pendentes === 1 ? "convite pendente" : "convites pendentes"}
          </>
        )}
      </p>
    </div>
  );
}

function ListaTime({ membros, idAtual }: { membros: Membro[]; idAtual: string }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pessoa</TableHead>
          <TableHead className="hidden sm:table-cell">Papel</TableHead>
          <TableHead className="text-right">Situação</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {membros.map((m) => (
          <TableRow key={m.id}>
            <TableCell className="whitespace-normal">
              <p className="font-medium">
                {m.nome}
                {m.id === idAtual && <span className="font-normal text-muted-foreground"> (você)</span>}
              </p>
              <p className="text-xs text-muted-foreground sm:hidden">{PAPEL[m.papel]}</p>
              <p className="text-xs break-all text-muted-foreground">{m.email}</p>
            </TableCell>
            <TableCell className="hidden sm:table-cell">{PAPEL[m.papel]}</TableCell>
            <TableCell className="text-right">
              <Situacao membro={m} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Situacao({ membro }: { membro: Membro }) {
  if (membro.situacao === "ativo") return <span className="text-sm text-muted-foreground">Ativo</span>;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Badge variant="outline">Convite pendente</Badge>
      {membro.convidadoEm && (
        <span className="text-xs text-muted-foreground">
          enviado em <span className="font-mono tabular-nums">{membro.convidadoEm}</span>
        </span>
      )}
    </span>
  );
}

export function TimeCarregando() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Carregando o time">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Time</h1>
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid gap-8 lg:grid-cols-3">
        <Skeleton className="h-72 w-full lg:order-last" />
        <div className="flex flex-col gap-3 lg:col-span-2">
          <Skeleton className="h-6 w-24" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
