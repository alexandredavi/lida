"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  arquivarCliente as arquivarClienteNoServidor,
  desarquivarCliente as desarquivarClienteNoServidor,
} from "@/app/(app)/clientes/actions";
import { cadastrarProjeto, type ResultadoCadastrarProjeto } from "@/app/(app)/projetos/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { chaveNomeProjeto, normalizarNomeProjeto } from "@/lib/domain/projetos";
import { dataCompleta } from "@/lib/formato";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import {
  AvisoDeArquivo,
  avisoDoCliente,
  avisoDoClientePorContagem,
  ConfirmarArquivarCliente,
  useAcaoDeArquivo,
} from "./arquivo";
import { contarProjetos, linkDaSimulacao, ordenarPorNome, TabelaCarregando, TabelaProjetos } from "./comum";
import { arquivarCliente, desarquivarCliente, estaAtivo, hoje } from "./simulacao";

type Acao = (anterior: ResultadoCadastrarProjeto | null, formData: FormData) => Promise<ResultadoCadastrarProjeto>;

// A página de um cliente, com os projetos dele (#15). O cliente é a própria página, então o formulário não o pede.
// #17: só o gestor (`podeCadastrar`) arquiva e desarquiva; o profissional não vê arquivados. `simulado` (só com
// ?estado= fora da produção): o cadastro e o arquivo são em memória e não tocam o banco.
export function TelaCliente({
  cliente: clienteDaPagina,
  projetos,
  podeCadastrar,
  simulado = false,
}: {
  cliente: Cliente;
  projetos: Projeto[];
  podeCadastrar: boolean;
  simulado?: boolean;
}) {
  const [clienteSimulado, setClienteSimulado] = useState(clienteDaPagina);
  const [simulados, setSimulados] = useState(projetos);
  const [pedindoArquivar, setPedindoArquivar] = useState(false);
  const { aviso, erro: erroDoArquivo, pendente, setAviso, limpar, rodar } = useAcaoDeArquivo();
  const cliente = simulado ? clienteSimulado : clienteDaPagina;
  const todos = simulado ? simulados : projetos;
  const arquivado = Boolean(cliente.arquivadoEm);
  // Cliente arquivado: a lista mostra os projetos que foram arquivados com ele. Ativo: só os projetos ativos.
  const lista = arquivado ? todos.filter((p) => p.arquivadoComCliente) : todos.filter(estaAtivo);
  const arquivadosAntes = arquivado ? [] : todos.filter((p) => !estaAtivo(p));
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

  function confirmarArquivar() {
    setPedindoArquivar(false);
    if (!simulado) {
      rodar(
        () => arquivarClienteNoServidor(cliente.id),
        (r: { nome: string; projetos: number }) => avisoDoClientePorContagem("arquivado", r.nome, r.projetos),
      );
      return;
    }
    const r = arquivarCliente([clienteSimulado], simulados, cliente.id, hoje());
    setClienteSimulado(r.clientes[0]);
    setSimulados(r.projetos);
    setAviso(avisoDoCliente("arquivado", cliente.nome, r.levados));
  }

  function desarquivar() {
    if (!simulado) {
      rodar(
        () => desarquivarClienteNoServidor(cliente.id),
        (r: { nome: string; projetos: number }) => avisoDoClientePorContagem("desarquivado", r.nome, r.projetos),
      );
      return;
    }
    const r = desarquivarCliente([clienteSimulado], simulados, cliente.id);
    setClienteSimulado(r.clientes[0]);
    setSimulados(r.projetos);
    setAviso(avisoDoCliente("desarquivado", cliente.nome, r.trazidos));
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <nav aria-label="Caminho">
            <Link
              href={linkDaSimulacao("/clientes", simulado)}
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              Clientes
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{cliente.nome}</h1>
            {arquivado && <Badge variant="secondary">Arquivado</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            Cliente desde <span className="font-mono tabular-nums">{cliente.cadastradoEm}</span> ·{" "}
            <span className="tabular-nums">{vazio ? "nenhum projeto" : contarProjetos(lista.length)}</span>
          </p>
        </div>
        {podeCadastrar && !arquivado && (
          <Button
            variant="outline"
            onClick={() => {
              limpar();
              setPedindoArquivar(true);
            }}
            className="self-start sm:self-auto"
          >
            Arquivar cliente
          </Button>
        )}
      </div>

      {podeCadastrar && <AvisoDeArquivo aviso={aviso} erro={erroDoArquivo} />}

      {arquivado && (
        <Alert>
          <AlertTitle>
            Arquivado em <span className="font-mono tabular-nums">{cliente.arquivadoEm}</span>
          </AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <p>
              {cliente.nome} e os projetos dele não aparecem nas escolhas de apontamento. As horas de antes continuam
              nos relatórios dos meses passados.
            </p>
            {podeCadastrar && (
              <Button onClick={desarquivar} disabled={pendente}>
                Desarquivar cliente
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="projetos-do-cliente" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="projetos-do-cliente" className="font-heading text-xl font-medium">
            {vazio ? `${cliente.nome} ainda não tem projetos` : arquivado ? "Projetos arquivados com o cliente" : "Projetos"}
          </h2>
          {vazio && !arquivado && (
            <p className="text-sm text-muted-foreground">
              {podeCadastrar
                ? "Cadastre o primeiro projeto para o time poder apontar horas nele."
                : "Peça a um gestor para cadastrar o primeiro projeto."}
            </p>
          )}
        </div>

        {/* O formulário fica no mesmo lugar da árvore ao passar de vazio para lista: a frase de sucesso sobrevive. */}
        {podeCadastrar && !arquivado ? (
          <FormProjetoDoCliente clienteId={cliente.id} primeiro={vazio} acao={simulado ? simularCadastro : cadastrarProjeto} />
        ) : null}

        {!vazio && <TabelaProjetos projetos={lista} rotulo={`Projetos de ${cliente.nome}`} simulado={simulado} />}

        {arquivadosAntes.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Arquivados:{" "}
            {arquivadosAntes.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ", "}
                <Link
                  href={linkDaSimulacao(`/projetos/${encodeURIComponent(p.id)}`, simulado)}
                  className="text-foreground underline underline-offset-4"
                >
                  {p.nome}
                </Link>{" "}
                em <span className="font-mono tabular-nums">{p.arquivadoEm}</span>
              </span>
            ))}
            .
          </p>
        )}
      </section>

      {podeCadastrar && (
        <ConfirmarArquivarCliente
          cliente={pedindoArquivar ? cliente : null}
          projetosAtivos={todos.filter(estaAtivo)}
          onConfirmar={confirmarArquivar}
          onFechar={() => setPedindoArquivar(false)}
        />
      )}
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
