"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Cliente } from "@/lib/types/cliente";

// Protótipo da #14: o cadastro é em memória. O /fsf:dev troca por uma server action.
export function TelaClientes({ clientesIniciais }: { clientesIniciais: Cliente[] }) {
  const [clientes, setClientes] = useState(clientesIniciais);
  const [cadastrado, setCadastrado] = useState<string | null>(null);
  const vazio = clientes.length === 0;

  function cadastrar(nome: string): string | null {
    const repetido = clientes.find((c) => mesmoNome(c.nome, nome));
    if (repetido) return repetido.nome;
    const novo: Cliente = { id: `c-${Date.now()}`, nome, cadastradoEm: hoje() };
    setClientes((atual) => [...atual, novo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")));
    setCadastrado(nome);
    return null;
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Clientes</h1>
        <p className="text-sm text-muted-foreground">
          {vazio ? (
            "Nenhum cliente cadastrado"
          ) : (
            <>
              <span className="tabular-nums">{clientes.length}</span> {clientes.length === 1 ? "cliente" : "clientes"}
            </>
          )}
        </p>
      </div>

      {vazio ? (
        <section aria-labelledby="sem-clientes" className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 id="sem-clientes" className="font-heading text-xl font-medium">
              Ainda não há clientes
            </h2>
            <p className="text-sm text-muted-foreground">
              O cliente é a base dos projetos e da cobrança do mês. Cadastre o primeiro para depois criar os projetos
              dele.
            </p>
          </div>
          <FormCliente primeiro onCadastrar={cadastrar} />
        </section>
      ) : (
        <>
          <FormCliente primeiro={false} onCadastrar={cadastrar} />
          <section aria-labelledby="lista-de-clientes" className="flex flex-col gap-4">
            <h2 id="lista-de-clientes" className="sr-only">
              Lista de clientes
            </h2>
            <p role="status" className="text-sm empty:hidden">
              {cadastrado && `Cliente ${cadastrado} cadastrado.`}
            </p>
            <ListaClientes clientes={clientes} />
          </section>
        </>
      )}
    </div>
  );
}

function FormCliente({ primeiro, onCadastrar }: { primeiro: boolean; onCadastrar: (nome: string) => string | null }) {
  const [nome, setNome] = useState("");
  const [repetido, setRepetido] = useState<string | null>(null);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpo = nome.trim().replace(/\s+/g, " ");
    if (!limpo) return;
    const existente = onCadastrar(limpo);
    setRepetido(existente);
    if (!existente) setNome("");
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-2" aria-label="Cadastrar cliente">
      <Label htmlFor="cliente-nome">Nome do cliente</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="cliente-nome"
          name="nome"
          autoComplete="off"
          placeholder="Como o cliente aparece na cobrança"
          required
          className="sm:max-w-sm"
          aria-invalid={repetido ? true : undefined}
          aria-describedby={repetido ? "cliente-repetido" : undefined}
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            setRepetido(null);
          }}
        />
        <Button type="submit" className="self-start">
          {primeiro ? "Cadastrar o primeiro cliente" : "Cadastrar cliente"}
        </Button>
      </div>
      {repetido && (
        <p id="cliente-repetido" role="alert" className="text-sm text-destructive">
          Já existe um cliente chamado {repetido}. Use outro nome ou confira se é o mesmo cliente.
        </p>
      )}
    </form>
  );
}

function ListaClientes({ clientes }: { clientes: Cliente[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Cliente</TableHead>
          <TableHead className="text-right">Cadastrado em</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {clientes.map((c) => (
          <TableRow key={c.id}>
            <TableCell className="font-medium whitespace-normal">{c.nome}</TableCell>
            <TableCell className="text-right font-mono tabular-nums text-muted-foreground">{c.cadastradoEm}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Mesmo nome = igual depois de ignorar maiúsculas, acentos e espaços a mais ("Ótica  visão clara" = "Ótica Visão Clara").
function mesmoNome(a: string, b: string): boolean {
  return normalizar(a) === normalizar(b);
}

function normalizar(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");
}

const formatoData = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

function hoje(): string {
  return formatoData.format(new Date());
}

export function ClientesCarregando() {
  return (
    <div className="flex max-w-3xl flex-col gap-8" aria-busy="true" aria-label="Carregando os clientes">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Clientes</h1>
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-full sm:w-96" />
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
