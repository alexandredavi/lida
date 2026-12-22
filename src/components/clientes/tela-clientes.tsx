"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  arquivarCliente as arquivarClienteNoServidor,
  cadastrarCliente,
  desarquivarCliente as desarquivarClienteNoServidor,
  type ResultadoCadastrarCliente,
} from "@/app/(app)/clientes/actions";
import {
  AvisoDeArquivo,
  avisoDoCliente,
  avisoDoClientePorContagem,
  ConfirmarArquivarCliente,
  useAcaoDeArquivo,
} from "@/components/projetos/arquivo";
import { MenuDaLinha } from "@/components/comum/menu-da-linha";
import { arquivarCliente, desarquivarCliente, estaAtivo, type Filtro, hoje, juntarNomes } from "@/components/projetos/simulacao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { chaveNomeCliente, normalizarNomeCliente } from "@/lib/domain/clientes";
import { dataCompleta } from "@/lib/formato";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";

type Acao = (anterior: ResultadoCadastrarCliente | null, formData: FormData) => Promise<ResultadoCadastrarCliente>;

// `clientes` e `projetos` chegam do servidor, ativos e arquivados (#17); só o gestor (`podeCadastrar`) recebe os
// arquivados e vê as abas e os menus. `simulado` (só com ?estado= fora da produção): o cadastro, o arquivo e as abas
// Ativos/Arquivados são em memória e não tocam o banco. Sem ele, tudo é server action e a lista vem do servidor.
export function TelaClientes({
  clientes,
  podeCadastrar,
  simulado = false,
  projetos = [],
  filtroInicial = "ativos",
}: {
  clientes: Cliente[];
  podeCadastrar: boolean;
  simulado?: boolean;
  // Os projetos, para dizer quais vão junto ao arquivar o cliente (AC-17.2) e quais foram com ele.
  projetos?: Projeto[];
  filtroInicial?: Filtro;
}) {
  const [simulados, setSimulados] = useState(clientes);
  const [projetosSimulados, setProjetosSimulados] = useState(projetos);
  const [alvo, setAlvo] = useState<Cliente | null>(null);
  const { aviso, erro: erroDoArquivo, pendente, setAviso, limpar, rodar } = useAcaoDeArquivo();
  const todos = simulado ? simulados : clientes;
  const todosProjetos = simulado ? projetosSimulados : projetos;
  const lista = todos.filter(estaAtivo);
  const arquivados = todos.filter((c) => !estaAtivo(c));
  const vazio = lista.length === 0;
  const comAbas = podeCadastrar && todos.length > 0;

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

  function confirmarArquivar() {
    if (!alvo) return;
    if (!simulado) {
      rodar(
        () => arquivarClienteNoServidor(alvo.id),
        (r: { nome: string; projetos: number }) => avisoDoClientePorContagem("arquivado", r.nome, r.projetos),
      );
      setAlvo(null);
      return;
    }
    const r = arquivarCliente(simulados, projetosSimulados, alvo.id, hoje());
    setSimulados(r.clientes);
    setProjetosSimulados(r.projetos);
    setAviso(avisoDoCliente("arquivado", alvo.nome, r.levados));
    setAlvo(null);
  }

  function desarquivar(cliente: Cliente) {
    if (!simulado) {
      rodar(
        () => desarquivarClienteNoServidor(cliente.id),
        (r: { nome: string; projetos: number }) => avisoDoClientePorContagem("desarquivado", r.nome, r.projetos),
      );
      return;
    }
    const r = desarquivarCliente(simulados, projetosSimulados, cliente.id);
    setSimulados(r.clientes);
    setProjetosSimulados(r.projetos);
    setAviso(avisoDoCliente("desarquivado", cliente.nome, r.trazidos));
  }

  const listaAtivos = vazio ? null : (
    <section aria-labelledby="lista-de-clientes" className="flex flex-col gap-4">
      <h2 id="lista-de-clientes" className="sr-only">
        Lista de clientes
      </h2>
      <ListaClientes
        clientes={lista}
        simulado={simulado}
        comMenu={podeCadastrar}
        aoArquivar={(c) => {
          limpar();
          setAlvo(c);
        }}
      />
    </section>
  );

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Clientes</h1>
        <p className="text-sm text-muted-foreground">
          {vazio ? (
            arquivados.length > 0 ? "Nenhum cliente ativo" : "Nenhum cliente cadastrado"
          ) : (
            <>
              <span className="tabular-nums">{lista.length}</span> {lista.length === 1 ? "cliente" : "clientes"}
              {simulado && " ativos"}
            </>
          )}
          {podeCadastrar && arquivados.length > 0 && (
            <>
              {" · "}
              <span className="tabular-nums">{arquivados.length}</span>{" "}
              {arquivados.length === 1 ? "arquivado" : "arquivados"}
            </>
          )}
        </p>
      </div>

      {todos.length === 0 ? (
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
      {podeCadastrar ? (
        <FormCliente primeiro={todos.length === 0} acao={simulado ? simularCadastro : cadastrarCliente} />
      ) : null}

      {podeCadastrar && <AvisoDeArquivo aviso={aviso} erro={erroDoArquivo} />}

      {comAbas ? (
        <Tabs defaultValue={filtroInicial}>
          <TabsList aria-label="Filtrar clientes">
            <TabsTrigger value="ativos">
              Ativos <span className="tabular-nums text-muted-foreground">{lista.length}</span>
            </TabsTrigger>
            <TabsTrigger value="arquivados">
              Arquivados <span className="tabular-nums text-muted-foreground">{arquivados.length}</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="ativos" className="pt-2">
            {listaAtivos ?? <p className="text-sm text-muted-foreground">Todos os clientes estão arquivados.</p>}
          </TabsContent>
          <TabsContent value="arquivados" className="pt-2">
            <ListaArquivados
              clientes={arquivados}
              projetos={todosProjetos}
              simulado={simulado}
              ocupado={pendente}
              aoDesarquivar={desarquivar}
            />
          </TabsContent>
        </Tabs>
      ) : (
        listaAtivos
      )}

      {podeCadastrar && (
        <ConfirmarArquivarCliente
          cliente={alvo}
          projetosAtivos={todosProjetos.filter((p) => p.clienteId === alvo?.id && estaAtivo(p))}
          onConfirmar={confirmarArquivar}
          onFechar={() => setAlvo(null)}
        />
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

function ListaClientes({
  clientes,
  simulado,
  comMenu,
  aoArquivar,
}: {
  clientes: Cliente[];
  simulado: boolean;
  comMenu: boolean;
  aoArquivar: (c: Cliente) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Cliente</TableHead>
          <TableHead className="text-right">Cadastrado em</TableHead>
          {comMenu && (
            <TableHead className="w-10">
              <span className="sr-only">Ações</span>
            </TableHead>
          )}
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
            {comMenu && (
              <TableCell className="text-right">
                <MenuDaLinha rotulo={`Ações de ${c.nome}`} acoes={[{ texto: "Arquivar cliente", aoEscolher: () => aoArquivar(c) }]} />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// AC-17.2 e AC-17.3: o filtro de arquivados mostra o cliente e os projetos que foram arquivados com ele.
function ListaArquivados({
  clientes,
  projetos,
  simulado,
  ocupado,
  aoDesarquivar,
}: {
  clientes: Cliente[];
  projetos: Projeto[];
  simulado: boolean;
  ocupado: boolean;
  aoDesarquivar: (c: Cliente) => void;
}) {
  if (clientes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum cliente arquivado. Arquive um cliente quando o contrato acabar: ele e os projetos dele saem das listas e
        o histórico fica.
      </p>
    );
  }
  return (
    <Table aria-label="Clientes arquivados">
      <TableHeader>
        <TableRow>
          <TableHead>Cliente</TableHead>
          <TableHead className="hidden w-28 text-right sm:table-cell">Arquivado em</TableHead>
          <TableHead className="w-28">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {clientes.map((c) => {
          const junto = projetos.filter((p) => p.clienteId === c.id && p.arquivadoComCliente).map((p) => p.nome);
          return (
            <TableRow key={c.id}>
              <TableCell className="whitespace-normal">
                <Link
                  href={`/clientes/${encodeURIComponent(c.id)}${simulado ? "?estado=padrao" : ""}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {c.nome}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {junto.length === 0 ? "Sem projetos ativos ao arquivar" : `Arquivado com ${juntarNomes(junto)}`}
                </p>
                <p className="text-xs text-muted-foreground sm:hidden">
                  em <span className="font-mono tabular-nums">{c.arquivadoEm}</span>
                </p>
              </TableCell>
              <TableCell className="hidden text-right font-mono tabular-nums text-muted-foreground sm:table-cell">
                {c.arquivadoEm}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={ocupado}
                  onClick={() => aoDesarquivar(c)}
                  aria-label={`Desarquivar ${c.nome}`}
                >
                  Desarquivar
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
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
