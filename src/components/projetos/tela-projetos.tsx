"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import { contarProjetos, hoje, limparNome, linkDaSimulacao, ordenarPorNome, TabelaCarregando } from "./comum";

// Protótipo da #15: o cadastro é em memória. O /fsf:dev troca por uma server action.
export function TelaProjetos({
  clientes,
  projetosIniciais,
  simulacao,
}: {
  clientes: Cliente[];
  projetosIniciais: Projeto[];
  simulacao: boolean;
}) {
  const [projetos, setProjetos] = useState(projetosIniciais);
  const [cadastrado, setCadastrado] = useState<{ projeto: string; cliente: string } | null>(null);

  if (clientes.length === 0) return <SemClientes simulacao={simulacao} />;

  const vazio = projetos.length === 0;
  const clientesEmOrdem = ordenarPorNome(clientes);
  const comProjetos = clientesEmOrdem.filter((c) => projetos.some((p) => p.clienteId === c.id));
  const semProjetos = clientesEmOrdem.filter((c) => !projetos.some((p) => p.clienteId === c.id));

  function cadastrar(cliente: Cliente, nome: string) {
    const novo: Projeto = { id: `p-${Date.now()}`, clienteId: cliente.id, nome, cadastradoEm: hoje() };
    setProjetos((atual) => [...atual, novo]);
    setCadastrado({ projeto: nome, cliente: cliente.nome });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Projetos</h1>
        <p className="text-sm text-muted-foreground">
          {vazio ? (
            "Nenhum projeto cadastrado"
          ) : (
            <>
              <span className="tabular-nums">{contarProjetos(projetos.length)}</span> em{" "}
              <span className="tabular-nums">{comProjetos.length}</span> {comProjetos.length === 1 ? "cliente" : "clientes"}
            </>
          )}
        </p>
      </div>

      {vazio && (
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-xl font-medium">Ainda não há projetos</h2>
          <p className="text-sm text-muted-foreground">
            O projeto é onde o time aponta as horas. Escolha o cliente e dê um nome ao primeiro projeto.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <FormProjeto clientes={clientesEmOrdem} primeiro={vazio} onCadastrar={cadastrar} />
        <p role="status" className="text-sm empty:hidden">
          {cadastrado && `Projeto ${cadastrado.projeto} cadastrado em ${cadastrado.cliente}.`}
        </p>
      </div>

      {!vazio && (
        <section aria-labelledby="projetos-por-cliente" className="flex flex-col gap-6">
          <h2 id="projetos-por-cliente" className="sr-only">
            Projetos por cliente
          </h2>
          {/* Um livro-caixa só: o cabeçalho das colunas uma vez e uma linha de seção por cliente. */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Projeto</TableHead>
                <TableHead className="w-32 text-right">Cadastrado em</TableHead>
              </TableRow>
            </TableHeader>
            {comProjetos.map((cliente) => {
              const doCliente = ordenarPorNome(projetos.filter((p) => p.clienteId === cliente.id));
              return (
                <TableBody key={cliente.id} aria-label={`Projetos de ${cliente.nome}`}>
                  <TableRow className="hover:bg-transparent">
                    <TableHead colSpan={2} scope="colgroup" className="h-auto pt-8 pb-2 whitespace-normal">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-heading text-xl font-medium">
                          <Link
                            href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulacao)}
                            className="underline-offset-4 hover:underline"
                          >
                            {cliente.nome}
                          </Link>
                        </h3>
                        <span className="shrink-0 text-sm font-normal text-muted-foreground tabular-nums">
                          {contarProjetos(doCliente.length)}
                        </span>
                      </div>
                    </TableHead>
                  </TableRow>
                  {doCliente.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium whitespace-normal">{p.nome}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                        {p.cadastradoEm}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              );
            })}
          </Table>
          {semProjetos.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Ainda sem projetos:{" "}
              {semProjetos.map((cliente, i) => (
                <span key={cliente.id}>
                  {i > 0 && ", "}
                  <Link
                    href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulacao)}
                    className="text-foreground underline underline-offset-4"
                  >
                    {cliente.nome}
                  </Link>
                </span>
              ))}
              .
            </p>
          )}
        </section>
      )}
    </div>
  );
}

