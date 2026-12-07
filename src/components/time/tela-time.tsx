"use client";

import { MoreHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dataCurta } from "@/lib/formato";
import type { Papel, Pessoa } from "@/lib/types/acesso";
import type { Membro } from "@/lib/types/time";
import { FormConvite } from "./form-convite";

const PAPEL: Record<Papel, string> = { gestor: "Gestor", profissional: "Profissional" };

// Protótipo da #13: com `simulacao`, desativar e reativar acontecem em memória, sem tocar no banco.
// `falhar` simula o banco sem responder. O /fsf:dev troca pelas server actions e apaga a simulação.
export type SimulacaoTime = { falhar: boolean };

type Aviso = { tipo: "ok" | "erro"; texto: string };

// Esconder o formulário do profissional é só visual: quem barra de verdade é a action (AC-11.3).
export function TelaTime({
  membros,
  pessoa,
  simulacao,
}: {
  membros: Membro[];
  pessoa: Pessoa;
  simulacao?: SimulacaoTime;
}) {
  const ehGestor = pessoa.papel === "gestor";
  const [listaSimulada, setListaSimulada] = useState(membros);
  const [alvo, setAlvo] = useState<Membro | null>(null);
  const [falhouAoDesativar, setFalhouAoDesativar] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const lista = simulacao ? listaSimulada : membros;
  const soVoce = lista.length === 1;

  function mudarSituacao(membro: Membro, situacao: "ativo" | "inativo") {
    setListaSimulada((atual) =>
      atual.map((m) =>
        m.id === membro.id
          ? { ...m, situacao, desativadoEm: situacao === "inativo" ? dataCurta(new Date()) : undefined }
          : m,
      ),
    );
  }

  function confirmarDesativar() {
    if (!alvo) return;
    if (simulacao?.falhar) {
      setFalhouAoDesativar(true);
      return;
    }
    mudarSituacao(alvo, "inativo");
    setAviso({
      tipo: "ok",
      texto: `O acesso de ${alvo.nome} foi desativado. As horas já apontadas continuam no histórico.`,
    });
    setAlvo(null);
  }

  function reativar(membro: Membro) {
    if (simulacao?.falhar) {
      setAviso({
        tipo: "erro",
        texto: `Não foi possível reativar ${membro.nome} agora. O Lida não respondeu; tente de novo em alguns segundos.`,
      });
      return;
    }
    mudarSituacao(membro, "ativo");
    setAviso({ tipo: "ok", texto: `O acesso de ${membro.nome} foi reativado. Já dá para entrar com a mesma senha.` });
  }

  const acoes =
    simulacao && ehGestor
      ? {
          pedirDesativar: (m: Membro) => {
            setFalhouAoDesativar(false);
            setAviso(null);
            setAlvo(m);
          },
          reativar,
        }
      : undefined;

  return (
    <div className="flex flex-col gap-8">
      <Cabecalho membros={lista} />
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
          {simulacao && <AvisoDaAcao aviso={aviso} />}
          <ListaTime membros={lista} idAtual={pessoa.id} acoes={acoes} />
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
      {acoes && (
        <ConfirmarDesativar
          membro={alvo}
          falhou={falhouAoDesativar}
          onConfirmar={confirmarDesativar}
          onFechar={() => setAlvo(null)}
        />
      )}
    </div>
  );
}

function AvisoDaAcao({ aviso }: { aviso: Aviso | null }) {
  return (
    <>
      <p role="status" className="text-sm empty:hidden">
        {aviso?.tipo === "ok" && aviso.texto}
      </p>
      {aviso?.tipo === "erro" && (
        <p role="alert" className="text-sm text-destructive">
          {aviso.texto}
        </p>
      )}
    </>
  );
}

function Cabecalho({ membros }: { membros: Membro[] }) {
  const ativos = membros.filter((m) => m.situacao === "ativo").length;
  const pendentes = membros.filter((m) => m.situacao === "convite-pendente").length;
  const inativos = membros.filter((m) => m.situacao === "inativo").length;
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
        {inativos > 0 && (
          <>
            {" · "}
            <span className="tabular-nums">{inativos}</span> {inativos === 1 ? "inativa" : "inativas"}
          </>
        )}
      </p>
    </div>
  );
}

