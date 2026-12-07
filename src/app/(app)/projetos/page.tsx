import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ProjetosCarregando, TelaProjetos } from "@/components/projetos/tela-projetos";
import { buttonVariants } from "@/components/ui/button";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";

export const metadata: Metadata = { title: "Projetos · Lida" };

// Protótipo da #15: só mocks. Até o /fsf:dev ligar ao banco, a página não existe em produção
// (lá o time já usa o Lida de verdade e não pode ver projetos simulados).
export default function ProjetosPage({ searchParams }: PageProps<"/projetos">) {
  return (
    <Suspense fallback={<ProjetosCarregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/projetos">, "searchParams">) {
  if (!prototipoSemLoginPermitido()) notFound();
  const { estado } = await searchParams;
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
      key={typeof estado === "string" ? estado : "padrao"}
      clientes={semClientes ? [] : CLIENTES_SIMULADOS}
      projetosIniciais={vazio ? [] : PROJETOS_SIMULADOS}
      simulacao
    />
  );
}