type Erros = { cliente?: string; nome?: string };

function FormProjeto({
  clientes,
  primeiro,
  onCadastrar,
}: {
  clientes: Cliente[];
  primeiro: boolean;
  onCadastrar: (cliente: Cliente, nome: string) => void;
}) {
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const itens = clientes.map((c) => ({ value: c.id, label: c.nome }));

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpo = limparNome(nome);
    const cliente = clientes.find((c) => c.id === clienteId);
    const novos: Erros = {
      // AC-15.2: todo projeto pertence a um cliente.
      cliente: cliente ? undefined : "Escolha o cliente do projeto. Todo projeto pertence a um cliente.",
      nome: limpo ? undefined : "Informe o nome do projeto.",
    };
    setErros(novos);
    if (!cliente || !limpo) return;
    onCadastrar(cliente, limpo);
    // O cliente continua escolhido: é comum cadastrar mais de um projeto do mesmo cliente em seguida.
    setNome("");
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4" aria-label="Cadastrar projeto">
      <div className="flex flex-col gap-2">
        <Label htmlFor="projeto-cliente">Cliente</Label>
        <Select
          items={itens}
          value={clienteId}
          onValueChange={(valor) => {
            setClienteId(valor);
            setErros((atual) => ({ ...atual, cliente: undefined }));
          }}
        >
          <SelectTrigger
            id="projeto-cliente"
            className="w-full sm:max-w-sm"
            aria-invalid={erros.cliente ? true : undefined}
            aria-describedby={erros.cliente ? "projeto-cliente-erro" : undefined}
          >
            <SelectValue placeholder="Escolha o cliente" />
          </SelectTrigger>
          <SelectContent>
            {itens.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {erros.cliente && (
          <p id="projeto-cliente-erro" role="alert" className="text-sm text-destructive">
            {erros.cliente}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="projeto-nome">Nome do projeto</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="projeto-nome"
            name="nome"
            autoComplete="off"
            placeholder="Como o projeto aparece no apontamento"
            className="sm:max-w-sm"
            aria-invalid={erros.nome ? true : undefined}
            aria-describedby={erros.nome ? "projeto-nome-erro" : undefined}
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setErros((atual) => ({ ...atual, nome: undefined }));
            }}
          />
          <Button type="submit" className="self-start">
            {primeiro ? "Cadastrar o primeiro projeto" : "Cadastrar projeto"}
          </Button>
        </div>
        {erros.nome && (
          <p id="projeto-nome-erro" role="alert" className="text-sm text-destructive">
            {erros.nome}
          </p>
        )}
      </div>
    </form>
  );
}

function SemClientes({ simulacao }: { simulacao: boolean }) {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Projetos</h1>
        <p className="text-sm text-muted-foreground">Nenhum projeto cadastrado</p>
      </div>
      <section aria-labelledby="sem-clientes" className="flex flex-col items-start gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="sem-clientes" className="font-heading text-xl font-medium">
            Cadastre um cliente antes
          </h2>
          <p className="text-sm text-muted-foreground">
            Todo projeto pertence a um cliente, e ainda não há clientes no Lida. Cadastre o cliente e volte aqui para
            criar o projeto.
          </p>
        </div>
        <Link
          href={simulacao ? "/clientes?estado=vazio" : "/clientes"}
          className={buttonVariants({ variant: "default" })}
        >
          Ir para Clientes
        </Link>
      </section>
    </div>
  );
}

export function ProjetosCarregando() {
  return (
    <div className="flex max-w-3xl flex-col gap-8" aria-busy="true" aria-label="Carregando os projetos">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Projetos</h1>
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-8 w-full sm:w-96" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-full sm:w-96" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-56" />
        <TabelaCarregando />
      </div>
    </div>
  );
}
