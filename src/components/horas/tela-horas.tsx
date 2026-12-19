"use client";

import { useActionState, useState } from "react";
import { lancarHoras, type ResultadoLancarHoras } from "@/app/(app)/horas/actions";
import { EstadoVazio } from "@/components/estados/estado-vazio";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { agruparPorDia } from "@/lib/domain/apontamentos";
import { dataDoIso } from "@/lib/formato";
import type { ApontamentoNaLista, ProjetoParaApontar } from "@/lib/types/apontamento";
import type { ProjetoDoTimer } from "@/lib/types/timer";
import { CartaoDePonto } from "./cartao-de-ponto";
import { FormApontamento } from "./form-apontamento";
import { ListaDeApontamentos } from "./lista-de-apontamentos";
import { lancarSimulado } from "./simulacao";

// O timer da simulação (#21): os projetos com o valor pago vigente, a chave do localStorage e, em ?estado=rodando,
// o timer que já corre quando a página abre.
export type SimulacaoDoTimer = {
  projetos: ProjetoDoTimer[];
  chave: string;
  semente: { projetoId: string; segundosRodando: number; descricao: string } | null;
};

type Acao = (anterior: ResultadoLancarHoras | null, formData: FormData) => Promise<ResultadoLancarHoras>;

// Apontar horas (#20): o formulário de lançamento e as horas já lançadas, por dia. `simulado` (só com ?estado= fora
// da produção): lançar é em memória e não toca o banco; fora dele, a action grava e a página relê a lista.
export function TelaHoras({
  pessoaId,
  projetos,
  apontamentos: iniciais,
  hoje,
  simulado = false,
  timer,
}: {
  pessoaId: string;
  // Só os projetos ativos em que a pessoa está alocada.
  projetos: ProjetoParaApontar[];
  apontamentos: ApontamentoNaLista[];
  // aaaa-mm-dd: o dia que o formulário sugere.
  hoje: string;
  simulado?: boolean;
  // Protótipo da #21 (só na simulação): o timer, numa aba ao lado do lançamento manual.
  timer?: SimulacaoDoTimer;
}) {
  const [simulados, setSimulados] = useState(iniciais);
  const [doTimer, setDoTimer] = useState<string | null>(null);

  const simular: Acao = async (_anterior, formData) => {
    const { resultado, novo } = lancarSimulado(formData, projetos, pessoaId, simulados.length);
    if (novo) setSimulados([novo, ...simulados]);
    return resultado;
  };
  const [resultado, executar, enviando] = useActionState(simulado ? simular : lancarHoras, null);

  const apontamentos = simulado ? simulados : iniciais;
  const destaque = doTimer ?? (resultado?.ok ? resultado.apontamento.id : null);
  const aviso = resultado?.ok ? resultado.aviso : "";

  const formulario = (
    <FormApontamento
      projetos={projetos}
      dataInicial={dataDoIso(hoje)}
      resultado={resultado}
      executar={(formData) => {
        setDoTimer(null);
        executar(formData);
      }}
      enviando={enviando}
    />
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Horas</h1>
        <p className="text-sm text-muted-foreground">
          Lance o que você fez em cada projeto. As horas entram no fechamento do mês.
        </p>
      </div>

      {projetos.length === 0 ? (
        // AC-20.4: sem projeto ativo, não há onde lançar.
        <div className="max-w-2xl">
          <EstadoVazio
            id="sem-projetos"
            titulo="Você ainda não está em nenhum projeto"
            descricao="Para lançar horas, peça ao gestor para alocar você num projeto ativo. O projeto aparece aqui assim que a alocação for feita."
          />
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-5">
          {/* No desktop, o formulário acompanha a rolagem da lista: lançar é a ação principal da tela. */}
          <div className="flex flex-col gap-3 self-start lg:sticky lg:top-6 lg:col-span-2">
            {timer ? (
              // Uma aba por vez: só uma ação principal (Iniciar ou Parar timer, ou Lançar horas) fica à vista.
              <Tabs defaultValue="timer">
                <TabsList>
                  <TabsTrigger value="timer">Timer</TabsTrigger>
                  <TabsTrigger value="manual">Lançar à mão</TabsTrigger>
                </TabsList>
                <TabsContent value="timer">
                  <CartaoDePonto
                    projetos={timer.projetos}
                    chave={timer.chave}
                    semente={timer.semente}
                    hoje={hoje}
                    pessoaId={pessoaId}
                    aoParar={(novo) => {
                      setSimulados((lista) => [novo, ...lista]);
                      setDoTimer(novo.id);
                    }}
                  />
                </TabsContent>
                <TabsContent value="manual">{formulario}</TabsContent>
              </Tabs>
            ) : (
              formulario
            )}
            <p role="status" className="text-sm empty:hidden">
              {aviso}
            </p>
          </div>
          <section aria-labelledby="horas-lancadas" className="flex flex-col gap-2 lg:col-span-3">
            <h2 id="horas-lancadas" className="font-heading text-xl font-medium">
              Suas horas
            </h2>
            {apontamentos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma hora lançada ainda. O que você lançar aparece aqui, separado por dia.
              </p>
            ) : (
              <ListaDeApontamentos dias={agruparPorDia(apontamentos)} destaque={destaque} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
