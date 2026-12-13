import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ClientesCarregando, TelaClientes } from "@/components/clientes/tela-clientes";
import { buttonVariants } from "@/components/ui/button";
import { getDb } from "@/db";
import { listarClientesComProjetos } from "@/lib/domain/projetos";
import { dataCompleta } from "@/lib/formato";
import { lerFiltro } from "@/components/projetos/simulacao";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";
import type { Cliente } from "@/lib/types/cliente";
import type { Projeto } from "@/lib/types/projeto";

export const metadata: Metadata = { title: "Clientes · Lida" };

export default function ClientesPage({ searchParams }: PageProps<"/clientes">) {
  return (
    <Suspense fallback={<ClientesCarregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

const ESTADOS_SIMULADOS = ["padrao", "vazio", "carregando", "erro"];

async function Conteudo({ searchParams }: Pick<PageProps<"/clientes">, "searchParams">) {
  await connection();
  const { estado, filtro } = await searchParams;

  // Simulação do protótipo: só com ?estado= conhecido e fora da produção. Nunca toca o banco.
  if (typeof estado === "string" && ESTADOS_SIMULADOS.includes(estado) && prototipoSemLoginPermitido()) {
    if (estado === "carregando") return <ClientesCarregando />;
    if (estado === "erro") {
      return (
        <AvisoErroDaPagina>
          <Link href="/clientes?estado=padrao" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Tentar de novo
          </Link>
        </AvisoErroDaPagina>
      );
    }
    const vazio = estado === "vazio";
    return (
      <TelaClientes
        key={`${vazio ? "vazio" : "padrao"}-${lerFiltro(filtro)}`}
        clientes={vazio ? [] : CLIENTES_SIMULADOS}
        projetos={vazio ? [] : PROJETOS_SIMULADOS}
        podeCadastrar
        simulado
        filtroInicial={lerFiltro(filtro)}
      />
    );
  }

  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  // #17: só o gestor vê os arquivados. A tela também precisa dos projetos: a confirmação de arquivar diz quais vão
  // junto, e a aba Arquivados mostra os que foram com o cliente.
  const gestor = pessoa.papel === "gestor";
  const { clientes: lista } = await listarClientesComProjetos(await getDb());
  const visiveis = lista.filter((c) => gestor || !c.arquivadoEm);
  const clientes: Cliente[] = visiveis.map((c) => ({
    id: c.id,
    nome: c.nome,
    cadastradoEm: dataCompleta(c.createdAt),
    arquivadoEm: c.arquivadoEm ? dataCompleta(c.arquivadoEm) : undefined,
  }));
  const projetos: Projeto[] = gestor
    ? visiveis.flatMap((c) =>
        c.projetos.map((p) => ({
          id: p.id,
          clienteId: c.id,
          nome: p.nome,
          cadastradoEm: dataCompleta(p.createdAt),
          arquivadoEm: p.arquivadoEm ? dataCompleta(p.arquivadoEm) : undefined,
          arquivadoComCliente: p.arquivadoComCliente || undefined,
        })),
      )
    : [];
  return <TelaClientes clientes={clientes} projetos={projetos} podeCadastrar={gestor} filtroInicial={lerFiltro(filtro)} />;
}
