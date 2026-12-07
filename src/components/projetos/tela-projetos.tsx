"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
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
  // cliente null: projeto interno (sem cliente).
  const [cadastrado, setCadastrado] = useState<{ projeto: string; cliente: string | null } | null>(null);

  const vazio = projetos.length === 0;
  const semClientes = clientes.length === 0;
  const clientesEmOrdem = ordenarPorNome(clientes);
  const comProjetos = clientesEmOrdem.filter((c) => projetos.some((p) => p.clienteId === c.id));
  const semProjetos = clientesEmOrdem.filter((c) => !projetos.some((p) => p.clienteId === c.id));
  const internos = ordenarPorNome(projetos.filter((p) => p.clienteId === null));

  function cadastrar(cliente: Cliente | null, nome: string) {
    const novo: Projeto = { id: `p-${Date.now()}`, clienteId: cliente?.id ?? null, nome, cadastradoEm: hoje() };
    setProjetos((atual) => [...atual, novo]);
    setCadastrado({ projeto: nome, cliente: cliente?.nome ?? null });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Projetos</h1>
        <p className="text-sm text-muted-foreground">
          {vazio ? (
            "Nenhum projeto cadastrado"
          ) : (
            <ResumoDaContagem total={projetos.length} internos={internos.length} clientes={comProjetos.length} />
          )}
        </p>
      </div>

      {vazio && (
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-xl font-medium">Ainda não há projetos</h2>
          <p className="text-sm text-muted-foreground">
            O projeto é onde o time aponta as horas. Escolha o cliente, ou deixe sem cliente para um projeto interno, e
            dê um nome ao primeiro projeto.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <FormProjeto clientes={clientesEmOrdem} primeiro={vazio} onCadastrar={cadastrar} />
        <p role="status" className="text-sm empty:hidden">
          {cadastrado &&
            (cadastrado.cliente
              ? `Projeto ${cadastrado.projeto} cadastrado em ${cadastrado.cliente}.`
              : `Projeto ${cadastrado.projeto} cadastrado como projeto interno.`)}
        </p>
        {semClientes && (
          <p className="text-sm text-muted-foreground">
            Ainda não há clientes no Lida, então só dá para cadastrar projeto interno.{" "}
            <Link
              href={simulacao ? "/clientes?estado=vazio" : "/clientes"}
              className="text-foreground underline underline-offset-4"
            >
              Cadastrar um cliente
            </Link>
            .
          </p>
        )}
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
            {internos.length > 0 && (
              <TableBody aria-label="Projetos internos">
                <TableRow className="hover:bg-transparent">
                  <TableHead colSpan={2} scope="colgroup" className="h-auto pt-8 pb-2 whitespace-normal">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-heading text-xl font-medium">Projetos internos</h3>
                      <span className="shrink-0 text-sm font-normal text-muted-foreground tabular-nums">
                        {contarProjetos(internos.length)}
                      </span>
                    </div>
                  </TableHead>
                </TableRow>
                {internos.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium whitespace-normal">{p.nome}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                      {p.cadastradoEm}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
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

// "10 projetos em 5 clientes", "2 projetos internos" ou "12 projetos: 10 em 5 clientes e 2 internos".
function ResumoDaContagem({ total, internos, clientes }: { total: number; internos: number; clientes: number }) {
  const deClientes = total - internos;
  const nClientes = (
    <>
      <span className="tabular-nums">{clientes}</span> {clientes === 1 ? "cliente" : "clientes"}
    </>
  );
  if (internos === 0) {
    return (
      <>
        <span className="tabular-nums">{contarProjetos(total)}</span> em {nClientes}
      </>
    );
  }
  if (deClientes === 0) {
    return <span className="tabular-nums">{total === 1 ? "1 projeto interno" : `${total} projetos internos`}</span>;
  }
  return (
    <>
      <span className="tabular-nums">{contarProjetos(total)}</span>: <span className="tabular-nums">{deClientes}</span>{" "}
      em {nClientes} e <span className="tabular-nums">{internos}</span> {internos === 1 ? "interno" : "internos"}
    </>
  );
}

type Erros = { nome?: string };

// Valor da opção "Sem cliente": o Select começa sem escolha, que também vale como projeto interno.
const INTERNO = "interno";

function FormProjeto({
  clientes,
  primeiro,
  onCadastrar,
}: {
  clientes: Cliente[];
  primeiro: boolean;
  onCadastrar: (cliente: Cliente | null, nome: string) => void;
}) {
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const itens = [
    { value: INTERNO, label: "Sem cliente (projeto interno)" },
    ...clientes.map((c) => ({ value: c.id, label: c.nome })),
  ];

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpo = limparNome(nome);
    const cliente = clientes.find((c) => c.id === clienteId);
    setErros({ nome: limpo ? undefined : "Informe o nome do projeto." });
    if (!limpo) return;
    // AC-15.2: sem cliente escolhido, o projeto é interno.
    onCadastrar(cliente ?? null, limpo);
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
          onValueChange={(valor) => setClienteId(valor === INTERNO ? null : valor)}
        >
          <SelectTrigger id="projeto-cliente" className="w-full sm:max-w-sm">
            <SelectValue placeholder="Sem cliente (projeto interno)" />
          </SelectTrigger>
          <SelectContent>
            {itens.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
