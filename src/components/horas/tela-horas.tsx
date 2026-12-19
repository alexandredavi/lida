"use client";

import { useState } from "react";
import { EstadoVazio } from "@/components/estados/estado-vazio";
import { dataDoIso } from "@/lib/formato";
import type { Apontamento, ProjetoParaApontar } from "@/lib/types/apontamento";
import { agruparPorDia, duracaoCurta } from "./apontar";
import { FormApontamento } from "./form-apontamento";
import { ListaDeApontamentos } from "./lista-de-apontamentos";

// Apontar horas (#20): o formulário de lançamento e as horas já lançadas, por dia. Só existe na simulação
// (?estado=) até o /fsf:dev: lançar é em memória e não toca o banco.
export function TelaHoras({
  pessoaId,
  projetos,
  apontamentos: iniciais,
  hoje,
}: {
  pessoaId: string;
  // Só os projetos ativos em que a pessoa está alocada.
  projetos: ProjetoParaApontar[];
  apontamentos: Apontamento[];
  // aaaa-mm-dd: o dia que o formulário sugere.
  hoje: string;
}) {
  const [apontamentos, setApontamentos] = useState(iniciais);
  const [aviso, setAviso] = useState("");
  const [destaque, setDestaque] = useState<string | null>(null);

  function lancar(novo: Omit<Apontamento, "id">) {
    const id = `a-simulado-${apontamentos.length + 1}`;
    setApontamentos([{ ...novo, id }, ...apontamentos]);
    setDestaque(id);
    const projeto = projetos.find((p) => p.id === novo.projetoId);
    setAviso(
      `${duracaoCurta(novo.minutos)} lançadas em ${projeto?.nome ?? "projeto"}, ${dataDoIso(novo.data)}${
        novo.faturavel || !projeto?.clienteNome ? "" : ", como não faturável"
      }.`,
    );
  }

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
            <FormApontamento projetos={projetos} pessoaId={pessoaId} dataInicial={dataDoIso(hoje)} aoSalvar={lancar} />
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
              <ListaDeApontamentos dias={agruparPorDia(apontamentos)} projetos={projetos} destaque={destaque} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
