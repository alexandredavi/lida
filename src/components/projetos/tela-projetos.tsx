"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cadastrarProjeto, type ResultadoCadastrarProjeto } from "@/app/(app)/projetos/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { chaveNomeProjeto, normalizarNomeProjeto } from "@/lib/domain/projetos";
import { dataCompleta } from "@/lib/formato";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import { contarProjetos, linkDaSimulacao, ordenarPorNome, TabelaCarregando } from "./comum";

type Acao = (anterior: ResultadoCadastrarProjeto | null, formData: FormData) => Promise<ResultadoCadastrarProjeto>;

// `clientes` e `projetos` já chegam em ordem alfabética (do banco). `simulado` (só com ?estado= fora da
// produção): o cadastro é em memória e não toca o banco.
export function TelaProjetos({
  clientes,
  projetos: projetosDaPagina,
  podeCadastrar,
  simulado = false,
}: {
  clientes: Cliente[];
  projetos: Projeto[];
  podeCadastrar: boolean;
  simulado?: boolean;
}) {
  const [simulados, setSimulados] = useState(projetosDaPagina);
  const projetos = simulado ? simulados : projetosDaPagina;

  const vazio = projetos.length === 0;
  const semClientes = clientes.length === 0;
  const clientesEmOrdem = clientes;
  const comProjetos = clientesEmOrdem.filter((c) => projetos.some((p) => p.clienteId === c.id));
  const semProjetos = clientesEmOrdem.filter((c) => !projetos.some((p) => p.clienteId === c.id));
  const internos = projetos.filter((p) => p.clienteId === null);

  const simularCadastro: Acao = async (_anterior, formData) => {
    const nome = normalizarNomeProjeto(String(formData.get("nome") ?? ""));
    if (!nome) return { ok: false, motivo: "validacao", erro: "Informe o nome do projeto." };
    const clienteId = String(formData.get("clienteId") ?? "") || null;
    const dono = clientes.find((c) => c.id === clienteId) ?? null;
    const repetido = simulados.find(
      (p) => p.clienteId === (dono?.id ?? null) && chaveNomeProjeto(p.nome) === chaveNomeProjeto(nome),
    );
    if (repetido) {
      return {
        ok: false,
        motivo: "nome-repetido",
        erro: dono
          ? `Já existe um projeto chamado ${repetido.nome} em ${dono.nome}. Use outro nome.`
          : `Já existe um projeto interno chamado ${repetido.nome}. Use outro nome.`,
      };
    }
    const novo: Projeto = { id: `p-${Date.now()}`, clienteId: dono?.id ?? null, nome, cadastradoEm: dataCompleta(new Date()) };
    setSimulados((atual) => ordenarPorNome([...atual, novo]));
    return { ok: true, nome, clienteNome: dono?.nome ?? null };
  };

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
            O projeto é onde o time aponta as horas.{" "}
            {podeCadastrar
              ? "Escolha o cliente, ou deixe sem cliente para um projeto interno, e dê um nome ao primeiro projeto."
              : "Peça a um gestor para cadastrar o primeiro."}
          </p>
        </div>
      )}

      {/* O formulário fica no mesmo lugar da árvore ao passar de vazio para lista: a frase de sucesso sobrevive. */}
      {podeCadastrar && (
        <div className="flex flex-col gap-3">
          <FormProjeto
            clientes={clientesEmOrdem}
            primeiro={vazio}
            acao={simulado ? simularCadastro : cadastrarProjeto}
          />
          {semClientes && (
            <p className="text-sm text-muted-foreground">
              Ainda não há clientes no Lida, então só dá para cadastrar projeto interno.{" "}
              <Link
                href={simulado ? "/clientes?estado=vazio" : "/clientes"}
                className="text-foreground underline underline-offset-4"
              >
                Cadastrar um cliente
              </Link>
              .
            </p>
          )}
        </div>
      )}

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
              const doCliente = projetos.filter((p) => p.clienteId === cliente.id);
              return (
                <TableBody key={cliente.id} aria-label={`Projetos de ${cliente.nome}`}>
                  <TableRow className="hover:bg-transparent">
                    <TableHead colSpan={2} scope="colgroup" className="h-auto pt-8 pb-2 whitespace-normal">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-heading text-xl font-medium">
                          <Link
                            href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulado)}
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
                    href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulado)}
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

// Valor da opção "Sem cliente": o Select começa sem escolha, que também vale como projeto interno.
const INTERNO = "interno";

function FormProjeto({ clientes, primeiro, acao }: { clientes: Cliente[]; primeiro: boolean; acao: Acao }) {
  const [resultado, executar, enviando] = useActionState(acao, null);
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [editadoDepoisDoErro, setEditadoDepoisDoErro] = useState(false);
  const [resultadoVisto, setResultadoVisto] = useState<typeof resultado>(null);
  const itens = [
    { value: INTERNO, label: "Sem cliente (projeto interno)" },
    ...clientes.map((c) => ({ value: c.id, label: c.nome })),
  ];

  // Quando a action responde: no sucesso limpa o nome, mas o cliente continua escolhido (é comum cadastrar mais
  // de um projeto do mesmo cliente em seguida); no erro volta a mostrar a mensagem.
  if (resultado !== resultadoVisto) {
    setResultadoVisto(resultado);
    setEditadoDepoisDoErro(false);
    if (resultado?.ok) setNome("");
  }

  const erro = resultado && !resultado.ok && !editadoDepoisDoErro ? resultado : null;
  const erroNoNome = erro?.motivo === "validacao" || erro?.motivo === "nome-repetido";
  const erroNoCliente = erro?.motivo === "cliente-inexistente";
  const clienteDoErro = erroNoCliente ? "projeto-cliente-erro" : undefined;
  const nomeDoErro = erroNoNome ? "projeto-nome-erro" : undefined;

  return (
    <form action={executar} className="flex flex-col gap-4" aria-label="Cadastrar projeto">
      {/* AC-15.2: sem cliente escolhido, o campo vai vazio e o projeto é interno. */}
      <input type="hidden" name="clienteId" value={clienteId ?? ""} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="projeto-cliente">Cliente</Label>
        <Select
          items={itens}
          value={clienteId}
          onValueChange={(valor) => {
            setClienteId(valor === INTERNO ? null : valor);
            setEditadoDepoisDoErro(true);
          }}
          disabled={enviando}
        >
          <SelectTrigger
            id="projeto-cliente"
            className="w-full sm:max-w-sm"
            aria-invalid={erroNoCliente ? true : undefined}
            aria-describedby={clienteDoErro}
          >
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
        {erroNoCliente && (
          <p id={clienteDoErro} role="alert" className="text-sm text-destructive">
            {erro.erro}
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
            disabled={enviando}
            className="sm:max-w-sm"
            aria-invalid={erroNoNome ? true : undefined}
            aria-describedby={nomeDoErro}
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setEditadoDepoisDoErro(true);
            }}
          />
          <Button type="submit" disabled={enviando} className="self-start">
            {primeiro ? "Cadastrar o primeiro projeto" : "Cadastrar projeto"}
          </Button>
        </div>
        {erro && !erroNoCliente && (
          <p id={nomeDoErro} role="alert" className="text-sm text-destructive">
            {erro.erro}
          </p>
        )}
        <p role="status" className="text-sm empty:hidden">
          {resultado?.ok &&
            (resultado.clienteNome
              ? `Projeto ${resultado.nome} cadastrado em ${resultado.clienteNome}.`
              : `Projeto ${resultado.nome} cadastrado como projeto interno.`)}
        </p>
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
