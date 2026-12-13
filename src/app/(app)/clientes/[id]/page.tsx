import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ClienteCarregando, TelaCliente } from "@/components/projetos/tela-cliente";
import { buttonVariants } from "@/components/ui/button";
import { getDb } from "@/db";
import { obterClienteComProjetos } from "@/lib/domain/projetos";
import { dataCompleta } from "@/lib/formato";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cliente · Lida" };

export default function ClientePage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  return (
    <Suspense fallback={<ClienteCarregando />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const ESTADOS_SIMULADOS = ["padrao", "vazio", "carregando", "erro"];

async function Conteudo({ params, searchParams }: Pick<PageProps<"/clientes/[id]">, "params" | "searchParams">) {
  await connection();
  const [{ id }, { estado }] = await Promise.all([params, searchParams]);

  // Simulação do protótipo: só com ?estado= conhecido e fora da produção. Nunca toca o banco.
  if (typeof estado === "string" && ESTADOS_SIMULADOS.includes(estado) && prototipoSemLoginPermitido()) {
    if (estado === "carregando") return <ClienteCarregando />;
    if (estado === "erro") {
      return (
        <AvisoErroDaPagina>
          <Link
            href={`/clientes/${encodeURIComponent(id)}?estado=padrao`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Tentar de novo
          </Link>
        </AvisoErroDaPagina>
      );
    }
    const simulado = CLIENTES_SIMULADOS.find((c) => c.id === id);
    if (!simulado) notFound();
    // vazio: o cliente ainda não tem projetos (AC-15.3). No padrão, a Transportadora Rota Sul também não tem.
    const vazio = estado === "vazio";
    return (
      <TelaCliente
        key={`${id}-${estado}`}
        cliente={simulado}
        projetos={vazio ? [] : PROJETOS_SIMULADOS.filter((p) => p.clienteId === id)}
        podeCadastrar
        simulado
      />
    );
  }

  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  const dados = await obterClienteComProjetos(await getDb(), id);
  if (!dados) notFound();
  // #17: só o gestor vê os arquivados; para o profissional, cliente arquivado é como se não existisse.
  const gestor = pessoa.papel === "gestor";
  if (!gestor && dados.arquivadoEm) notFound();
  return (
    <TelaCliente
      cliente={{
        id: dados.id,
        nome: dados.nome,
        cadastradoEm: dataCompleta(dados.createdAt),
        arquivadoEm: dados.arquivadoEm ? dataCompleta(dados.arquivadoEm) : undefined,
      }}
      projetos={dados.projetos
        .filter((p) => gestor || !p.arquivadoEm)
        .map((p) => ({
          id: p.id,
          clienteId: dados.id,
          nome: p.nome,
          cadastradoEm: dataCompleta(p.createdAt),
          arquivadoEm: p.arquivadoEm ? dataCompleta(p.arquivadoEm) : undefined,
          arquivadoComCliente: p.arquivadoComCliente || undefined,
        }))}
      podeCadastrar={gestor}
    />
  );
}
