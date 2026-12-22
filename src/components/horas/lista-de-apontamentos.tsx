import { MenuDaLinha } from "@/components/comum/menu-da-linha";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type DiaDeApontamentos, diaDaSemana, duracaoCurta } from "@/lib/domain/apontamentos";
import { dataDoIso } from "@/lib/formato";
import type { ApontamentoNaLista } from "@/lib/types/apontamento";

// As horas da pessoa, um livro-caixa só, com uma seção por dia e o total do dia na linha do dia (AC-20.1). O que
// foi marcado como não faturável leva a marca (AC-20.2). Com `aoCorrigir` e `aoExcluir` (#22), cada linha ganha o
// menu "…" com as duas ações; a lista só traz os apontamentos da própria pessoa (AC-22.3).
export function ListaDeApontamentos({
  dias,
  destaque,
  aoCorrigir,
  aoExcluir,
}: {
  dias: DiaDeApontamentos[];
  // id do apontamento que acabou de ser lançado ou corrigido.
  destaque: string | null;
  aoCorrigir?: (apontamento: ApontamentoNaLista) => void;
  aoExcluir?: (apontamento: ApontamentoNaLista) => void;
}) {
  const comMenu = aoCorrigir !== undefined && aoExcluir !== undefined;
  return (
    <Table aria-label="Suas horas lançadas">
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead>Atividade</TableHead>
          <TableHead className="text-right">Duração</TableHead>
          {comMenu && <TableHead>Ações</TableHead>}
        </TableRow>
      </TableHeader>
      {dias.map((dia) => {
        const data = dataDoIso(dia.data);
        return (
          <TableBody key={dia.data} aria-label={`Horas de ${data}`}>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="colgroup" className="h-auto pt-6 pb-2">
                <h3 className="text-sm font-semibold">
                  {diaDaSemana(dia.data)}, <span className="font-mono tabular-nums">{data}</span>
                </h3>
              </TableHead>
              <TableHead className="h-auto pt-6 pb-2 text-right">
                <span className="sr-only">Total do dia: </span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {duracaoCurta(dia.totalMinutos)}
                </span>
              </TableHead>
              {comMenu && <TableHead className="h-auto w-10 pt-6 pb-2" />}
            </TableRow>
            {dia.apontamentos.map((a) => (
              <TableRow key={a.id} data-state={a.id === destaque ? "selected" : undefined}>
                <TableCell className="whitespace-normal">
                  <p>{a.descricao}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {a.projetoNome} · {a.clienteNome ?? "Interno"}
                    </span>
                    {!a.faturavel && a.clienteNome && <Badge variant="outline">Não faturável</Badge>}
                  </p>
                </TableCell>
                <TableCell className="w-20 text-right align-top font-mono tabular-nums">
                  {duracaoCurta(a.minutos)}
                </TableCell>
                {comMenu && (
                  <TableCell className="w-10 pl-0 text-right align-top">
                    <MenuDaLinha
                      rotulo={`Ações de ${a.descricao}, ${data}`}
                      acoes={[
                        { texto: "Corrigir", aoEscolher: () => aoCorrigir(a) },
                        { texto: "Excluir", aoEscolher: () => aoExcluir(a), destrutiva: true },
                      ]}
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        );
      })}
    </Table>
  );
}
