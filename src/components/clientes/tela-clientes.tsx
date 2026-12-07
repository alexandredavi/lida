"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cadastrarCliente, type ResultadoCadastrarCliente } from "@/app/(app)/clientes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { chaveNomeCliente, normalizarNomeCliente } from "@/lib/domain/clientes";
import { dataCompleta } from "@/lib/formato";
import type { Cliente } from "@/lib/types/cliente";

type Acao = (anterior: ResultadoCadastrarCliente | null, formData: FormData) => Promise<ResultadoCadastrarCliente>;

// `simulado` (só com ?estado= fora da produção): o cadastro é em memória e não toca o banco.
// Sem ele, o cadastro é a server action e a lista vem do servidor.
export function TelaClientes({
  clientes,
  podeCadastrar,
  simulado = false,
}: {
  clientes: Cliente[];
  podeCadastrar: boolean;
  simulado?: boolean;
}) {
  const [simulados, setSimulados] = useState(clientes);
  const lista = simulado ? simulados : clientes;
  const vazio = lista.length === 0;

  const simularCadastro: Acao = async (_anterior, formData) => {
    const nome = normalizarNomeCliente(String(formData.get("nome") ?? ""));
    if (!nome) return { ok: false, motivo: "validacao", erro: "Informe o nome do cliente." };
    const repetido = simulados.find((c) => chaveNomeCliente(c.nome) === chaveNomeCliente(nome));
    if (repetido) {
      return {
        ok: false,
        motivo: "nome-repetido",
        erro: `Já existe um cliente chamado ${repetido.nome}. Use outro nome ou confira se é o mesmo cliente.`,
      };
    }
    const novo: Cliente = { id: `c-${Date.now()}`, nome, cadastradoEm: dataCompleta(new Date()) };
    setSimulados((atual) => [...atual, novo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")));
    return { ok: true, nome };
  };

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Clientes</h1>
        <p className="text-sm text-muted-foreground">
          {vazio ? (
            "Nenhum cliente cadastrado"
          ) : (
            <>
              <span className="tabular-nums">{lista.length}</span> {lista.length === 1 ? "cliente" : "clientes"}
            </>
          )}
        </p>
      </div>

      {vazio ? (
        <section aria-labelledby="sem-clientes" className="flex flex-col gap-1">
          <h2 id="sem-clientes" className="font-heading text-xl font-medium">
            Ainda não há clientes
          </h2>
          <p className="text-sm text-muted-foreground">
            O cliente é a base dos projetos e da cobrança do mês.
            {podeCadastrar
              ? " Cadastre o primeiro para depois criar os projetos dele."
              : " Peça a um gestor para cadastrar o primeiro."}
          </p>
        </section>
      ) : null}

      {/* O formulário fica no mesmo lugar da árvore ao passar de vazio para lista: a frase de sucesso sobrevive. */}
      {podeCadastrar ? <FormCliente primeiro={vazio} acao={simulado ? simularCadastro : cadastrarCliente} /> : null}

      {vazio ? null : (
        <section aria-labelledby="lista-de-clientes" className="flex flex-col gap-4">
          <h2 id="lista-de-clientes" className="sr-only">
            Lista de clientes
          </h2>
          <ListaClientes clientes={lista} simulado={simulado} />
        </section>
      )}
    </div>
  );
}

function FormCliente({ primeiro, acao }: { primeiro: boolean; acao: Acao }) {
  const [resultado, executar, enviando] = useActionState(acao, null);
  const [nome, setNome] = useState("");
  const [editadoDepoisDoErro, setEditadoDepoisDoErro] = useState(false);
  const [resultadoVisto, setResultadoVisto] = useState<typeof resultado>(null);

  // Quando a action responde: limpa o campo no sucesso e volta a mostrar o erro.
  if (resultado !== resultadoVisto) {
    setResultadoVisto(resultado);
    setEditadoDepoisDoErro(false);
    if (resultado?.ok) setNome("");
  }

  const erro = resultado && !resultado.ok && !editadoDepoisDoErro ? resultado : null;
  const repetido = erro?.motivo === "nome-repetido";

  return (
    <form action={executar} className="flex flex-col gap-2" aria-label="Cadastrar cliente">
      <Label htmlFor="cliente-nome">Nome do cliente</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="cliente-nome"
          name="nome"
          autoComplete="off"
          placeholder="Como o cliente aparece na cobrança"
          required
          disabled={enviando}
          className="sm:max-w-sm"
          aria-invalid={repetido ? true : undefined}
          aria-describedby={repetido ? "cliente-repetido" : undefined}
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            setEditadoDepoisDoErro(true);
          }}
        />
        <Button type="submit" disabled={enviando} className="self-start">
          {primeiro ? "Cadastrar o primeiro cliente" : "Cadastrar cliente"}
        </Button>
      </div>
      {erro && (
        <p id={repetido ? "cliente-repetido" : undefined} role="alert" className="text-sm text-destructive">
          {erro.erro}
        </p>
      )}
      <p role="status" className="text-sm empty:hidden">
        {resultado?.ok && `Cliente ${resultado.nome} cadastrado.`}
      </p>
    </form>
  );
}

function ListaClientes({ clientes, simulado }: { clientes: Cliente[]; simulado: boolean }) {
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
            <TableCell className="font-medium whitespace-normal">
              <Link
                href={`/clientes/${encodeURIComponent(c.id)}${simulado ? "?estado=padrao" : ""}`}
                className="underline-offset-4 hover:underline"
              >
                {c.nome}
              </Link>
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums text-muted-foreground">{c.cadastradoEm}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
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