type AcoesDaLinha = { pedirDesativar: (m: Membro) => void; reativar: (m: Membro) => void };

function ListaTime({ membros, idAtual, acoes }: { membros: Membro[]; idAtual: string; acoes?: AcoesDaLinha }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pessoa</TableHead>
          <TableHead className="hidden sm:table-cell">Papel</TableHead>
          <TableHead className="text-right">Situação</TableHead>
          {acoes && (
            <TableHead className="w-10">
              <span className="sr-only">Ações</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {membros.map((m) => {
          const inativo = m.situacao === "inativo";
          return (
            <TableRow key={m.id}>
              <TableCell className="whitespace-normal">
                <p className={inativo ? "font-medium text-muted-foreground" : "font-medium"}>
                  {m.nome}
                  {m.id === idAtual && <span className="font-normal text-muted-foreground"> (você)</span>}
                </p>
                <p className="text-xs text-muted-foreground sm:hidden">{PAPEL[m.papel]}</p>
                <Email email={m.email} />
              </TableCell>
              <TableCell className={inativo ? "hidden text-muted-foreground sm:table-cell" : "hidden sm:table-cell"}>
                {PAPEL[m.papel]}
              </TableCell>
              <TableCell className="text-right">
                <Situacao membro={m} />
              </TableCell>
              {acoes && (
                <TableCell className="text-right">
                  {/* AC-13.3: ninguém desativa o próprio acesso; convite pendente não tem ações nesta story. */}
                  {m.id !== idAtual && m.situacao !== "convite-pendente" && <MenuDaPessoa membro={m} acoes={acoes} />}
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

// No celular o e-mail quebra antes do @ e só quebra o domínio se ele não couber.
function Email({ email }: { email: string }) {
  const arroba = email.indexOf("@");
  return (
    <p className="text-xs break-words text-muted-foreground">
      {arroba > 0 ? (
        <>
          {email.slice(0, arroba)}
          <wbr />
          {email.slice(arroba)}
        </>
      ) : (
        email
      )}
    </p>
  );
}

function MenuDaPessoa({ membro, acoes }: { membro: Membro; acoes: AcoesDaLinha }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Ações de ${membro.nome}`} />}>
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {membro.situacao === "inativo" ? (
          <DropdownMenuItem onClick={() => acoes.reativar(membro)}>Reativar acesso</DropdownMenuItem>
        ) : (
          <DropdownMenuItem variant="destructive" onClick={() => acoes.pedirDesativar(membro)}>
            Desativar acesso
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ConfirmarDesativar({
  membro,
  falhou,
  onConfirmar,
  onFechar,
}: {
  membro: Membro | null;
  falhou: boolean;
  onConfirmar: () => void;
  onFechar: () => void;
}) {
  return (
    <Dialog open={membro !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Desativar o acesso de {membro?.nome}?</DialogTitle>
          <DialogDescription>
            A partir de agora, {membro?.nome} não entra no Lida e não aparece para novos apontamentos. As horas já
            apontadas continuam no histórico e nos fechamentos. Dá para reativar depois.
          </DialogDescription>
        </DialogHeader>
        {falhou && (
          <Alert variant="destructive">
            <AlertTitle>Não foi possível desativar agora</AlertTitle>
            <AlertDescription>O Lida não respondeu. O acesso continua ativo; tente de novo.</AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
          <Button variant="destructive" onClick={onConfirmar}>
            {falhou ? "Tentar de novo" : "Desativar acesso"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Situacao({ membro }: { membro: Membro }) {
  if (membro.situacao === "ativo") return <span className="text-sm text-muted-foreground">Ativo</span>;
  if (membro.situacao === "inativo") {
    return (
      <span className="inline-flex flex-col items-end gap-1">
        <Badge variant="secondary">Inativo</Badge>
        {membro.desativadoEm && (
          <span className="text-xs text-muted-foreground">
            desde <span className="font-mono tabular-nums">{membro.desativadoEm}</span>
          </span>
        )}
      </span>
    );
  }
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
