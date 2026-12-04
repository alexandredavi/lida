"use client";

import Link from "next/link";
import { useState } from "react";
import { usePessoaAtual } from "@/components/app-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MEMBROS_TIME, PROFISSIONAL_PROTOTIPO } from "@/lib/mocks/time";
import type { Papel, Pessoa } from "@/lib/types/acesso";
import type { Membro } from "@/lib/types/time";
import { FormConvite } from "./form-convite";

export type EstadoTime = "padrao" | "vazio" | "carregando" | "erro";

const PAPEL: Record<Papel, string> = { gestor: "Gestor", profissional: "Profissional" };

export function TelaTime({
  estado = "padrao",
  comoProfissional = false,
}: {
  estado?: EstadoTime;
  comoProfissional?: boolean;
}) {
  const logada = usePessoaAtual();
  if (estado === "carregando") return <TimeCarregando />;
  if (estado === "erro") return <TimeErro />;
  const voce: Membro = { ...logada, situacao: "ativo" };
  const outros = MEMBROS_TIME.filter((m) => m.email !== logada.email);
  // Protótipo da #11: ?como=profissional mostra a visão de uma profissional; ?estado=vazio, o time só com você.
  const pessoa = comoProfissional ? PROFISSIONAL_PROTOTIPO : logada;
  const inicial = estado === "vazio" ? [voce] : [voce, ...outros];
  return <TimeCarregado inicial={inicial} pessoa={pessoa} />;
}

function TimeCarregado({ inicial, pessoa }: { inicial: Membro[]; pessoa: Pessoa }) {
  const [membros, setMembros] = useState(inicial);
  const ehGestor = pessoa.papel === "gestor";
  const soVoce = membros.length === 1;

  return (
    <div className="flex flex-col gap-8">
      <Cabecalho membros={membros} />
      <div className="grid gap-8 lg:grid-cols-3">
        {ehGestor && (
          <div className="lg:order-last">
            <FormConvite
              time={membros}
              primeiro={soVoce}
              aoConvidar={(novo) => setMembros((atuais) => [...atuais, novo])}
            />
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

function Cabecalho({ membros }: { membros?: Membro[] }) {
  const pendentes = membros?.filter((m) => m.situacao === "convite-pendente").length ?? 0;
  const ativos = membros ? membros.length - pendentes : 0;
  return (
    <div className="flex flex-col gap-1">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Time</h1>
      {membros ? (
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
      ) : (
        <p className="text-sm text-muted-foreground">Quem usa o Lida e com que papel.</p>
      )}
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

function TimeErro() {
  return (
    <div className="flex flex-col gap-8">
      <Cabecalho />
      <div className="flex max-w-2xl flex-col items-start gap-3">
        <Alert variant="destructive">
          <AlertTitle>Não foi possível carregar o time</AlertTitle>
          <AlertDescription>O Lida não respondeu. Nenhum convite foi perdido; tente de novo.</AlertDescription>
        </Alert>
        <Link href="/time" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Tentar de novo
        </Link>
      </div>
    </div>
  );
}
