"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Alocacao } from "@/lib/types/alocacao";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import type { Membro } from "@/lib/types/time";
import { linkDaSimulacao, TabelaCarregando } from "./comum";
import { arquivarProjeto, desarquivarProjeto, hoje, pessoasParaAlocar } from "./simulacao";

const PAPEL: Record<Membro["papel"], string> = { gestor: "Gestor", profissional: "Profissional" };

// A página de um projeto: quem atua nele (#16) e o arquivo (#17). Protótipo: tudo em memória, a partir dos mocks.
export function TelaProjeto({
  projeto: projetoInicial,
  cliente,
  time,
  alocacoes: alocacoesIniciais,
}: {
  projeto: Projeto;
  cliente: Cliente | null;
  time: Membro[];
  alocacoes: Alocacao[];
}) {
  const [projeto, setProjeto] = useState(projetoInicial);
  const [alocacoes, setAlocacoes] = useState(alocacoesIniciais);
  const [aviso, setAviso] = useState("");

  const arquivado = Boolean(projeto.arquivadoEm);
  // Projeto de cliente arquivado só volta com o cliente (desarquivarCliente traz os projetos arquivados com ele).
  const presoAoCliente = arquivado && Boolean(cliente?.arquivadoEm);
  const pessoas = alocacoes
    .map((a) => ({ alocacao: a, membro: time.find((m) => m.id === a.pessoaId) }))
    .filter((x): x is { alocacao: Alocacao; membro: Membro } => x.membro !== undefined)
    .sort((a, b) => a.membro.nome.localeCompare(b.membro.nome, "pt-BR"));
  const opcoes = pessoasParaAlocar(time, alocacoes);

  function alocar(pessoaId: string) {
    const membro = time.find((m) => m.id === pessoaId);
    if (!membro) return;
    setAlocacoes((atual) => [...atual, { projetoId: projeto.id, pessoaId, alocadoEm: hoje() }]);
    setAviso(`${membro.nome} agora está em ${projeto.nome} e já pode apontar horas aqui.`);
  }

  function remover(membro: Membro) {
    setAlocacoes((atual) => atual.filter((a) => a.pessoaId !== membro.id));
    setAviso(`${membro.nome} saiu de ${projeto.nome}. As horas já apontadas continuam no histórico.`);
  }

  function arquivar() {
    setProjeto((p) => arquivarProjeto([p], p.id, hoje())[0]);
    setAviso(`${projeto.nome} foi arquivado. Ele sai das escolhas de apontamento e continua nos relatórios.`);
  }

  function desarquivar() {
    setProjeto((p) => desarquivarProjeto([p], p.id)[0]);
    setAviso(`${projeto.nome} voltou para os projetos ativos.`);
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <nav aria-label="Caminho" className="text-sm text-muted-foreground">
            <Link href={linkDaSimulacao("/projetos", true)} className="underline-offset-4 hover:underline">
              Projetos
            </Link>
            {cliente && (
              <>
                {" / "}
                <Link
                  href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, true)}
                  className="underline-offset-4 hover:underline"
                >
                  {cliente.nome}
                </Link>
              </>
            )}
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{projeto.nome}</h1>
            {arquivado && <Badge variant="secondary">Arquivado</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            {cliente ? cliente.nome : "Projeto interno"} · cadastrado em{" "}
            <span className="font-mono tabular-nums">{projeto.cadastradoEm}</span>
          </p>
        </div>
        {!arquivado && (
          <Button variant="outline" onClick={arquivar} className="self-start sm:self-auto">
            Arquivar projeto
          </Button>
        )}
      </div>

      <p role="status" className="text-sm empty:hidden">
        {aviso}
      </p>

      {arquivado && (
        <Alert>
          <AlertTitle>
            Arquivado em <span className="font-mono tabular-nums">{projeto.arquivadoEm}</span>
            {presoAoCliente && cliente ? `, junto com ${cliente.nome}` : ""}
          </AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <p>
              Ninguém aponta horas aqui. As horas de antes continuam nos relatórios dos meses passados.
              {presoAoCliente && " Para trazer o projeto de volta, desarquive o cliente."}
            </p>
            {presoAoCliente && cliente ? (
              <Link
                href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, true)}
                className="text-foreground underline underline-offset-4"
              >
                Abrir {cliente.nome}
              </Link>
            ) : (
              <Button onClick={desarquivar}>Desarquivar projeto</Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="pessoas-do-projeto" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="pessoas-do-projeto" className="font-heading text-xl font-medium">
            Pessoas no projeto
          </h2>
          <p className="text-sm text-muted-foreground">
            {pessoas.length === 0 ? (
              `Ninguém está alocado em ${projeto.nome} ainda.${arquivado ? "" : " Aloque quem vai apontar horas aqui."}`
            ) : (
              <>
                <span className="tabular-nums">{pessoas.length}</span>{" "}
                {pessoas.length === 1 ? "pessoa aponta horas aqui" : "pessoas apontam horas aqui"}
              </>
            )}
          </p>
        </div>

        {!arquivado && <FormAlocar opcoes={opcoes} primeiro={pessoas.length === 0} aoAlocar={alocar} />}

        {pessoas.length > 0 && (
          <Table aria-label={`Pessoas em ${projeto.nome}`}>
            <TableHeader>
              <TableRow>
                <TableHead>Pessoa</TableHead>
                <TableHead className="hidden sm:table-cell">Papel</TableHead>
                <TableHead className="w-28 text-right">Alocada em</TableHead>
                {!arquivado && (
                  <TableHead className="w-24">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pessoas.map(({ alocacao, membro }) => {
                const inativo = membro.situacao === "inativo";
                return (
                  <TableRow key={membro.id}>
                    <TableCell className="whitespace-normal">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className={inativo ? "text-muted-foreground" : undefined}>{membro.nome}</span>
                        {inativo && <Badge variant="secondary">Inativo</Badge>}
                      </p>
                      <p className="text-xs text-muted-foreground sm:hidden">{PAPEL[membro.papel]}</p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{PAPEL[membro.papel]}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                      {alocacao.alocadoEm}
                    </TableCell>
                    {!arquivado && (
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => remover(membro)}
                          aria-label={`Remover ${membro.nome} do projeto`}
                        >
                          Remover
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}

function FormAlocar({
  opcoes,
  primeiro,
  aoAlocar,
}: {
  opcoes: Membro[];
  primeiro: boolean;
  aoAlocar: (pessoaId: string) => void;
}) {
  const [pessoaId, setPessoaId] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  const itens = opcoes.map((m) => ({ value: m.id, label: m.nome }));
  const semOpcoes = opcoes.length === 0;
  // A pessoa escolhida pode ter acabado de ser alocada: só vale se ainda estiver entre as opções.
  const escolhida = opcoes.some((m) => m.id === pessoaId) ? pessoaId : null;

  return (
    <form
      aria-label="Alocar pessoa"
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!escolhida) {
          setErro(true);
          return;
        }
        aoAlocar(escolhida);
        setPessoaId(null);
      }}
    >
      <Label htmlFor="alocar-pessoa">Pessoa</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select
          items={itens}
          value={escolhida}
          onValueChange={(valor) => {
            setPessoaId(valor);
            setErro(false);
          }}
          disabled={semOpcoes}
        >
          <SelectTrigger
            id="alocar-pessoa"
            className="w-full sm:max-w-sm"
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? "alocar-pessoa-erro" : "alocar-pessoa-ajuda"}
          >
            <SelectValue placeholder={semOpcoes ? "Ninguém disponível" : "Escolha quem vai apontar horas aqui"} />
          </SelectTrigger>
          <SelectContent>
            {itens.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" disabled={semOpcoes} className="self-start">
          {primeiro ? "Alocar a primeira pessoa" : "Alocar no projeto"}
        </Button>
      </div>
      {erro && (
        <p id="alocar-pessoa-erro" role="alert" className="text-sm text-destructive">
          Escolha a pessoa que vai atuar no projeto.
        </p>
      )}
      <p id="alocar-pessoa-ajuda" className="text-sm text-muted-foreground">
        {semOpcoes
          ? "Todas as pessoas ativas do time já estão neste projeto."
          : "Só aparecem pessoas ativas. Quem está inativo ou ainda não aceitou o convite fica de fora."}
      </p>
    </form>
  );
}

export function ProjetoCarregando() {
  return (
    <div className="flex max-w-3xl flex-col gap-8" aria-busy="true" aria-label="Carregando o projeto">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-8 w-full sm:w-96" />
      </div>
      <TabelaCarregando />
    </div>
  );
}
