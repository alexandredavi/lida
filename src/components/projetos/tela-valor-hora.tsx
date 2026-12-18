"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  type CampoDoRegistro,
  registrarValorHora,
  type ResultadoRegistrarValor,
} from "@/app/(app)/projetos/[id]/pessoas/[pessoaId]/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dataDoIso, reais } from "@/lib/formato";
import type { PessoaDoProjeto } from "@/lib/types/alocacao";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import type { PeriodoDeValor, TipoDeValor, ValorHora } from "@/lib/types/valor-hora";
import { montarHistorico, valorEmVigor, valorProgramado } from "@/lib/domain/valores-hora";
import { linkDaSimulacao, TabelaCarregando } from "./comum";
import { avisoDoRegistro, registrarValores } from "./valores";

const TITULO: Record<TipoDeValor, string> = { pago: "Valor pago", cobrado: "Valor cobrado" };

type AcaoRegistrar = (anterior: ResultadoRegistrarValor | null, formData: FormData) => Promise<ResultadoRegistrarValor>;

// O valor hora de uma pessoa num projeto (#18 e #19): o que vale hoje, o registro de um valor novo a partir de uma
// data e o histórico. Só o gestor chega aqui (AC-18.4). `valores` são os desta pessoa neste projeto, vindos do banco.
// `simulado` (só com ?estado= fora da produção): registrar é em memória e não toca o banco. Projeto interno não cobra
// de ninguém, então só tem o valor pago.
export function TelaValorHora({
  projeto,
  cliente,
  pessoa,
  valores: valoresDaPagina,
  hoje,
  simulado = false,
}: {
  projeto: Projeto;
  cliente: Pick<Cliente, "id" | "nome"> | null;
  pessoa: PessoaDoProjeto;
  valores: ValorHora[];
  // aaaa-mm-dd: o dia que decide o que está em vigor.
  hoje: string;
  simulado?: boolean;
}) {
  const [valoresSim, setValoresSim] = useState(valoresDaPagina);
  const [pago, setPago] = useState("");
  const [cobrado, setCobrado] = useState("");
  const [data, setData] = useState(dataDoIso(hoje));
  const valores = simulado ? valoresSim : valoresDaPagina;

  const tipos: TipoDeValor[] = cliente ? ["pago", "cobrado"] : ["pago"];
  const arquivado = Boolean(projeto.arquivadoEm);
  const editavel = !arquivado && pessoa.ativo;
  const linkDoProjeto = linkDaSimulacao(`/projetos/${encodeURIComponent(projeto.id)}`, simulado);
  const nenhum = valores.length === 0;

  const simularRegistro: AcaoRegistrar = async (_anterior, formData) => {
    const r = registrarValores(valoresSim, {
      projetoId: projeto.id,
      pessoaId: pessoa.id,
      pago: String(formData.get("pago") ?? ""),
      cobrado: String(formData.get("cobrado") ?? ""),
      data: String(formData.get("data") ?? ""),
      comCobrado: cliente !== null,
    });
    if (!r.ok) {
      const [campo, erro] = Object.entries(r.erros)[0] as [CampoDoRegistro, string];
      return { ok: false, motivo: "validacao", erro, campo };
    }
    setValoresSim(r.valores);
    return {
      ok: true,
      gravados: r.novos.map((n) => ({ tipo: n.tipo, centavos: n.centavos })),
      aPartirDe: r.aPartirDe,
    };
  };

  const [resultado, executar, enviando] = useActionState(simulado ? simularRegistro : registrarValorHora, null);
  // No sucesso, limpa os valores digitados (a data fica, para registrar o outro tipo no mesmo dia).
  const [visto, setVisto] = useState<typeof resultado>(null);
  if (resultado !== visto) {
    setVisto(resultado);
    if (resultado?.ok) {
      setPago("");
      setCobrado("");
    }
  }
  const aviso = resultado?.ok ? avisoDoRegistro(resultado.gravados, resultado.aPartirDe) : "";
  const erroDe = (campo: CampoDoRegistro) => (resultado && !resultado.ok && resultado.campo === campo ? resultado.erro : undefined);

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <nav aria-label="Caminho" className="text-sm text-muted-foreground">
          <Link href={linkDaSimulacao("/projetos", true)} className="underline-offset-4 hover:underline">
            Projetos
          </Link>
          {cliente && (
            <>
              {" / "}
              <Link
                href={linkDaSimulacao(`/clientes/${encodeURIComponent(cliente.id)}`, true)}
                className="underline-offset-4 hover:underline"
              >
                {cliente.nome}
              </Link>
            </>
          )}
          {" / "}
          <Link href={linkDoProjeto} className="underline-offset-4 hover:underline">
            {projeto.nome}
          </Link>
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{pessoa.nome}</h1>
          {!pessoa.ativo && <Badge variant="secondary">Inativo</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          Valor hora em {projeto.nome} · no projeto desde{" "}
          <span className="font-mono tabular-nums">{pessoa.alocadaEm}</span>
        </p>
      </div>

      <section aria-labelledby="em-vigor" className="flex flex-col gap-4">
        <h2 id="em-vigor" className="font-heading text-xl font-medium">
          Em vigor hoje
        </h2>
        <dl className="grid gap-6 sm:grid-cols-2">
          {tipos.map((tipo) => (
            <ValorDeHoje
              key={tipo}
              tipo={tipo}
              emVigor={valorEmVigor(valores, tipo, hoje)}
              programado={valorProgramado(valores, tipo, hoje)}
              pessoaNome={pessoa.nome}
            />
          ))}
        </dl>
        {!cliente && (
          <p className="text-sm text-muted-foreground">
            Projeto interno: as horas entram no pagamento e ficam fora da cobrança, então não há valor cobrado.
          </p>
        )}
      </section>

      <Separator />

      <section aria-labelledby="registrar-valor" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="registrar-valor" className="font-heading text-xl font-medium">
            {nenhum ? "Definir o valor hora" : "Registrar um valor novo"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {editavel
              ? `O valor vale a partir da data escolhida. As horas de antes dela continuam com o valor da época.${
                  cliente ? " Preencha um dos valores ou os dois." : ""
                }`
              : arquivado
                ? `${projeto.nome} está arquivado: os valores ficam só para consulta.`
                : `Pessoa inativa: os valores de ${pessoa.nome} ficam só para consulta.`}
          </p>
        </div>

        {editavel && (
          <form action={executar} noValidate aria-label="Registrar valor hora" className="flex flex-col gap-4">
            <input type="hidden" name="projetoId" value={projeto.id} />
            <input type="hidden" name="pessoaId" value={pessoa.id} />
            <div className="grid gap-4 sm:grid-cols-3">
              <CampoDeValor
                id="valor-pago"
                nome="pago"
                rotulo="Valor pago por hora"
                valor={pago}
                erro={erroDe("pago")}
                aoMudar={setPago}
              />
              {cliente && (
                <CampoDeValor
                  id="valor-cobrado"
                  nome="cobrado"
                  rotulo="Valor cobrado por hora"
                  valor={cobrado}
                  erro={erroDe("cobrado")}
                  aoMudar={setCobrado}
                />
              )}
              <div className="flex flex-col gap-2">
                <Label htmlFor="valor-data">A partir de</Label>
                <Input
                  id="valor-data"
                  name="data"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="dd/mm/aaaa"
                  className="font-mono tabular-nums"
                  value={data}
                  aria-invalid={erroDe("data") ? true : undefined}
                  aria-describedby={erroDe("data") ? "valor-data-erro" : undefined}
                  onChange={(e) => setData(e.target.value)}
                />
                {erroDe("data") && (
                  <p id="valor-data-erro" role="alert" className="text-sm text-destructive">
                    {erroDe("data")}
                  </p>
                )}
              </div>
            </div>
            {erroDe("geral") && (
              <p role="alert" className="text-sm text-destructive">
                {erroDe("geral")}
              </p>
            )}
            <Button type="submit" disabled={enviando} className="self-start">
              {nenhum ? "Definir valor hora" : "Registrar valor"}
            </Button>
          </form>
        )}
        <p role="status" className="text-sm empty:hidden">
          {aviso}
        </p>
      </section>

      <Separator />

      <section aria-labelledby="historico" className="flex flex-col gap-4">
        <h2 id="historico" className="font-heading text-xl font-medium">
          Histórico
        </h2>
        {nenhum ? (
          <p className="text-sm text-muted-foreground">
            Nenhum valor registrado para {pessoa.nome} em {projeto.nome}. Cada valor novo entra aqui com a data em que
            começa a valer.
          </p>
        ) : (
          <TabelaHistorico
            rotulo={`Histórico de valores de ${pessoa.nome} em ${projeto.nome}`}
            tipos={tipos}
            periodos={(tipo) => montarHistorico(valores, tipo, hoje)}
          />
        )}
      </section>
    </div>
  );
}

function ValorDeHoje({
  tipo,
  emVigor,
  programado,
  pessoaNome,
}: {
  tipo: TipoDeValor;
  emVigor: ValorHora | null;
  programado: ValorHora | null;
  pessoaNome: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-muted-foreground">{TITULO[tipo]} por hora</dt>
      <dd className="flex flex-col gap-1">
        {emVigor ? (
          <>
            <span className="font-mono text-2xl font-semibold tabular-nums">{reais(emVigor.centavos)}</span>
            <span className="text-sm text-muted-foreground">
              desde <span className="font-mono tabular-nums">{dataDoIso(emVigor.aPartirDe)}</span>
            </span>
          </>
        ) : (
          <>
            <span className="flex">
              <Badge variant="destructive">Sem {TITULO[tipo].toLowerCase()}</Badge>
            </span>
            <span className="text-sm text-muted-foreground">
              {tipo === "pago"
                ? `As horas de ${pessoaNome} aqui ficam pendentes no fechamento do mês até haver um valor pago.`
                : `As horas de ${pessoaNome} aqui ficam pendentes na cobrança até haver um valor cobrado.`}
            </span>
          </>
        )}
        {programado && (
          <span className="text-sm text-muted-foreground">
            Passa para <span className="font-mono tabular-nums">{reais(programado.centavos)}</span> em{" "}
            <span className="font-mono tabular-nums">{dataDoIso(programado.aPartirDe)}</span>
          </span>
        )}
      </dd>
    </div>
  );
}

function CampoDeValor({
  id,
  nome,
  rotulo,
  valor,
  erro,
  aoMudar,
}: {
  id: string;
  nome: string;
  rotulo: string;
  valor: string;
  erro: string | undefined;
  aoMudar: (valor: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground" aria-hidden="true">
          R$
        </span>
        <Input
          id={id}
          name={nome}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          className="text-right font-mono tabular-nums"
          value={valor}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          onChange={(e) => aoMudar(e.target.value)}
        />
      </div>
      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  );
}

// AC-19.1: cada valor com o período em que valeu. Um livro-caixa só, com uma seção por tipo.
function TabelaHistorico({
  rotulo,
  tipos,
  periodos,
}: {
  rotulo: string;
  tipos: TipoDeValor[];
  periodos: (tipo: TipoDeValor) => PeriodoDeValor[];
}) {
  return (
    <Table aria-label={rotulo}>
      <TableHeader>
        <TableRow>
          <TableHead>Vigência</TableHead>
          <TableHead className="hidden w-28 sm:table-cell">
            <span className="sr-only">Situação</span>
          </TableHead>
          <TableHead className="w-32 text-right">Valor/h</TableHead>
        </TableRow>
      </TableHeader>
      {tipos.map((tipo) => {
        const lista = periodos(tipo);
        return (
          <TableBody key={tipo} aria-label={TITULO[tipo]}>
            <TableRow className="hover:bg-transparent">
              <TableHead colSpan={3} scope="colgroup" className="h-auto pt-6 pb-2">
                <h3 className="font-heading text-lg font-semibold">{TITULO[tipo]}</h3>
              </TableHead>
            </TableRow>
            {lista.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="text-muted-foreground">
                  Nenhum {TITULO[tipo].toLowerCase()} registrado.
                </TableCell>
              </TableRow>
            ) : (
              lista.map((p) => (
                <TableRow key={p.valor.id}>
                  <TableCell className="whitespace-normal">
                    {/* O período não quebra no meio de uma data; no celular, a situação vai para baixo. */}
                    <span className="whitespace-nowrap">
                      {p.ate ? (
                        <>
                          <span className="font-mono tabular-nums">{dataDoIso(p.valor.aPartirDe)}</span> a{" "}
                          <span className="font-mono tabular-nums">{dataDoIso(p.ate)}</span>
                        </>
                      ) : (
                        <>
                          a partir de <span className="font-mono tabular-nums">{dataDoIso(p.valor.aPartirDe)}</span>
                        </>
                      )}
                    </span>
                    {p.situacao !== "encerrado" && (
                      <span className="mt-1 flex sm:hidden">
                        <Situacao situacao={p.situacao} />
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Situacao situacao={p.situacao} />
                  </TableCell>
                  <TableCell
                    className={
                      p.situacao === "encerrado"
                        ? "text-right font-mono tabular-nums text-muted-foreground"
                        : "text-right font-mono tabular-nums"
                    }
                  >
                    {reais(p.valor.centavos)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        );
      })}
    </Table>
  );
}

function Situacao({ situacao }: { situacao: PeriodoDeValor["situacao"] }) {
  if (situacao === "em-vigor") return <Badge variant="secondary">Em vigor</Badge>;
  if (situacao === "programado") return <Badge variant="outline">Programado</Badge>;
  return null;
}

export function ValorHoraCarregando() {
  return (
    <div className="flex max-w-3xl flex-col gap-8" aria-busy="true" aria-label="Carregando o valor hora">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-9 w-60" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>
      <TabelaCarregando />
    </div>
  );
}
