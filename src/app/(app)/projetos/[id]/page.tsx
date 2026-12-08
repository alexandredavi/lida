import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { ProjetoCarregando, TelaProjeto } from "@/components/projetos/tela-projeto";
import { buttonVariants } from "@/components/ui/button";
import { ALOCACOES_SIMULADAS, TIME_SIMULADO } from "@/lib/mocks/alocacoes";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { prototipoSemLoginPermitido } from "@/lib/prototipo";

export const metadata: Metadata = { title: "Projeto · Lida" };

// Protótipo da #16 (alocar pessoas) e da #17 (arquivar): a página de um projeto. Só mocks; até o /fsf:dev ligar ao
// banco, a página não existe em produção.
export default function ProjetoPage({ params, searchParams }: PageProps<"/projetos/[id]">) {
  return (
    <Suspense fallback={<ProjetoCarregando />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ params, searchParams }: Pick<PageProps<"/projetos/[id]">, "params" | "searchParams">) {
  await connection();
  if (!prototipoSemLoginPermitido()) notFound();
  const [{ id }, { estado }] = await Promise.all([params, searchParams]);
  if (estado === "carregando") return <ProjetoCarregando />;
  if (estado === "erro") {
    return (
      <AvisoErroDaPagina>
        <Link
          href={`/projetos/${encodeURIComponent(id)}?estado=padrao`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Tentar de novo
        </Link>
      </AvisoErroDaPagina>
    );
  }
  const projeto = PROJETOS_SIMULADOS.find((p) => p.id === id);
  if (!projeto) notFound();
  const cliente = CLIENTES_SIMULADOS.find((c) => c.id === projeto.clienteId) ?? null;
  // vazio: ninguém alocado ainda. No padrão, a Migração do ERP acadêmico também não tem ninguém.
  const vazio = estado === "vazio";
  return (
    <TelaProjeto
      key={`${id}-${vazio ? "vazio" : "padrao"}`}
      projeto={projeto}
      cliente={cliente}
      time={TIME_SIMULADO}
      alocacoes={vazio ? [] : ALOCACOES_SIMULADAS.filter((a) => a.projetoId === id)}
    />
  );
}
