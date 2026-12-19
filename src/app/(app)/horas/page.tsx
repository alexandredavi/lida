import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoDeErro } from "@/components/estados/aviso-de-erro";
import { CarregandoLista } from "@/components/estados/carregando-lista";
import { TelaHoras } from "@/components/horas/tela-horas";
import { CARREGANDO_AS_HORAS, ERRO_DAS_HORAS } from "@/components/horas/textos";
import { hojeIso } from "@/lib/formato";
import { ALOCACOES_SIMULADAS } from "@/lib/mocks/alocacoes";
import { APONTAMENTOS_SIMULADOS } from "@/lib/mocks/apontamentos";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { PROFISSIONAL_DO_PROTOTIPO, prototipoSemLoginPermitido } from "@/lib/prototipo";
import type { ProjetoParaApontar } from "@/lib/types/apontamento";

export const metadata: Metadata = { title: "Horas · Lida" };

// Apontar horas (#20). Protótipo: só existe fora da produção, com os mocks e a profissional da simulação (Juliana
// Toledo; abra com ?como=profissional para o cabeçalho também mostrá-la). O /fsf:dev liga a página ao banco, com a
// pessoa da sessão, e põe "Horas" na navegação de produção.
export default function HorasPage({ searchParams }: PageProps<"/horas">) {
  return (
    <Suspense fallback={<CarregandoLista rotulo={CARREGANDO_AS_HORAS} itens={5} />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/horas">, "searchParams">) {
  await connection();
  if (!prototipoSemLoginPermitido()) notFound();
  const { estado } = await searchParams;
  if (estado === "carregando") return <CarregandoLista rotulo={CARREGANDO_AS_HORAS} itens={5} />;
  if (estado === "erro") return <AvisoDeErro titulo={ERRO_DAS_HORAS.titulo} descricao={ERRO_DAS_HORAS.descricao} />;

  const pessoaId = PROFISSIONAL_DO_PROTOTIPO.id;
  // vazio (AC-20.4): a pessoa não está em nenhum projeto ativo.
  const projetos = estado === "vazio" ? [] : projetosParaApontar(pessoaId);
  return (
    <TelaHoras
      key={estado === "vazio" ? "vazio" : "padrao"}
      pessoaId={pessoaId}
      projetos={projetos}
      apontamentos={estado === "vazio" ? [] : APONTAMENTOS_SIMULADOS.filter((a) => a.pessoaId === pessoaId)}
      hoje={hojeIso()}
    />
  );
}

// Só os projetos ativos (sem arquivamento) em que a pessoa está alocada, em ordem de nome.
function projetosParaApontar(pessoaId: string): ProjetoParaApontar[] {
  const alocados = new Set(ALOCACOES_SIMULADAS.filter((a) => a.pessoaId === pessoaId).map((a) => a.projetoId));
  return PROJETOS_SIMULADOS.filter((p) => alocados.has(p.id) && !p.arquivadoEm)
    .map((p) => ({
      id: p.id,
      nome: p.nome,
      clienteNome: CLIENTES_SIMULADOS.find((c) => c.id === p.clienteId)?.nome ?? null,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
