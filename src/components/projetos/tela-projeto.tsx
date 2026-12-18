"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  alocarPessoa,
  removerAlocacao,
  type ResultadoAlocar,
  type ResultadoRemover,
} from "@/app/(app)/projetos/[id]/actions";
import {
  arquivarProjeto as arquivarProjetoNoServidor,
  desarquivarProjeto as desarquivarProjetoNoServidor,
} from "@/app/(app)/projetos/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Papel } from "@/lib/types/acesso";
import type { OpcaoDePessoa, PessoaDoProjeto } from "@/lib/types/alocacao";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import type { TipoDeValor, ValorHora } from "@/lib/types/valor-hora";
import { valorEmVigor, valorProgramado } from "@/lib/domain/valores-hora";
import { dataDoIso, reais } from "@/lib/formato";
import { useAcaoDeArquivo } from "./arquivo";
import { linkDaSimulacao, TabelaCarregando } from "./comum";
import { arquivarProjeto, desarquivarProjeto, hoje } from "./simulacao";

const PAPEL: Record<Papel, string> = { gestor: "Gestor", profissional: "Profissional" };

type AcaoAlocar = (anterior: ResultadoAlocar | null, formData: FormData) => Promise<ResultadoAlocar>;
type AcaoRemover = (anterior: ResultadoRemover | null, formData: FormData) => Promise<ResultadoRemover>;

