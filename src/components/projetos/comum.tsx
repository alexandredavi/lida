import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Projeto } from "@/lib/types/projeto";

// Peças das telas de projeto (#15): a tabela de projetos de um cliente e as regras do cadastro em memória.

export function TabelaProjetos({ projetos, rotulo }: { projetos: Projeto[]; rotulo: string }) {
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
            <TableCell className="font-medium whitespace-normal">{p.nome}</TableCell>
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

export function ordenarPorNome<T extends { nome: string }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// O nome como foi digitado, sem as pontas e com os espaços internos colapsados (o mesmo do cliente na #14).
export function limparNome(nome: string): string {
  return nome.trim().replace(/\s+/g, " ");
}

const formatoData = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

export function hoje(): string {
  return formatoData.format(new Date());
}

// Na simulação, os links levam o ?estado=padrao junto, para a próxima tela também abrir sem login.
export function linkDaSimulacao(caminho: string, simulacao: boolean): string {
  return simulacao ? `${caminho}?estado=padrao` : caminho;
}
