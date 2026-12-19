"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { reais } from "@/lib/formato";
import { avisoDoLancamento } from "@/lib/textos-apontamento";
import type { ApontamentoNaLista } from "@/lib/types/apontamento";
import type { ProjetoDoTimer } from "@/lib/types/timer";
import { OutroProjeto } from "./outro-projeto";
import { SeletorDeProjeto } from "./seletor-de-projeto";
import { minutosDoTimer, relogio, segundosDesde, valorAteAgora } from "./timer";
import { useAgoraEmSegundos, useTimerGuardado } from "./timer-simulado";

// O timer (#21), na forma da assinatura do DS: o cartão de ponto. Parado, pede o projeto e começa em 00:00:00
// (AC-21.1). Rodando, mostra o tempo grande e quanto ele já rendeu; parar com a descrição gera o apontamento de
// hoje (AC-21.2). Só um por vez (AC-21.3). O início fica guardado: recarregar não zera (AC-21.4).
// Na simulação do protótipo, o timer fica no localStorage (`chave`); a tela real o guarda no banco.
export function CartaoDePonto({
  projetos,
  chave,
  semente,
  hoje,
  pessoaId,
  aoParar,
}: {
  projetos: ProjetoDoTimer[];
  chave: string;
  // ?estado=rodando: o timer que já corre quando a página abre pela primeira vez.
  semente: { projetoId: string; segundosRodando: number; descricao: string } | null;
  // aaaa-mm-dd: o dia do apontamento gerado.
  hoje: string;
  pessoaId: string;
  aoParar: (apontamento: ApontamentoNaLista) => void;
}) {
  const { guardado, semNada, guardar } = useTimerGuardado(chave);
  const agora = useAgoraEmSegundos();
  const [projetoId, setProjetoId] = useState<string | null>(projetos.length === 1 ? projetos[0].id : null);
  const [erroDoProjeto, setErroDoProjeto] = useState<string | undefined>();
  const [erroDaDescricao, setErroDaDescricao] = useState<string | undefined>();
  const [aviso, setAviso] = useState("");

  // Primeira abertura de ?estado=rodando: o timer já corria antes de a página abrir.
  useEffect(() => {
    if (!semNada || !semente) return;
    const inicio = new Date(Date.now() - semente.segundosRodando * 1000).toISOString();
    guardar({ projetoId: semente.projetoId, iniciadoEm: inicio, descricao: semente.descricao });
  }, [semNada, semente, guardar]);

  const rodando = guardado ? (projetos.find((p) => p.id === guardado.projetoId) ?? null) : null;
  const segundos = guardado && agora !== null ? segundosDesde(guardado.iniciadoEm, agora) : 0;

  function iniciar() {
    if (!projetoId) {
      setErroDoProjeto("Escolha o projeto.");
      return;
    }
    setErroDoProjeto(undefined);
    setAviso("");
    guardar({ projetoId, iniciadoEm: new Date().toISOString(), descricao: "" });
  }

  function parar() {
    if (!guardado || !rodando) return;
    const descricao = guardado.descricao.trim();
    if (!descricao) {
      setErroDaDescricao("Escreva o que você fez. O timer continua contando.");
      return;
    }
    setErroDaDescricao(undefined);
    const minutos = minutosDoTimer(segundos);
    guardar(null);
    if (minutos === 0) {
      setAviso(`Timer parado em ${relogio(segundos)}. Menos de um minuto não vira apontamento: nada foi lançado.`);
      return;
    }
    const novo: ApontamentoNaLista = {
      id: `t-simulado-${guardado.iniciadoEm}`,
      pessoaId,
      projetoId: rodando.id,
      data: hoje,
      minutos,
      descricao,
      faturavel: rodando.clienteNome !== null,
      projetoNome: rodando.nome,
      clienteNome: rodando.clienteNome,
    };
    aoParar(novo);
    setAviso(
      `Timer parado em ${relogio(segundos)}. ${avisoDoLancamento({
        minutos,
        projetoNome: rodando.nome,
        data: hoje,
        marcadoNaoFaturavel: false,
      })}`,
    );
  }

  return (
    <Card aria-label="Timer">
      <CardHeader>
        {rodando ? (
          <>
            <CardDescription>Rodando · {rodando.clienteNome ?? "Interno"}</CardDescription>
            <CardTitle className="text-lg font-semibold">{rodando.nome}</CardTitle>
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
              rodando ? "" : "text-muted-foreground"
            }`}
          >
            {relogio(segundos)}
          </p>
          {rodando && rodando.valorHoraCentavos !== null && (
            <p className="text-xl text-muted-foreground">
              <span className="font-mono tabular-nums">{reais(valorAteAgora(segundos, rodando.valorHoraCentavos))}</span>{" "}
              até agora
            </p>
          )}
        </div>

        {guardado === undefined ? null : rodando && guardado ? (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="timer-descricao">O que você está fazendo</Label>
              <Input
                id="timer-descricao"
                autoComplete="off"
                placeholder="Ajuste no layout da vitrine"
                value={guardado.descricao}
                aria-invalid={erroDaDescricao ? true : undefined}
                aria-describedby={erroDaDescricao ? "timer-descricao-erro" : undefined}
                onChange={(e) => guardar({ ...guardado, descricao: e.target.value })}
              />
              {erroDaDescricao && (
                <p id="timer-descricao-erro" role="alert" className="text-sm text-destructive">
                  {erroDaDescricao}
                </p>
              )}
            </div>
            <Button type="button" size="lg" className="self-start" onClick={parar}>
              Parar timer
            </Button>
            <Separator />
            <OutroProjeto projetos={projetos.filter((p) => p.id !== rodando.id)} rodandoEm={rodando.nome} />
          </>
        ) : (
          <>
            <SeletorDeProjeto
              id="timer-projeto"
              rotulo="Projeto"
              projetos={projetos}
              valor={projetoId}
              aoEscolher={(id) => {
                setProjetoId(id);
                setErroDoProjeto(undefined);
              }}
              erro={erroDoProjeto}
            />
            <Button type="button" size="lg" className="self-start" onClick={iniciar}>
              Iniciar timer
            </Button>
          </>
        )}

        <p role="status" className="text-sm empty:hidden">
          {aviso}
        </p>
      </CardContent>
    </Card>
  );
}