function porNome<T extends { nome: string }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// A página de um projeto: quem atua nele (#16), o arquivo (#17) e o valor hora de cada pessoa (#18). `pessoas` e
// `opcoes` já chegam em ordem alfabética (do banco). Arquivado, o projeto fica só para leitura (#17); só o gestor
// (`podeAlocar`) arquiva e desarquiva. `valores` só chega para o gestor (AC-18.4): sem ele, a tabela não tem as
// colunas de valor. `simulado` (só com ?estado= fora da produção): alocar, remover e arquivar são em memória e não
// tocam o banco.
export function TelaProjeto({
  projeto: projetoInicial,
  cliente,
  pessoas: pessoasDaPagina,
  opcoes: opcoesDaPagina,
  podeAlocar,
  valores,
  hoje: diaDeHoje = "",
  simulado = false,
}: {
  projeto: Projeto;
  cliente: Pick<Cliente, "id" | "nome" | "arquivadoEm"> | null;
  pessoas: PessoaDoProjeto[];
  opcoes: OpcaoDePessoa[];
  podeAlocar: boolean;
  valores?: ValorHora[];
  // aaaa-mm-dd: o dia que decide qual valor está em vigor.
  hoje?: string;
  simulado?: boolean;
}) {
  const [projetoSim, setProjetoSim] = useState(projetoInicial);
  const [pessoasSim, setPessoasSim] = useState(pessoasDaPagina);
  const [opcoesSim, setOpcoesSim] = useState(opcoesDaPagina);
  const { aviso: avisoArquivo, erro: erroArquivo, pendente, setAviso: setAvisoArquivo, limpar, rodar } =
    useAcaoDeArquivo();

  const projeto = simulado ? projetoSim : projetoInicial;
  const arquivado = Boolean(projeto.arquivadoEm);
  // Projeto de cliente arquivado só volta com o cliente (desarquivarCliente traz os projetos arquivados com ele).
  const presoAoCliente = arquivado && Boolean(cliente?.arquivadoEm);
  const pessoas = simulado ? pessoasSim : pessoasDaPagina;
  const opcoes = simulado ? opcoesSim : opcoesDaPagina;
  const editavel = podeAlocar && !arquivado;
  // #18: as colunas de valor só existem para o gestor. Projeto interno não cobra de ninguém: só o valor pago.
  const comValores = podeAlocar && valores !== undefined;
  const tipos: TipoDeValor[] = cliente ? ["pago", "cobrado"] : ["pago"];
  const valoresDe = (pessoaId: string) => (valores ?? []).filter((v) => v.pessoaId === pessoaId);
  const faltas = (pessoaId: string) =>
    tipos.filter((tipo) => !valorEmVigor(valoresDe(pessoaId), tipo, diaDeHoje));
  const semValor = comValores ? pessoas.filter((p) => faltas(p.id).length > 0).length : 0;

  const simularAlocar: AcaoAlocar = async (_anterior, formData) => {
    const pessoaId = String(formData.get("pessoaId") ?? "");
    const escolhida = opcoesSim.find((o) => o.id === pessoaId);
    if (!escolhida) return { ok: false, motivo: "validacao", erro: "Escolha a pessoa que vai atuar no projeto." };
    setPessoasSim((atual) =>
      porNome([...atual, { id: escolhida.id, nome: escolhida.nome, papel: escolhida.papel, ativo: true, alocadaEm: hoje() }]),
    );
    setOpcoesSim((atual) => atual.filter((o) => o.id !== escolhida.id));
    return { ok: true, pessoaNome: escolhida.nome, projetoNome: projeto.nome };
  };

  const simularRemover: AcaoRemover = async (_anterior, formData) => {
    const removida = pessoasSim.find((p) => p.id === String(formData.get("pessoaId") ?? ""));
    if (!removida) return { ok: false, motivo: "nao-alocada", erro: "Essa pessoa já não está neste projeto." };
    setPessoasSim((atual) => atual.filter((p) => p.id !== removida.id));
    // Quem está inativo não volta às opções.
    if (removida.ativo) {
      setOpcoesSim((atual) => porNome([...atual, { id: removida.id, nome: removida.nome, papel: removida.papel }]));
    }
    return { ok: true, pessoaNome: removida.nome, projetoNome: projeto.nome };
  };

  const [resultadoAlocar, executarAlocar, alocando] = useActionState(simulado ? simularAlocar : alocarPessoa, null);
  const [resultadoRemover, executarRemover, removendo] = useActionState(simulado ? simularRemover : removerAlocacao, null);
  // Uma frase de status só, a da última ação (alocar, remover ou, na simulação, arquivar).
  const [vistos, setVistos] = useState<{ alocar: typeof resultadoAlocar; remover: typeof resultadoRemover }>({
    alocar: null,
    remover: null,
  });
  const [ultimo, setUltimo] = useState<"alocar" | "remover" | "arquivo" | null>(null);
  if (resultadoAlocar !== vistos.alocar || resultadoRemover !== vistos.remover) {
    setUltimo(resultadoAlocar !== vistos.alocar ? "alocar" : "remover");
    setVistos({ alocar: resultadoAlocar, remover: resultadoRemover });
  }

  function arquivar() {
    const frase = (nome: string) => `${nome} foi arquivado. Ele sai das escolhas de apontamento e continua nos relatórios.`;
    setUltimo("arquivo");
    if (!simulado) {
      rodar(() => arquivarProjetoNoServidor(projeto.id), (r: { nome: string }) => frase(r.nome));
      return;
    }
    limpar();
    setProjetoSim((p) => arquivarProjeto([p], p.id, hoje())[0]);
    setAvisoArquivo(frase(projeto.nome));
  }

  function desarquivar() {
    const frase = (nome: string) => `${nome} voltou para os projetos ativos.`;
    setUltimo("arquivo");
    if (!simulado) {
      rodar(() => desarquivarProjetoNoServidor(projeto.id), (r: { nome: string }) => frase(r.nome));
      return;
    }
    limpar();
    setProjetoSim((p) => desarquivarProjeto([p], p.id)[0]);
    setAvisoArquivo(frase(projeto.nome));
  }

  let aviso = "";
  if (ultimo === "arquivo") aviso = avisoArquivo;
  else if (ultimo === "alocar" && resultadoAlocar?.ok) {
    aviso = `${resultadoAlocar.pessoaNome} agora está em ${resultadoAlocar.projetoNome} e já pode apontar horas aqui.`;
  } else if (ultimo === "remover" && resultadoRemover?.ok) {
    aviso = `${resultadoRemover.pessoaNome} saiu de ${resultadoRemover.projetoNome}. As horas já apontadas continuam no histórico.`;
  }
  let erroRemover = ultimo === "remover" && resultadoRemover && !resultadoRemover.ok ? resultadoRemover.erro : "";
  if (ultimo === "arquivo") erroRemover = erroArquivo;

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <nav aria-label="Caminho" className="text-sm text-muted-foreground">
            <Link href={linkDaSimulacao("/projetos", simulado)} className="underline-offset-4 hover:underline">
              Projetos
            </Link>
            {cliente && (
              <>
                {" / "}
                <Link
                  href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulado)}
                  className="underline-offset-4 hover:underline"
                >
                  {cliente.nome}
                </Link>
              </>
            )}
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{projeto.nome}</h1>
            {arquivado && <Badge variant="secondary">Arquivado</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            {cliente ? cliente.nome : "Projeto interno"} · cadastrado em{" "}
            <span className="font-mono tabular-nums">{projeto.cadastradoEm}</span>
          </p>
        </div>
        {podeAlocar && !arquivado && (
          <Button variant="outline" onClick={arquivar} disabled={pendente} className="self-start sm:self-auto">
            Arquivar projeto
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p role="status" className="text-sm empty:hidden">
          {aviso}
        </p>
        {erroRemover && (
          <p role="alert" className="text-sm text-destructive">
            {erroRemover}
          </p>
        )}
      </div>

      {arquivado && (
        <Alert>
          <AlertTitle>
            Arquivado em <span className="font-mono tabular-nums">{projeto.arquivadoEm}</span>
            {presoAoCliente && cliente ? `, junto com ${cliente.nome}` : ""}
          </AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <p>
              Ninguém aponta horas aqui. As horas de antes continuam nos relatórios dos meses passados.
              {presoAoCliente && " Para trazer o projeto de volta, desarquive o cliente."}
            </p>
            {presoAoCliente && cliente ? (
              <Link
                href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, simulado)}
                className="text-foreground underline underline-offset-4"
              >
                Abrir {cliente.nome}
              </Link>
            ) : (
              podeAlocar && (
                <Button onClick={desarquivar} disabled={pendente}>
                  Desarquivar projeto
                </Button>
              )
            )}
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="pessoas-do-projeto" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="pessoas-do-projeto" className="font-heading text-xl font-medium">
            Pessoas no projeto
          </h2>
          <p className="text-sm text-muted-foreground">
            {pessoas.length === 0 ? (
              `Ninguém está alocado em ${projeto.nome} ainda.${editavel ? " Aloque quem vai apontar horas aqui." : ""}`
            ) : (
              <>
                <span className="tabular-nums">{pessoas.length}</span>{" "}
                {pessoas.length === 1 ? "pessoa aponta horas aqui" : "pessoas apontam horas aqui"}
                {semValor > 0 && (
                  <>
                    {" · "}
                    <span className="tabular-nums">{semValor}</span> sem valor hora. Clique no nome para definir; até
                    lá, o fechamento do mês mostra a pendência.
                  </>
                )}
              </>
            )}
          </p>
        </div>

        {editavel && (
          <FormAlocar
            projetoId={projeto.id}
            opcoes={opcoes}
            primeiro={pessoas.length === 0}
            resultado={resultadoAlocar}
            executar={executarAlocar}
            enviando={alocando}
          />
        )}

        {pessoas.length > 0 && (
          <Table aria-label={`Pessoas em ${projeto.nome}`}>
            <TableHeader>
              <TableRow>
                <TableHead>Pessoa</TableHead>
                {/* Com os valores (#18), o papel vai para baixo do nome e a data some no celular, para caber. */}
                <TableHead className={comValores ? "hidden" : "hidden sm:table-cell"}>Papel</TableHead>
                {comValores &&
                  tipos.map((tipo) => (
                    <TableHead key={tipo} className="hidden w-28 text-right sm:table-cell">
                      {tipo === "pago" ? "Pago/h" : "Cobrado/h"}
                    </TableHead>
                  ))}
                <TableHead className={comValores ? "hidden w-28 text-right sm:table-cell" : "w-28 text-right"}>
                  Alocada em
                </TableHead>
                {editavel && (
                  <TableHead className="w-24">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pessoas.map((pessoa) => {
                const falta = comValores ? faltas(pessoa.id) : [];
                return (
                <TableRow key={pessoa.id}>
                  <TableCell className="whitespace-normal">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {comValores ? (
                        <Link
                          href={linkDaSimulacao(
                            `/projetos/${encodeURIComponent(projeto.id)}/pessoas/${encodeURIComponent(pessoa.id)}`,
                            simulado,
                          )}
                          className={
                            pessoa.ativo
                              ? "underline-offset-4 hover:underline"
                              : "text-muted-foreground underline-offset-4 hover:underline"
                          }
                        >
                          {pessoa.nome}
                        </Link>
                      ) : (
                        <span className={pessoa.ativo ? undefined : "text-muted-foreground"}>{pessoa.nome}</span>
                      )}
                      {!pessoa.ativo && <Badge variant="secondary">Inativo</Badge>}
                      {/* AC-18.3: quem está alocado sem valor em vigor fica marcado. */}
                      {falta.length > 0 && (
                        <Badge variant="destructive">
                          {falta.length === tipos.length
                            ? "Sem valor hora"
                            : falta[0] === "pago"
                              ? "Sem valor pago"
                              : "Sem valor cobrado"}
                        </Badge>
                      )}
                    </p>
                    <p className={comValores ? "text-xs text-muted-foreground" : "text-xs text-muted-foreground sm:hidden"}>
                      {PAPEL[pessoa.papel]}
                    </p>
                    {/* No celular, os valores vão para baixo do nome: as colunas não cabem. */}
                    {comValores && (
                      <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground sm:hidden">
                        {tipos.map((tipo) => {
                          const v = valorEmVigor(valoresDe(pessoa.id), tipo, diaDeHoje);
                          return (
                            <span key={tipo} className="whitespace-nowrap">
                              {tipo === "pago" ? "Pago/h" : "Cobrado/h"}{" "}
                              <span className="font-mono tabular-nums text-foreground">
                                {v ? reais(v.centavos) : "—"}
                              </span>
                            </span>
                          );
                        })}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className={comValores ? "hidden" : "hidden sm:table-cell"}>{PAPEL[pessoa.papel]}</TableCell>
                  {comValores &&
                    tipos.map((tipo) => (
                      <CelulaDeValor
                        key={tipo}
                        emVigor={valorEmVigor(valoresDe(pessoa.id), tipo, diaDeHoje)}
                        programado={valorProgramado(valoresDe(pessoa.id), tipo, diaDeHoje)}
                      />
                    ))}
                  <TableCell
                    className={
                      comValores
                        ? "hidden text-right font-mono tabular-nums text-muted-foreground sm:table-cell"
                        : "text-right font-mono tabular-nums text-muted-foreground"
                    }
                  >
                    {pessoa.alocadaEm}
                  </TableCell>
                  {editavel && (
                    <TableCell className="text-right">
                      <form action={executarRemover} aria-label={`Remover ${pessoa.nome} do projeto`}>
                        <input type="hidden" name="projetoId" value={projeto.id} />
                        <input type="hidden" name="pessoaId" value={pessoa.id} />
                        <Button type="submit" variant="ghost" size="sm" disabled={removendo}>
                          Remover
                        </Button>
                      </form>
                    </TableCell>
                  )}
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}

// O valor por hora em vigor hoje, em mono e à direita; um reajuste já registrado aparece embaixo, menor (#19).
function CelulaDeValor({ emVigor, programado }: { emVigor: ValorHora | null; programado: ValorHora | null }) {
  return (
    <TableCell className="hidden text-right align-top sm:table-cell">
      {emVigor ? (
        <span className="font-mono tabular-nums">{reais(emVigor.centavos)}</span>
      ) : (
        <span className="text-muted-foreground">
          <span aria-hidden="true">—</span>
          <span className="sr-only">sem valor</span>
        </span>
      )}
      {programado && (
        <p className="text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">{reais(programado.centavos)}</span> em{" "}
          <span className="font-mono tabular-nums">{dataDoIso(programado.aPartirDe)}</span>
        </p>
      )}
    </TableCell>
  );
}

function FormAlocar({
  projetoId,
  opcoes,
  primeiro,
  resultado,
  executar,
  enviando,
}: {
  projetoId: string;
  opcoes: OpcaoDePessoa[];
  primeiro: boolean;
  resultado: ResultadoAlocar | null;
  executar: (formData: FormData) => void;
  enviando: boolean;
}) {
  const [pessoaId, setPessoaId] = useState<string | null>(null);
  const [editadoDepoisDoErro, setEditadoDepoisDoErro] = useState(false);
  const [resultadoVisto, setResultadoVisto] = useState<typeof resultado>(null);
  const itens = opcoes.map((o) => ({ value: o.id, label: o.nome }));
  const semOpcoes = opcoes.length === 0;
  // A pessoa escolhida pode ter acabado de ser alocada: só vale se ainda estiver entre as opções.
  const escolhida = opcoes.some((o) => o.id === pessoaId) ? pessoaId : null;

  // Quando a action responde: no sucesso limpa a escolha; no erro volta a mostrar a mensagem.
  if (resultado !== resultadoVisto) {
    setResultadoVisto(resultado);
    setEditadoDepoisDoErro(false);
    if (resultado?.ok) setPessoaId(null);
  }

  const erro = resultado && !resultado.ok && !editadoDepoisDoErro ? resultado : null;

  return (
    <form action={executar} aria-label="Alocar pessoa" className="flex flex-col gap-2">
      <input type="hidden" name="projetoId" value={projetoId} />
      <input type="hidden" name="pessoaId" value={escolhida ?? ""} />
      <Label htmlFor="alocar-pessoa">Pessoa</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select
          items={itens}
          value={escolhida}
          onValueChange={(valor) => {
            setPessoaId(valor);
            setEditadoDepoisDoErro(true);
          }}
          disabled={semOpcoes || enviando}
        >
          <SelectTrigger
            id="alocar-pessoa"
            className="w-full sm:max-w-sm"
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? "alocar-pessoa-erro" : "alocar-pessoa-ajuda"}
          >
            <SelectValue placeholder={semOpcoes ? "Ninguém disponível" : "Escolha quem vai apontar horas aqui"} />
          </SelectTrigger>
          <SelectContent>
            {itens.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" disabled={semOpcoes || enviando} className="self-start">
          {primeiro ? "Alocar a primeira pessoa" : "Alocar no projeto"}
        </Button>
      </div>
      {erro && (
        <p id="alocar-pessoa-erro" role="alert" className="text-sm text-destructive">
          {erro.erro}
        </p>
      )}
      <p id="alocar-pessoa-ajuda" className="text-sm text-muted-foreground">
        {semOpcoes
          ? "Todas as pessoas ativas do time já estão neste projeto."
          : "Só aparecem pessoas ativas. Quem está inativo ou ainda não aceitou o convite fica de fora."}
      </p>
    </form>
  );
}

export function ProjetoCarregando() {
  return (
    <div className="flex max-w-3xl flex-col gap-8" aria-busy="true" aria-label="Carregando o projeto">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-8 w-full sm:w-96" />
      </div>
      <TabelaCarregando />
    </div>
  );
}
