"use client";

import { useActionState, useState } from "react";
import { iniciarTimer, lancarHoras, pararTimer, type ResultadoLancarHoras } from "@/app/(app)/horas/actions";
import { EstadoVazio } from "@/components/estados/estado-vazio";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { agruparPorDia } from "@/lib/domain/apontamentos";
import { dataDoIso } from "@/lib/formato";
import { avisoDaExclusao } from "@/lib/textos-apontamento";
import type { ApontamentoNaLista, ProjetoParaApontar } from "@/lib/types/apontamento";
import type { TimerRodando } from "@/lib/types/timer";
import { type AcaoIniciarTimer, type AcaoPararTimer, CartaoDePonto } from "./cartao-de-ponto";
import { FormApontamento } from "./form-apontamento";
import { ListaDeApontamentos } from "./lista-de-apontamentos";
import { ConfirmarExcluirApontamento } from "./confirmar-excluir-apontamento";
import { DialogoCorrigirApontamento } from "./dialogo-corrigir-apontamento";
import { corrigirSimulado, iniciarSimulado, lancarSimulado, pararSimulado } from "./simulacao";

type Acao = (anterior: ResultadoLancarHoras | null, formData: FormData) => Promise<ResultadoLancarHoras>;

// Apontar horas (#20) e o timer (#21): o timer e o lançamento manual em duas abas, e as horas já lançadas, por dia.
// `simulado` (só com ?estado= fora da produção): lançar, iniciar e parar são em memória e não tocam o banco; fora
// dele, as actions gravam e a página relê a lista e o timer.
export function TelaHoras({
  pessoaId,
  projetos,
  apontamentos: iniciais,
  hoje,
  timer: timerDoServidor,
  simulado = false,
}: {
  pessoaId: string;
  // Só os projetos ativos em que a pessoa está alocada.
  projetos: ProjetoParaApontar[];
  apontamentos: ApontamentoNaLista[];
  // aaaa-mm-dd: o dia que o formulário sugere.
  hoje: string;
  // O timer que corre, lido no servidor (ou o da simulação em ?estado=rodando).
  timer: TimerRodando | null;
  simulado?: boolean;
}) {
  const [simulados, setSimulados] = useState(iniciais);
  const [timerSimulado, setTimerSimulado] = useState(timerDoServidor);
  // O último a escrever foi o timer: o id que ele lançou (null quando parou sem lançar) e o aviso do desfecho.
  const [doTimer, setDoTimer] = useState<{ id: string | null; aviso: string } | null>(null);

  const simular: Acao = async (_anterior, formData) => {
    const { resultado, novo } = lancarSimulado(formData, projetos, pessoaId, simulados.length);
    if (novo) setSimulados([novo, ...simulados]);
    return resultado;
  };
  const [resultado, executar, enviando] = useActionState(simulado ? simular : lancarHoras, null);

  const iniciarNaSimulacao: AcaoIniciarTimer = async (_anterior, formData) => {
    const r = iniciarSimulado(formData, projetos, timerSimulado, new Date());
    if (r.timer) setTimerSimulado(r.timer);
    return r.resultado;
  };
  const pararNaSimulacao: AcaoPararTimer = async (_anterior, formData) => {
    const r = pararSimulado(formData, timerSimulado, pessoaId, hoje, new Date());
    if (r.parou) setTimerSimulado(null);
    const novo = r.novo;
    if (novo) setSimulados((lista) => [novo, ...lista]);
    return r.resultado;
  };

  // #22 (só na simulação, por enquanto): o apontamento aberto para corrigir ou excluir e o aviso do que mudou na lista.
  const [corrigindo, setCorrigindo] = useState<ApontamentoNaLista | null>(null);
  const [excluindo, setExcluindo] = useState<ApontamentoNaLista | null>(null);
  const [daLista, setDaLista] = useState<{ id: string | null; aviso: string } | null>(null);

  const timer = simulado ? timerSimulado : timerDoServidor;
  const apontamentos = simulado ? simulados : iniciais;
  // Depois de parar o timer, o destaque é o apontamento que ele gerou, e o aviso é o do cartão. Depois de corrigir,
  // é o apontamento corrigido.
  const destaque = daLista ? daLista.id : doTimer ? doTimer.id : resultado?.ok ? resultado.apontamento.id : null;
  const aviso = !doTimer && resultado?.ok ? resultado.aviso : "";

  const formulario = (
    <FormApontamento
      projetos={projetos}
      dataInicial={dataDoIso(hoje)}
      resultado={resultado}
      executar={(formData) => {
        setDoTimer(null);
        setDaLista(null);
        executar(formData);
      }}
      enviando={enviando}
    />
  );

  const cartao = (
    <CartaoDePonto
      // Sem o valor que o tempo rendeu: a profissional não vê o próprio valor até a #26 (decisão da #18).
      projetos={projetos.map((p) => ({ ...p, valorHoraCentavos: null }))}
      timer={timer}
      iniciar={simulado ? iniciarNaSimulacao : iniciarTimer}
      parar={simulado ? pararNaSimulacao : pararTimer}
      aoParar={(novo, avisoDoTimer) => {
        setDaLista(null);
        setDoTimer({ id: novo?.id ?? null, aviso: avisoDoTimer });
      }}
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

      {projetos.length === 0 && !timer ? (
        // AC-20.4: sem projeto ativo, não há onde lançar.
        <div className="flex max-w-2xl flex-col gap-3">
          {/* Parou o timer de um projeto de onde saiu, sem outro ativo: o cartão some, mas o aviso do que aconteceu
              com as horas fica. */}
          <p role="status" className="text-sm empty:hidden">
            {doTimer?.aviso ?? ""}
          </p>
          <EstadoVazio
            id="sem-projetos"
            titulo="Você ainda não está em nenhum projeto"
            descricao="Para lançar horas, peça ao gestor para alocar você num projeto ativo. O projeto aparece aqui assim que a alocação for feita."
          />
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-5">
          {/* No desktop, o timer e o formulário acompanham a rolagem da lista: apontar é a ação principal da tela. */}
          <div className="flex flex-col gap-3 self-start lg:sticky lg:top-6 lg:col-span-2">
            {projetos.length === 0 ? (
              // Timer num projeto que saiu da lista (arquivado ou pessoa removida): só dá para pará-lo.
              cartao
            ) : (
              // Uma aba por vez: só uma ação principal (Iniciar ou Parar timer, ou Lançar horas) fica à vista.
              <Tabs defaultValue="timer">
                <TabsList>
                  <TabsTrigger value="timer">Timer</TabsTrigger>
                  <TabsTrigger value="manual">Lançar à mão</TabsTrigger>
                </TabsList>
                <TabsContent value="timer">{cartao}</TabsContent>
                <TabsContent value="manual">{formulario}</TabsContent>
              </Tabs>
            )}
            <p role="status" className="text-sm empty:hidden">
              {aviso}
            </p>
          </div>
          <section aria-labelledby="horas-lancadas" className="flex flex-col gap-2 lg:col-span-3">
            <h2 id="horas-lancadas" className="font-heading text-xl font-medium">
              Suas horas
            </h2>
            {simulado && (
              <p role="status" className="text-sm empty:hidden">
                {daLista?.aviso ?? ""}
              </p>
            )}
            {apontamentos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma hora lançada ainda. O que você lançar aparece aqui, separado por dia.
              </p>
            ) : (
              <ListaDeApontamentos
                dias={agruparPorDia(apontamentos)}
                destaque={destaque}
                // Corrigir e excluir (#22) ainda não têm action: o menu só aparece na simulação.
                aoCorrigir={simulado ? setCorrigindo : undefined}
                aoExcluir={simulado ? setExcluindo : undefined}
              />
            )}
          </section>
          {simulado && (
            <>
              <DialogoCorrigirApontamento
                apontamento={corrigindo}
                corrigir={async (formData, original) => corrigirSimulado(formData, original)}
                aoFechar={(r) => {
                  setCorrigindo(null);
                  if (!r) return;
                  setSimulados((lista) => lista.map((a) => (a.id === r.apontamento.id ? r.apontamento : a)));
                  setDaLista({ id: r.apontamento.id, aviso: r.aviso });
                }}
              />
              <ConfirmarExcluirApontamento
                apontamento={excluindo}
                aoFechar={() => setExcluindo(null)}
                aoConfirmar={(a) => {
                  setExcluindo(null);
                  setSimulados((lista) => lista.filter((x) => x.id !== a.id));
                  setDaLista({ id: null, aviso: avisoDaExclusao(a) });
                }}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
