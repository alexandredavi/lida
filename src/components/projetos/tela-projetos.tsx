"use client";

import Link from "next/link";
import { type ReactNode, useActionState, useState } from "react";
import {
  arquivarProjeto as arquivarProjetoNoServidor,
  cadastrarProjeto,
  desarquivarProjeto as desarquivarProjetoNoServidor,
  type ResultadoCadastrarProjeto,
} from "@/app/(app)/projetos/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { chaveNomeProjeto, normalizarNomeProjeto } from "@/lib/domain/projetos";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import { MenuDaLinha } from "@/components/comum/menu-da-linha";
import { AvisoDeArquivo, useAcaoDeArquivo } from "./arquivo";
import { contarProjetos, linkDaSimulacao, ordenarPorNome, TabelaCarregando } from "./comum";
import { arquivarProjeto, desarquivarProjeto, estaAtivo, type Filtro, hoje, idSimulado } from "./simulacao";

type Acao = (anterior: ResultadoCadastrarProjeto | null, formData: FormData) => Promise<ResultadoCadastrarProjeto>;

// `clientes` e `projetos` já chegam em ordem alfabética (do banco), ativos e arquivados (#17); só o gestor
// (`podeCadastrar`) recebe os arquivados e vê as abas e os menus. `simulado` (só com ?estado= fora da produção): o
// cadastro, o arquivo e as abas são em memória e não tocam o banco.
export function TelaProjetos({
  clientes,
  projetos: projetosDaPagina,
  podeCadastrar,
  simulado = false,
  filtroInicial = "ativos",
}: {
  clientes: Cliente[];
  projetos: Projeto[];
  podeCadastrar: boolean;
  simulado?: boolean;
  filtroInicial?: Filtro;
}) {
  const [simulados, setSimulados] = useState(projetosDaPagina);
  const { aviso, erro: erroDoArquivo, pendente, setAviso, limpar, rodar } = useAcaoDeArquivo();
  const todos = simulado ? simulados : projetosDaPagina;
  // #17: arquivados saem da lista principal e das escolhas do cadastro.
  const projetos = todos.filter(estaAtivo);
  const arquivados = todos.filter((p) => !estaAtivo(p));
  const clientesAtivos = clientes.filter(estaAtivo);

  const vazio = projetos.length === 0;
  const semClientes = clientesAtivos.length === 0;
  const comProjetos = clientesAtivos.filter((c) => projetos.some((p) => p.clienteId === c.id));
  const semProjetos = clientesAtivos.filter((c) => !projetos.some((p) => p.clienteId === c.id));
  const internos = projetos.filter((p) => p.clienteId === null);
  const comAbas = podeCadastrar && todos.length > 0;

  const simularCadastro: Acao = async (_anterior, formData) => {
    const nome = normalizarNomeProjeto(String(formData.get("nome") ?? ""));
    if (!nome) return { ok: false, motivo: "validacao", erro: "Informe o nome do projeto." };
    const clienteId = String(formData.get("clienteId") ?? "") || null;
    const dono = clientesAtivos.find((c) => c.id === clienteId) ?? null;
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
    const novo: Projeto = { id: idSimulado("p"), clienteId: dono?.id ?? null, nome, cadastradoEm: hoje() };
    setSimulados((atual) => ordenarPorNome([...atual, novo]));
    return { ok: true, nome, clienteNome: dono?.nome ?? null };
  };

  function arquivar(projeto: Projeto) {
    const frase = (nome: string) => `${nome} foi arquivado. Ele sai das escolhas de apontamento e continua nos relatórios.`;
    if (!simulado) {
      rodar(() => arquivarProjetoNoServidor(projeto.id), (r: { nome: string }) => frase(r.nome));
      return;
    }
    limpar();
    setSimulados((atual) => arquivarProjeto(atual, projeto.id, hoje()));
    setAviso(frase(projeto.nome));
  }

  function desarquivar(projeto: Projeto) {
    const frase = (nome: string) => `${nome} voltou para os projetos ativos.`;
    if (!simulado) {
      rodar(() => desarquivarProjetoNoServidor(projeto.id), (r: { nome: string }) => frase(r.nome));
      return;
    }
    limpar();
    setSimulados((atual) => desarquivarProjeto(atual, projeto.id));
    setAviso(frase(projeto.nome));
  }

  const listaAtivos = vazio ? null : (
    <section aria-labelledby="projetos-por-cliente" className="flex flex-col gap-6">
      <h2 id="projetos-por-cliente" className="sr-only">
        Projetos por cliente
      </h2>
      <TabelaPorCliente
        clientes={comProjetos}
        projetos={projetos}
        internos={internos}
        simulado={simulado}
        comMenu={podeCadastrar}
        aoArquivar={arquivar}
      />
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
  );

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Projetos</h1>
        <p className="text-sm text-muted-foreground">
          {vazio ? (
            arquivados.length > 0 ? "Nenhum projeto ativo" : "Nenhum projeto cadastrado"
          ) : (
            <ResumoDaContagem total={projetos.length} internos={internos.length} clientes={comProjetos.length} />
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

      {todos.length === 0 && (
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
            clientes={clientesAtivos}
            primeiro={todos.length === 0}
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

      {podeCadastrar && <AvisoDeArquivo aviso={aviso} erro={erroDoArquivo} />}

      {comAbas ? (
        <Tabs defaultValue={filtroInicial}>
          <TabsList aria-label="Filtrar projetos">
            <TabsTrigger value="ativos">
              Ativos <span className="tabular-nums text-muted-foreground">{projetos.length}</span>
            </TabsTrigger>
            <TabsTrigger value="arquivados">
              Arquivados <span className="tabular-nums text-muted-foreground">{arquivados.length}</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="ativos" className="pt-2">
            {listaAtivos ?? (
              <p className="text-sm text-muted-foreground">Todos os projetos estão arquivados.</p>
            )}
          </TabsContent>
          <TabsContent value="arquivados" className="pt-2">
            <ListaArquivados
              projetos={arquivados}
              clientes={clientes}
              simulado={simulado}
              ocupado={pendente}
              aoDesarquivar={desarquivar}
            />
          </TabsContent>
        </Tabs>
      ) : (
        listaAtivos
      )}
    </div>
  );
}

// Um livro-caixa só: o cabeçalho das colunas uma vez e uma linha de seção por cliente. Na simulação, o nome leva à
// página do projeto (#16) e, na simulação, cada linha tem o menu com "Arquivar projeto" (#17).
function TabelaPorCliente({
  clientes,
  projetos,
  internos,
  simulado,
  comMenu,
  aoArquivar,
}: {
  clientes: Cliente[];
  projetos: Projeto[];
  internos: Projeto[];
  simulado: boolean;
  comMenu: boolean;
  aoArquivar: (p: Projeto) => void;
}) {
  const colunas = comMenu ? 3 : 2;
  const secao = (id: string, titulo: ReactNode, lista: Projeto[], rotulo: string) => (
    <TableBody key={id} aria-label={rotulo}>
      <TableRow className="hover:bg-transparent">
        <TableHead colSpan={colunas} scope="colgroup" className="h-auto pt-8 pb-2 whitespace-normal">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-heading text-xl font-medium">{titulo}</h3>
            {/* Com a coluna do menu (gestor), a contagem fica alinhada com a coluna das datas. */}
            <span
              className={
                comMenu
                  ? "mr-10 shrink-0 text-sm font-normal text-muted-foreground tabular-nums"
                  : "shrink-0 text-sm font-normal text-muted-foreground tabular-nums"
              }
            >
              {contarProjetos(lista.length)}
            </span>
          </div>
        </TableHead>
      </TableRow>
      {lista.map((p) => (
        <TableRow key={p.id}>
          <TableCell className="font-medium whitespace-normal">
            <Link
              href={linkDaSimulacao(`/projetos/${encodeURIComponent(p.id)}`, simulado)}
              className="underline-offset-4 hover:underline"
            >
              {p.nome}
            </Link>
          </TableCell>
          <TableCell className="text-right font-mono tabular-nums text-muted-foreground">{p.cadastradoEm}</TableCell>
          {comMenu && (
            <TableCell className="text-right">
              <MenuDaLinha rotulo={`Ações de ${p.nome}`} acoes={[{ texto: "Arquivar projeto", aoEscolher: () => aoArquivar(p) }]} />
            </TableCell>
          )}
        </TableRow>
      ))}
    </TableBody>
  );

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Projeto</TableHead>
          <TableHead className="w-32 text-right">Cadastrado em</TableHead>
          {comMenu && (
            <TableHead className="w-10">
              <span className="sr-only">Ações</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      {clientes.map((cliente) =>
        secao(
          cliente.id,
          <Link
            href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulado)}
            className="underline-offset-4 hover:underline"
          >
            {cliente.nome}
          </Link>,
          projetos.filter((p) => p.clienteId === cliente.id),
          `Projetos de ${cliente.nome}`,
        ),
      )}
      {internos.length > 0 && secao("internos", "Projetos internos", internos, "Projetos internos")}
    </Table>
  );
}

// AC-17.1 e AC-17.3: o filtro de arquivados, com o caminho de volta. Projeto arquivado com o cliente só volta
// com ele, então a linha leva ao cliente em vez de desarquivar.
function ListaArquivados({
  projetos,
  clientes,
  simulado,
  ocupado,
  aoDesarquivar,
}: {
  projetos: Projeto[];
  clientes: Cliente[];
  simulado: boolean;
  ocupado: boolean;
  aoDesarquivar: (p: Projeto) => void;
}) {
  if (projetos.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum projeto arquivado. Arquive um projeto quando ele terminar: ele sai das escolhas de apontamento e o
        histórico fica.
      </p>
    );
  }
  return (
    <Table aria-label="Projetos arquivados">
      <TableHeader>
        <TableRow>
          <TableHead>Projeto</TableHead>
          <TableHead className="hidden w-28 text-right sm:table-cell">Arquivado em</TableHead>
          <TableHead className="w-28">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ordenarPorNome(projetos).map((p) => {
          const cliente = clientes.find((c) => c.id === p.clienteId) ?? null;
          const comCliente = Boolean(cliente?.arquivadoEm);
          return (
            <TableRow key={p.id}>
              <TableCell className="whitespace-normal">
                <Link
                  href={linkDaSimulacao(`/projetos/${encodeURIComponent(p.id)}`, simulado)}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {p.nome}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {cliente ? cliente.nome : "Projeto interno"}
                  {comCliente && " · arquivado com o cliente"}
                </p>
                <p className="text-xs text-muted-foreground sm:hidden">
                  em <span className="font-mono tabular-nums">{p.arquivadoEm}</span>
                </p>
              </TableCell>
              <TableCell className="hidden text-right font-mono tabular-nums text-muted-foreground sm:table-cell">
                {p.arquivadoEm}
              </TableCell>
              <TableCell className="text-right">
                {comCliente && cliente ? (
                  <Link
                    href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulado)}
                    className="text-sm underline underline-offset-4"
                  >
                    Ver cliente
                  </Link>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={ocupado}
                    onClick={() => aoDesarquivar(p)}
                    aria-label={`Desarquivar ${p.nome}`}
                  >
                    Desarquivar
                  </Button>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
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
  const erroNoCliente = erro?.motivo === "cliente-inexistente" || erro?.motivo === "cliente-arquivado";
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
