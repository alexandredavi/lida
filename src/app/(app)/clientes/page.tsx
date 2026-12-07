import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ClientesCarregando, TelaClientes } from "@/components/clientes/tela-clientes";
import { buttonVariants } from "@/components/ui/button";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";

export const metadata: Metadata = { title: "Clientes · Lida" };

// Protótipo da #14: só mocks. Até o /fsf:dev ligar ao banco, a página não existe em produção
// (lá o time já usa o Lida de verdade e não pode ver clientes simulados).
export default function ClientesPage({ searchParams }: PageProps<"/clientes">) {
  return (
    <Suspense fallback={<ClientesCarregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/clientes">, "searchParams">) {
  if (!prototipoSemLoginPermitido()) notFound();
  const { estado } = await searchParams;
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
  return <TelaClientes key={vazio ? "vazio" : "padrao"} clientesIniciais={vazio ? [] : CLIENTES_SIMULADOS} />;
}
