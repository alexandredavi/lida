"use client";

import { useActionState, useState } from "react";
import type { ResultadoIniciarTimer, ResultadoPararTimer } from "@/app/(app)/horas/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { relogio, valorAteAgora } from "@/lib/domain/timer";
import { reais } from "@/lib/formato";
import type { Apontamento } from "@/lib/types/apontamento";
import type { ProjetoDoTimer, TimerRodando } from "@/lib/types/timer";
import { chaveDaDescricao, useDescricaoGuardada } from "./descricao-guardada";
import { MensagemDoCampo } from "./mensagem-do-campo";
import { OutroProjeto } from "./outro-projeto";
import { SeletorDeProjeto } from "./seletor-de-projeto";
import { useSegundosCorrendo } from "./use-segundos-correndo";

export type AcaoIniciarTimer = (anterior: ResultadoIniciarTimer | null, formData: FormData) => Promise<ResultadoIniciarTimer>;
export type AcaoPararTimer = (anterior: ResultadoPararTimer | null, formData: FormData) => Promise<ResultadoPararTimer>;

type Mensagens = { aviso?: string; erro?: string; projeto?: string; descricao?: string };

// O timer (#21), na forma da assinatura do DS: o cartão de ponto. Parado, pede o projeto e começa em 00:00:00
// (AC-21.1). Rodando, mostra o tempo grande; parar com a descrição gera o apontamento de hoje (AC-21.2). Só um por
// vez (AC-21.3). O início fica no servidor: recarregar não zera (AC-21.4). As ações chegam por prop: as server
// actions na tela real, as da simulação em memória com ?estado=.
export function CartaoDePonto({
  projetos,
  timer,
  iniciar,
  parar,
  aoParar,
}: {
  // Os projetos onde o timer pode começar.
  projetos: ProjetoDoTimer[];
  // O timer que corre (lido no servidor), ou null.
  timer: TimerRodando | null;
  iniciar: AcaoIniciarTimer;
  parar: AcaoPararTimer;
  // O apontamento gerado ao parar (null quando nada foi lançado), para a lista o destacar, e o aviso do desfecho,
  // para a tela mostrá-lo mesmo quando o cartão some (a pessoa saiu do último projeto).
  aoParar: (apontamento: Apontamento | null, aviso: string) => void;
}) {
  const segundos = useSegundosCorrendo(timer);
  const [projetoId, setProjetoId] = useState<string | null>(projetos.length === 1 ? projetos[0].id : null);
  const [mensagens, setMensagens] = useState<Mensagens>({});
  const chave = timer ? chaveDaDescricao(timer.iniciadoEm) : "lida-timer-descricao:parado";
  const [descricao, guardarDescricao, esquecerDescricao] = useDescricaoGuardada(chave);

  const [, executarIniciar, iniciando] = useActionState<ResultadoIniciarTimer | null, FormData>(async (anterior, formData) => {
    setMensagens({});
    const resultado = await iniciar(anterior, formData);
    if (!resultado.ok) {
      setMensagens(resultado.campos.projeto ? { projeto: resultado.campos.projeto } : { erro: resultado.erro });
    }
    return resultado;
  }, null);

  const [, executarParar, parando] = useActionState<ResultadoPararTimer | null, FormData>(async (anterior, formData) => {
    const resultado = await parar(anterior, formData);
    if (resultado.ok) {
      esquecerDescricao();
      setMensagens({ aviso: resultado.aviso });
      aoParar(resultado.apontamento, resultado.aviso);
    } else {
      setMensagens(resultado.campos.descricao ? { descricao: resultado.campos.descricao } : { erro: resultado.erro });
    }
    return resultado;
  }, null);

  const valorHora = timer ? (projetos.find((p) => p.id === timer.projetoId)?.valorHoraCentavos ?? null) : null;

  return (
    <Card aria-label="Timer">
      <CardHeader>
        {timer ? (
          <>
            <CardDescription>Rodando · {timer.clienteNome ?? "Interno"}</CardDescription>
            <CardTitle className="text-lg font-semibold">{timer.projetoNome}</CardTitle>
          </>
        ) : (
          <>
            <CardTitle className="text-lg font-semibold">Nenhum timer rodando</CardTitle>
            <CardDescription>Comece quando começar a trabalhar. Ao parar, o tempo vira um apontamento de hoje.</CardDescription>
          </>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <p
            role="timer"
            aria-label="Tempo do timer"
            className={`font-mono text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl ${
              timer ? "" : "text-muted-foreground"
            }`}
          >
            {relogio(timer ? segundos : 0)}
          </p>
          {timer && valorHora !== null && (
            <p className="text-xl text-muted-foreground">
              <span className="font-mono tabular-nums">{reais(valorAteAgora(segundos, valorHora))}</span> até agora
            </p>
          )}
        </div>

        {timer ? (
          <>
            <form action={executarParar} className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <Label htmlFor="timer-descricao">O que você está fazendo</Label>
                <Input
                  id="timer-descricao"
                  name="descricao"
                  autoComplete="off"
                  placeholder="Ajuste no layout da vitrine"
                  value={descricao}
                  aria-invalid={mensagens.descricao ? true : undefined}
                  aria-describedby={mensagens.descricao ? "timer-descricao-erro" : undefined}
                  onChange={(e) => guardarDescricao(e.target.value)}
                />
                <MensagemDoCampo id="timer-descricao-erro" texto={mensagens.descricao} />
              </div>
              <MensagemDoCampo id="timer-erro" texto={mensagens.erro} />
              <Button type="submit" size="lg" className="self-start" disabled={parando}>
                Parar timer
              </Button>
            </form>
            <Separator />
            <OutroProjeto projetos={projetos.filter((p) => p.id !== timer.projetoId)} iniciar={iniciar} />
          </>
        ) : (
          <form action={executarIniciar} className="flex flex-col gap-6">
            <input type="hidden" name="projetoId" value={projetoId ?? ""} />
            <SeletorDeProjeto
              id="timer-projeto"
              rotulo="Projeto"
              projetos={projetos}
              valor={projetoId}
              aoEscolher={(id) => {
                setProjetoId(id);
                setMensagens((m) => ({ ...m, projeto: undefined }));
              }}
              erro={mensagens.projeto}
            />
            <MensagemDoCampo id="timer-erro" texto={mensagens.erro} />
            <Button type="submit" size="lg" className="self-start" disabled={iniciando || projetos.length === 0}>
              Iniciar timer
            </Button>
          </form>
        )}

        <p role="status" className="text-sm empty:hidden">
          {timer ? "" : (mensagens.aviso ?? "")}
        </p>
      </CardContent>
    </Card>
  );
}
