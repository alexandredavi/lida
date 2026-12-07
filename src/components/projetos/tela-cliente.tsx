"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cadastrarProjeto, type ResultadoCadastrarProjeto } from "@/app/(app)/projetos/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { chaveNomeProjeto, normalizarNomeProjeto } from "@/lib/domain/projetos";
import { dataCompleta } from "@/lib/formato";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import { contarProjetos, linkDaSimulacao, ordenarPorNome, TabelaCarregando, TabelaProjetos } from "./comum";

type Acao = (anterior: ResultadoCadastrarProjeto | null, formData: FormData) => Promise<ResultadoCadastrarProjeto>;

// A página de um cliente, com os projetos dele (#15). O cliente é a própria página, então o formulário não o pede.
// `simulado` (só com ?estado= fora da produção): o cadastro é em memória e não toca o banco.
export function TelaCliente({
  cliente,
  projetos,
  podeCadastrar,
  simulado = false,
}: {
  cliente: Cliente;
  projetos: Projeto[];
  podeCadastrar: boolean;
  simulado?: boolean;
}) {
  const [simulados, setSimulados] = useState(projetos);
  const lista = simulado ? simulados : projetos;
  const vazio = lista.length === 0;

  const simularCadastro: Acao = async (_anterior, formData) => {
    const nome = normalizarNomeProjeto(String(formData.get("nome") ?? ""));
    if (!nome) return { ok: false, motivo: "validacao", erro: "Informe o nome do projeto." };
    const repetido = simulados.find((p) => chaveNomeProjeto(p.nome) === chaveNomeProjeto(nome));
    if (repetido) {
      return {
        ok: false,
        motivo: "nome-repetido",
        erro: `Já existe um projeto chamado ${repetido.nome} em ${cliente.nome}. Use outro nome.`,
      };
    }
    const novo: Projeto = { id: `p-${Date.now()}`, clienteId: cliente.id, nome, cadastradoEm: dataCompleta(new Date()) };
    setSimulados((atual) => ordenarPorNome([...atual, novo]));
    return { ok: true, nome, clienteNome: cliente.nome };
  };

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <nav aria-label="Caminho">
          <Link
            href={linkDaSimulacao("/clientes", simulado)}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Clientes
          </Link>
        </nav>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{cliente.nome}</h1>
        <p className="text-sm text-muted-foreground">
          Cliente desde <span className="font-mono tabular-nums">{cliente.cadastradoEm}</span> ·{" "}
          <span className="tabular-nums">{vazio ? "nenhum projeto" : contarProjetos(lista.length)}</span>
        </p>
      </div>

      <section aria-labelledby="projetos-do-cliente" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="projetos-do-cliente" className="font-heading text-xl font-medium">
            {vazio ? `${cliente.nome} ainda não tem projetos` : "Projetos"}
          </h2>
          {vazio && (
            <p className="text-sm text-muted-foreground">
              {podeCadastrar
                ? "Cadastre o primeiro projeto para o time poder apontar horas nele."
                : "Peça a um gestor para cadastrar o primeiro projeto."}
            </p>
          )}
        </div>

        {/* O formulário fica no mesmo lugar da árvore ao passar de vazio para lista: a frase de sucesso sobrevive. */}
        {podeCadastrar ? (
          <FormProjetoDoCliente clienteId={cliente.id} primeiro={vazio} acao={simulado ? simularCadastro : cadastrarProjeto} />
        ) : null}

        {!vazio && <TabelaProjetos projetos={lista} rotulo={`Projetos de ${cliente.nome}`} />}
      </section>
    </div>
  );
}

function FormProjetoDoCliente({ clienteId, primeiro, acao }: { clienteId: string; primeiro: boolean; acao: Acao }) {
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
  const invalido = erro?.motivo === "validacao" || erro?.motivo === "nome-repetido";

  return (
    <form action={executar} className="flex flex-col gap-2" aria-label="Cadastrar projeto">
      <input type="hidden" name="clienteId" value={clienteId} />
      <Label htmlFor="projeto-nome">Nome do projeto</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="projeto-nome"
          name="nome"
          autoComplete="off"
          placeholder="Como o projeto aparece no apontamento"
          disabled={enviando}
          className="sm:max-w-sm"
          aria-invalid={invalido ? true : undefined}
          aria-describedby={invalido ? "projeto-nome-erro" : undefined}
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
      {erro && (
        <p id={invalido ? "projeto-nome-erro" : undefined} role="alert" className="text-sm text-destructive">
          {erro.erro}
        </p>
      )}
      <p role="status" className="text-sm empty:hidden">
        {resultado?.ok && `Projeto ${resultado.nome} cadastrado.`}
      </p>
    </form>
  );
}

export function ClienteCarregando() {
  return (
    <div className="flex max-w-3xl flex-col gap-8" aria-busy="true" aria-label="Carregando o cliente">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-full sm:w-96" />
      </div>
      <TabelaCarregando />
    </div>
  );
}
