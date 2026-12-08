import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Projeto } from "@/lib/types/projeto";

// Peças das telas de projeto (#15): a tabela de projetos de um cliente e as regras do cadastro em memória.

// Na simulação, o nome leva à página do projeto (#16), que ainda não existe com dados reais.
export function TabelaProjetos({
  projetos,
  rotulo,
  simulado = false,
}: {
  projetos: Projeto[];
  rotulo: string;
  simulado?: boolean;
}) {
  return (
    <Table aria-label={rotulo}>
      <TableHeader>
        <TableRow>
          <TableHead>Projeto</TableHead>
          <TableHead className="w-32 text-right">Cadastrado em</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projetos.map((p) => (
          <TableRow key={p.id}>
            <TableCell className="font-medium whitespace-normal">
              {simulado ? (
                <Link
                  href={linkDaSimulacao(`/projetos/${encodeURIComponent(p.id)}`, true)}
                  className="underline-offset-4 hover:underline"
                >
                  {p.nome}
                </Link>
              ) : (
                p.nome
              )}
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums text-muted-foreground">{p.cadastradoEm}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function TabelaCarregando() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function contarProjetos(quantidade: number): string {
  return quantidade === 1 ? "1 projeto" : `${quantidade} projetos`;
}

// Só a simulação ordena no navegador; com dados reais a ordem vem do banco.
export function ordenarPorNome<T extends { nome: string }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// Na simulação, os links levam o ?estado=padrao junto, para a próxima tela também abrir sem login.
export function linkDaSimulacao(caminho: string, simulado: boolean): string {
  return simulado ? `${caminho}?estado=padrao` : caminho;
}
