"use client";

import { useState } from "react";
import type { ResultadoLancarHoras } from "@/app/(app)/horas/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ProjetoParaApontar } from "@/lib/types/apontamento";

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
  const [data, setData] = useState(dataInicial);
  const [duracao, setDuracao] = useState("");
  const [descricao, setDescricao] = useState("");
  const [naoFaturavel, setNaoFaturavel] = useState(false);
  const [resultadoVisto, setResultadoVisto] = useState<ResultadoLancarHoras | null>(null);

  // No sucesso, limpa duração, descrição e a caixa. Projeto e data ficam: é comum lançar mais de uma coisa no dia.
  if (resultado !== resultadoVisto) {
    setResultadoVisto(resultado);
    if (resultado?.ok) {
      setDuracao("");
      setDescricao("");
      setNaoFaturavel(false);
    }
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

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="apontar-data">Data</Label>
              <Input
                id="apontar-data"
                name="data"
                inputMode="numeric"
                autoComplete="off"
                placeholder="dd/mm/aaaa"
                className="font-mono tabular-nums"
                value={data}
                aria-invalid={erros.data ? true : undefined}
                aria-describedby={erros.data ? "apontar-data-erro" : undefined}
                onChange={(e) => setData(e.target.value)}
              />
              <MensagemDoCampo id="apontar-data-erro" texto={erros.data} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="apontar-duracao">Duração</Label>
              <Input
                id="apontar-duracao"
                name="duracao"
                autoComplete="off"
                placeholder="2h30"
                className="font-mono tabular-nums"
                value={duracao}
                aria-invalid={erros.duracao ? true : undefined}
                aria-describedby={erros.duracao ? "apontar-duracao-erro" : undefined}
                onChange={(e) => setDuracao(e.target.value)}
              />
              <MensagemDoCampo id="apontar-duracao-erro" texto={erros.duracao} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="apontar-descricao">O que você fez</Label>
            <Textarea
              id="apontar-descricao"
              name="descricao"
              rows={3}
              placeholder="Reunião de kickoff com o cliente"
              value={descricao}
              aria-invalid={erros.descricao ? true : undefined}
              aria-describedby={erros.descricao ? "apontar-descricao-erro" : undefined}
              onChange={(e) => setDescricao(e.target.value)}
            />
            <MensagemDoCampo id="apontar-descricao-erro" texto={erros.descricao} />
          </div>

          {interno ? (
            <p className="text-sm text-muted-foreground">
              Projeto interno: as horas entram no pagamento e ficam fora da cobrança.
            </p>
          ) : (
            // O rótulo envolve a caixa: clicar no texto marca, e o leitor de tela lê o nome junto.
            <Label className="items-start font-normal leading-normal">
              <Checkbox
                name="naoFaturavel"
                value="on"
                checked={naoFaturavel}
                onCheckedChange={(marcado) => setNaoFaturavel(marcado === true)}
                aria-describedby="apontar-nao-faturavel-ajuda"
                className="mt-0.5"
              />
              <span className="flex flex-col gap-1">
                <span className="font-medium">Não faturável</span>
                <span id="apontar-nao-faturavel-ajuda" className="text-muted-foreground">
                  Entra no seu pagamento e fica fora da cobrança do cliente.
                </span>
              </span>
            </Label>
          )}

          <MensagemDoCampo id="apontar-erro-geral" texto={erroGeral ?? undefined} />
          <Button type="submit" disabled={enviando} className="self-start">
            Lançar horas
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function MensagemDoCampo({ id, texto }: { id: string; texto: string | undefined }) {
  if (!texto) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {texto}
    </p>
  );
}
