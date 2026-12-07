import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ClienteCarregando, TelaCliente } from "@/components/projetos/tela-cliente";
import { buttonVariants } from "@/components/ui/button";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";

export const metadata: Metadata = { title: "Cliente · Lida" };

// Protótipo da #15: a página de um cliente, com os projetos dele. Só mocks; até o /fsf:dev ligar ao banco,
// a página não existe em produção.
export default function ClientePage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  return (
    <Suspense fallback={<ClienteCarregando />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ params, searchParams }: Pick<PageProps<"/clientes/[id]">, "params" | "searchParams">) {
  if (!prototipoSemLoginPermitido()) notFound();
  const [{ id }, { estado }] = await Promise.all([params, searchParams]);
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
  const cliente = CLIENTES_SIMULADOS.find((c) => c.id === id);
  if (!cliente) notFound();
  // vazio: o cliente ainda não tem projetos (AC-15.3). No padrão, a Transportadora Rota Sul também não tem.
  const vazio = estado === "vazio";
  return (
    <TelaCliente
      key={`${id}-${vazio ? "vazio" : "padrao"}`}
      cliente={cliente}
      projetosIniciais={vazio ? [] : PROJETOS_SIMULADOS.filter((p) => p.clienteId === id)}
      simulacao
    />
  );
}
