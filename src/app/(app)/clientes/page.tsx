import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ClientesCarregando, TelaClientes } from "@/components/clientes/tela-clientes";
import { buttonVariants } from "@/components/ui/button";
import { getDb } from "@/db";
import { listarClientes } from "@/lib/domain/clientes";
import { dataCompleta } from "@/lib/formato";
import { lerFiltro } from "@/components/projetos/simulacao";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";
import type { Cliente } from "@/lib/types/cliente";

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
  const lista = await listarClientes(await getDb());
  const clientes: Cliente[] = lista.map((c) => ({ id: c.id, nome: c.nome, cadastradoEm: dataCompleta(c.createdAt) }));
  return <TelaClientes clientes={clientes} podeCadastrar={pessoa.papel === "gestor"} />;
}
