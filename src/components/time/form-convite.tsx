"use client";

import { useActionState, useState } from "react";
import { convidarPessoa } from "@/app/(app)/time/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Papel } from "@/lib/types/acesso";

const PAPEIS: { value: Papel; label: string; explica: string }[] = [
  {
    value: "profissional",
    label: "Profissional",
    explica: "Aponta as próprias horas e vê só o próprio valor do mês.",
  },
  {
    value: "gestor",
    label: "Gestor",
    explica: "Vê as horas de todos, define valores, fecha o mês e convida pessoas.",
  },
];

export function FormConvite({ primeiro }: { primeiro: boolean }) {
  const [resultado, acao, enviando] = useActionState(convidarPessoa, null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState<Papel>("profissional");
  const [editadoDepoisDoErro, setEditadoDepoisDoErro] = useState(false);
  const [resultadoVisto, setResultadoVisto] = useState<typeof resultado>(null);

  // Quando a action responde: limpa os campos no sucesso e volta a mostrar o erro do e-mail.
  if (resultado !== resultadoVisto) {
    setResultadoVisto(resultado);
    setEditadoDepoisDoErro(false);
    if (resultado?.ok) {
      setNome("");
      setEmail("");
    }
  }

  const erro = resultado && !resultado.ok ? resultado : null;
  const erroDoEmail = erro && (erro.motivo === "ja-no-time" || erro.motivo === "convite-pendente") && !editadoDepoisDoErro;
  const erroGeral = erro && !erroDoEmail && !editadoDepoisDoErro && erro.motivo !== "validacao" ? erro : null;
  const erroValidacao = erro && erro.motivo === "validacao" && !editadoDepoisDoErro ? erro : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-lg font-semibold">
          {primeiro ? "Convide a primeira pessoa" : "Convidar pessoa"}
        </CardTitle>
        <CardDescription>O Lida manda um e-mail com o link para criar a senha. O link vale 7 dias.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={acao} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="convite-nome">Nome</Label>
            <Input
              id="convite-nome"
              name="nome"
              autoComplete="off"
              placeholder="Como a pessoa aparece no time"
              required
              disabled={enviando}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="convite-email">E-mail</Label>
            <Input
              id="convite-email"
              name="email"
              type="email"
              autoComplete="off"
              placeholder="nome@empresa.com.br"
              required
              disabled={enviando}
              aria-invalid={erroDoEmail || undefined}
              aria-describedby={erroDoEmail ? "convite-recusado" : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEditadoDepoisDoErro(true);
              }}
            />
            {erroDoEmail && (
              <p id="convite-recusado" role="alert" className="text-sm text-destructive">
                {erro.erro}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="convite-papel">Papel</Label>
            <input type="hidden" name="papel" value={papel} />
            <Select
              items={PAPEIS}
              value={papel}
              onValueChange={(v) => v && setPapel(v as Papel)}
              disabled={enviando}
            >
              <SelectTrigger id="convite-papel" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAPEIS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{PAPEIS.find((p) => p.value === papel)?.explica}</p>
          </div>
          <Button type="submit" disabled={enviando} className="self-start">
            {enviando ? "Enviando convite…" : "Enviar convite"}
          </Button>
          {(erroGeral || erroValidacao) && (
            <p role="alert" className="text-sm text-destructive">
              {(erroGeral ?? erroValidacao)?.erro}
            </p>
          )}
          <p role="status" className="text-sm">
            {resultado?.ok && (
              <>
                Convite enviado para <span className="font-medium break-all">{resultado.email}</span>.
              </>
            )}
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
