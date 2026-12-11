import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ordenarPorNome } from "@/components/projetos/comum";
import { lerFiltro } from "@/components/projetos/simulacao";
import { ProjetosCarregando, TelaProjetos } from "@/components/projetos/tela-projetos";
import { buttonVariants } from "@/components/ui/button";
import { getDb } from "@/db";
import { listarClientesComProjetos, type ProjetoDaLista } from "@/lib/domain/projetos";
import { dataCompleta } from "@/lib/formato";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";

export const metadata: Metadata = { title: "Projetos · Lida" };

export default function ProjetosPage({ searchParams }: PageProps<"/projetos">) {
  return (
    <Suspense fallback={<ProjetosCarregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

const ESTADOS_SIMULADOS = ["padrao", "vazio", "sem-clientes", "carregando", "erro"];

async function Conteudo({ searchParams }: Pick<PageProps<"/projetos">, "searchParams">) {
  await connection();
  const { estado, filtro } = await searchParams;

  // Simulação do protótipo: só com ?estado= conhecido e fora da produção. Nunca toca o banco.
  if (typeof estado === "string" && ESTADOS_SIMULADOS.includes(estado) && prototipoSemLoginPermitido()) {
    if (estado === "carregando") return <ProjetosCarregando />;
    if (estado === "erro") {
      return (
        <AvisoErroDaPagina>
          <Link href="/projetos?estado=padrao" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Tentar de novo
          </Link>
        </AvisoErroDaPagina>
      );
    }
    // vazio: há clientes, mas nenhum projeto. sem-clientes: nem clientes há, então só dá para cadastrar projeto interno.
    const semClientes = estado === "sem-clientes";
    const vazio = estado === "vazio" || semClientes;
    return (
      <TelaProjetos
        key={`${estado}-${lerFiltro(filtro)}`}
        clientes={semClientes ? [] : ordenarPorNome(CLIENTES_SIMULADOS)}
        projetos={vazio ? [] : ordenarPorNome(PROJETOS_SIMULADOS)}
        podeCadastrar
        simulado
        filtroInicial={lerFiltro(filtro)}
      />
    );
  }

  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  const { clientes: doBanco, internos } = await listarClientesComProjetos(await getDb());
  // #17: só o gestor vê os arquivados (abas, menus e botões); o profissional vê só os ativos.
  const gestor = pessoa.papel === "gestor";
  const clientes: Cliente[] = doBanco
    .filter((c) => gestor || !c.arquivadoEm)
    .map((c) => ({
      id: c.id,
      nome: c.nome,
      cadastradoEm: dataCompleta(c.createdAt),
      arquivadoEm: c.arquivadoEm ? dataCompleta(c.arquivadoEm) : undefined,
    }));
  const paraTela = (p: ProjetoDaLista, clienteId: string | null): Projeto => ({
    id: p.id,
    clienteId,
    nome: p.nome,
    cadastradoEm: dataCompleta(p.createdAt),
    arquivadoEm: p.arquivadoEm ? dataCompleta(p.arquivadoEm) : undefined,
    arquivadoComCliente: p.arquivadoComCliente || undefined,
  });
  const projetos: Projeto[] = [
    ...doBanco.flatMap((c) => c.projetos.map((p) => paraTela(p, c.id))),
    ...internos.map((p) => paraTela(p, null)),
  ].filter((p) => gestor || !p.arquivadoEm);
  return <TelaProjetos clientes={clientes} projetos={projetos} podeCadastrar={gestor} filtroInicial={lerFiltro(filtro)} />;
}
