"use client";

import { useState } from "react";
import type { ResultadoLancarHoras } from "@/app/(app)/horas/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ProjetoParaApontar } from "@/lib/types/apontamento";
import { CamposDoApontamento, type ValoresDoApontamento } from "./campos-do-apontamento";
import { MensagemDoCampo } from "./mensagem-do-campo";

// O formulário de um apontamento (#20). Só oferece os projetos ativos em que a pessoa está alocada. A validação é
// do servidor: o resultado da action traz um texto por campo, e o que foi digitado fica quando ela falha.
export function FormApontamento({
  projetos,
  dataInicial,
  resultado,
  executar,
  enviando,
}: {
  projetos: ProjetoParaApontar[];
  // dd/mm/aaaa: o dia de hoje.
  dataInicial: string;
  resultado: ResultadoLancarHoras | null;
  executar: (formData: FormData) => void;
  enviando: boolean;
}) {
  const [projetoId, setProjetoId] = useState<string | null>(projetos.length === 1 ? projetos[0].id : null);
  const [valores, setValores] = useState<ValoresDoApontamento>({
    data: dataInicial,
    duracao: "",
    descricao: "",
    naoFaturavel: false,
  });
  const [resultadoVisto, setResultadoVisto] = useState<ResultadoLancarHoras | null>(null);

  // No sucesso, limpa duração, descrição e a caixa. Projeto e data ficam: é comum lançar mais de uma coisa no dia.
  if (resultado !== resultadoVisto) {
    setResultadoVisto(resultado);
    if (resultado?.ok) setValores((v) => ({ ...v, duracao: "", descricao: "", naoFaturavel: false }));
  }

  const erros = resultado && !resultado.ok ? resultado.campos : {};
  const erroGeral = resultado && !resultado.ok && Object.keys(resultado.campos).length === 0 ? resultado.erro : null;
  const projeto = projetos.find((p) => p.id === projetoId) ?? null;
  const interno = projeto !== null && projeto.clienteNome === null;
  const itens = projetos.map((p) => ({ value: p.id, label: `${p.nome} · ${p.clienteNome ?? "Interno"}` }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Novo apontamento</CardTitle>
        <CardDescription>Uma entrada por atividade. Ela entra no fechamento do mês.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={executar} aria-label="Lançar horas" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="apontar-projeto">Projeto</Label>
            <input type="hidden" name="projetoId" value={projetoId ?? ""} />
            <Select items={itens} value={projetoId} onValueChange={(valor) => setProjetoId(valor as string | null)}>
              <SelectTrigger
                id="apontar-projeto"
                className="w-full"
                aria-invalid={erros.projeto ? true : undefined}
                aria-describedby={erros.projeto ? "apontar-projeto-erro" : undefined}
              >
                <SelectValue placeholder="Escolha o projeto" />
              </SelectTrigger>
              <SelectContent>
                {itens.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <MensagemDoCampo id="apontar-projeto-erro" texto={erros.projeto} />
          </div>

          <CamposDoApontamento prefixo="apontar" valores={valores} aoMudar={setValores} erros={erros} interno={interno} />

          <MensagemDoCampo id="apontar-erro-geral" texto={erroGeral ?? undefined} />
          <Button type="submit" disabled={enviando} className="self-start">
            Lançar horas
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
