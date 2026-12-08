// Regras do arquivo (#17) e da alocação (#16) que as telas simuladas aplicam em memória. O /fsf:dev leva as regras
// para src/lib/domain e o banco; estas funções somem junto com os mocks.
import { dataCompleta } from "@/lib/formato";
import type { Alocacao } from "@/lib/types/alocacao";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";
import type { Membro } from "@/lib/types/time";

// A aba das listas de clientes e de projetos, lida de ?filtro= (o link "Arquivados" pode ser aberto direto).
export type Filtro = "ativos" | "arquivados";

export function lerFiltro(valor: string | string[] | undefined): Filtro {
  return valor === "arquivados" ? "arquivados" : "ativos";
}

export function estaAtivo(item: { arquivadoEm?: string }): boolean {
  return !item.arquivadoEm;
}

export function hoje(): string {
  return dataCompleta(new Date());
}

// Id de um registro criado na simulação (cadastro em memória).
export function idSimulado(prefixo: string): string {
  return `${prefixo}-${Date.now()}`;
}

// "Loja virtual", "Loja virtual e Portal de pedidos", "A, B e C".
export function juntarNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

// AC-17.1: o projeto sai dos ativos e passa para os arquivados.
export function arquivarProjeto(projetos: Projeto[], id: string, data: string): Projeto[] {
  return projetos.map((p) => (p.id === id ? { ...p, arquivadoEm: data, arquivadoComCliente: false } : p));
}

// AC-17.3: volta para os ativos. Projeto de cliente arquivado não volta sozinho: o cliente volta primeiro.
export function desarquivarProjeto(projetos: Projeto[], id: string): Projeto[] {
  return projetos.map((p) => (p.id === id ? { ...p, arquivadoEm: undefined, arquivadoComCliente: undefined } : p));
}

// AC-17.2: arquivar o cliente arquiva junto os projetos ativos dele. Os que já estavam arquivados ficam como estavam.
export function arquivarCliente(
  clientes: Cliente[],
  projetos: Projeto[],
  clienteId: string,
  data: string,
): { clientes: Cliente[]; projetos: Projeto[]; levados: Projeto[] } {
  const levados = projetos.filter((p) => p.clienteId === clienteId && estaAtivo(p));
  return {
    clientes: clientes.map((c) => (c.id === clienteId ? { ...c, arquivadoEm: data } : c)),
    projetos: projetos.map((p) =>
      levados.some((l) => l.id === p.id) ? { ...p, arquivadoEm: data, arquivadoComCliente: true } : p,
    ),
    levados,
  };
}

// Desarquivar o cliente traz de volta só os projetos que foram arquivados junto com ele.
export function desarquivarCliente(
  clientes: Cliente[],
  projetos: Projeto[],
  clienteId: string,
): { clientes: Cliente[]; projetos: Projeto[]; trazidos: Projeto[] } {
  const trazidos = projetos.filter((p) => p.clienteId === clienteId && p.arquivadoComCliente);
  return {
    clientes: clientes.map((c) => (c.id === clienteId ? { ...c, arquivadoEm: undefined } : c)),
    projetos: projetos.map((p) =>
      trazidos.some((t) => t.id === p.id) ? { ...p, arquivadoEm: undefined, arquivadoComCliente: undefined } : p,
    ),
    trazidos,
  };
}

// AC-16.3: só pessoas ativas, e ainda fora do projeto, aparecem entre as opções.
export function pessoasParaAlocar(time: Membro[], alocacoes: Alocacao[]): Membro[] {
  return time
    .filter((m) => m.situacao === "ativo" && !alocacoes.some((a) => a.pessoaId === m.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
