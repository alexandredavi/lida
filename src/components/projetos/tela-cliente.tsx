"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import {
  contarProjetos,
  hoje,
  limparNome,
  linkDaSimulacao,
  ordenarPorNome,
  TabelaCarregando,
  TabelaProjetos,
} from "./comum";

// A página de um cliente, com os projetos dele (#15). Protótipo: o cadastro é em memória.
// O cliente é a própria página, então o formulário não pede o cliente.
export function TelaCliente({
  cliente,
  projetosIniciais,
  simulacao,
}: {
  cliente: Cliente;
  projetosIniciais: Projeto[];
  simulacao: boolean;
}) {
  const [projetos, setProjetos] = useState(projetosIniciais);
  const [cadastrado, setCadastrado] = useState<string | null>(null);
  const vazio = projetos.length === 0;

  function cadastrar(nome: string) {
    const novo: Projeto = { id: `p-${Date.now()}`, clienteId: cliente.id, nome, cadastradoEm: hoje() };
    setProjetos((atual) => [...atual, novo]);
    setCadastrado(nome);
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <nav aria-label="Caminho">
          <Link
            href={linkDaSimulacao("/clientes", simulacao)}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Clientes
          </Link>
        </nav>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{cliente.nome}</h1>
        <p className="text-sm text-muted-foreground">
          Cliente desde <span className="font-mono tabular-nums">{cliente.cadastradoEm}</span> ·{" "}
          <span className="tabular-nums">{vazio ? "nenhum projeto" : contarProjetos(projetos.length)}</span>
        </p>
      </div>

      <section aria-labelledby="projetos-do-cliente" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="projetos-do-cliente" className="font-heading text-xl font-medium">
            {vazio ? `${cliente.nome} ainda não tem projetos` : "Projetos"}
          </h2>
          {vazio && (
            <p className="text-sm text-muted-foreground">
              Cadastre o primeiro projeto para o time poder apontar horas nele.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <FormProjetoDoCliente primeiro={vazio} onCadastrar={cadastrar} />
          <p role="status" className="text-sm empty:hidden">
            {cadastrado && `Projeto ${cadastrado} cadastrado.`}
          </p>
        </div>

        {!vazio && <TabelaProjetos projetos={ordenarPorNome(projetos)} rotulo={`Projetos de ${cliente.nome}`} />}
      </section>
    </div>
  );
}

function FormProjetoDoCliente({ primeiro, onCadastrar }: { primeiro: boolean; onCadastrar: (nome: string) => void }) {
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpo = limparNome(nome);
    if (!limpo) {
      setErro("Informe o nome do projeto.");
      return;
    }
    onCadastrar(limpo);
    setNome("");
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-2" aria-label="Cadastrar projeto">
      <Label htmlFor="projeto-nome">Nome do projeto</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="projeto-nome"
          name="nome"
          autoComplete="off"
          placeholder="Como o projeto aparece no apontamento"
          className="sm:max-w-sm"
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "projeto-nome-erro" : undefined}
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            setErro(null);
          }}
        />
        <Button type="submit" className="self-start">
          {primeiro ? "Cadastrar o primeiro projeto" : "Cadastrar projeto"}
        </Button>
      </div>
      {erro && (
        <p id="projeto-nome-erro" role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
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
