import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoDeErro } from "@/components/estados/aviso-de-erro";
import { CarregandoLista } from "@/components/estados/carregando-lista";
import { TelaHoras } from "@/components/horas/tela-horas";
import { CARREGANDO_AS_HORAS, ERRO_DAS_HORAS } from "@/components/horas/textos";
import { getDb } from "@/db";
import { listarApontamentos, listarProjetosParaApontar } from "@/lib/domain/apontamentos";
import { obterTimerRodando } from "@/lib/domain/timer";
import { hojeIso } from "@/lib/formato";
import { ALOCACOES_SIMULADAS } from "@/lib/mocks/alocacoes";
import { APONTAMENTOS_SIMULADOS } from "@/lib/mocks/apontamentos";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { TIMER_SIMULADO } from "@/lib/mocks/timer";
import { PROFISSIONAL_DO_PROTOTIPO, prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";
import type { ApontamentoNaLista, ProjetoParaApontar } from "@/lib/types/apontamento";
import type { TimerRodando } from "@/lib/types/timer";

export const metadata: Metadata = { title: "Horas · Lida" };

export default function HorasPage({ searchParams }: PageProps<"/horas">) {
  return (
    <Suspense fallback={<CarregandoLista rotulo={CARREGANDO_AS_HORAS} itens={5} />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

// rodando (protótipo da #21): o timer já corre no Portal de pedidos quando a página abre.
const ESTADOS_SIMULADOS = ["padrao", "rodando", "vazio", "carregando", "erro"];

async function Conteudo({ searchParams }: Pick<PageProps<"/horas">, "searchParams">) {
  await connection();
  const { estado } = await searchParams;

  // Simulação do protótipo: só com ?estado= conhecido e fora da produção, com a profissional da simulação (Juliana
  // Toledo; abra com ?como=profissional para o cabeçalho também mostrá-la). Nunca toca o banco.
  if (typeof estado === "string" && ESTADOS_SIMULADOS.includes(estado) && prototipoSemLoginPermitido()) {
    if (estado === "carregando") return <CarregandoLista rotulo={CARREGANDO_AS_HORAS} itens={5} />;
    if (estado === "erro") {
      return <AvisoDeErro titulo={ERRO_DAS_HORAS.titulo} descricao={ERRO_DAS_HORAS.descricao} />;
    }
    const pessoaId = PROFISSIONAL_DO_PROTOTIPO.id;
    // vazio (AC-20.4): a pessoa não está em nenhum projeto ativo.
    const vazio = estado === "vazio";
    const projetos = vazio ? [] : projetosSimulados(pessoaId);
    return (
      <TelaHoras
        key={estado}
        pessoaId={pessoaId}
        projetos={projetos}
        apontamentos={vazio ? [] : apontamentosSimulados(pessoaId)}
        hoje={hojeIso()}
        simulado
        timer={estado === "rodando" ? timerSimulado(projetos) : null}
      />
    );
  }

  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  const db = await getDb();
  const agora = new Date();
  const [projetos, apontamentos, timer] = await Promise.all([
    listarProjetosParaApontar(db, pessoa.id),
    listarApontamentos(db, pessoa.id),
    obterTimerRodando(db, pessoa.id, agora),
  ]);
  return (
    <TelaHoras pessoaId={pessoa.id} projetos={projetos} apontamentos={apontamentos} hoje={hojeIso(agora)} timer={timer} />
  );
}

// ?estado=rodando: o timer da simulação já corre no Portal de pedidos quando a página abre.
function timerSimulado(projetos: ProjetoParaApontar[]): TimerRodando | null {
  const projeto = projetos.find((p) => p.id === TIMER_SIMULADO.projetoId);
  if (!projeto) return null;
  return {
    projetoId: projeto.id,
    projetoNome: projeto.nome,
    clienteNome: projeto.clienteNome,
    iniciadoEm: new Date(Date.now() - TIMER_SIMULADO.segundosRodando * 1000).toISOString(),
    segundos: TIMER_SIMULADO.segundosRodando,
  };
}

// Só os projetos ativos (sem arquivamento) em que a pessoa está alocada, em ordem de nome.
function projetosSimulados(pessoaId: string): ProjetoParaApontar[] {
  const alocados = new Set(ALOCACOES_SIMULADAS.filter((a) => a.pessoaId === pessoaId).map((a) => a.projetoId));
  return PROJETOS_SIMULADOS.filter((p) => alocados.has(p.id) && !p.arquivadoEm)
    .map((p) => ({
      id: p.id,
      nome: p.nome,
      clienteNome: CLIENTES_SIMULADOS.find((c) => c.id === p.clienteId)?.nome ?? null,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

function apontamentosSimulados(pessoaId: string): ApontamentoNaLista[] {
  const projetos = projetosSimulados(pessoaId);
  return APONTAMENTOS_SIMULADOS.filter((a) => a.pessoaId === pessoaId).flatMap((a) => {
    const projeto = projetos.find((p) => p.id === a.projetoId);
    return projeto ? [{ ...a, projetoNome: projeto.nome, clienteNome: projeto.clienteNome }] : [];
  });
}
