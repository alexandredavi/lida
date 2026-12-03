"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { convidarMock } from "@/lib/mocks/time";
import type { Papel } from "@/lib/types/acesso";
import type { Membro } from "@/lib/types/time";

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

type Retorno =
  | { tipo: "enviado"; email: string }
  | { tipo: "ja-no-time"; email: string }
  | { tipo: "convite-pendente"; email: string }
  | null;

export function FormConvite({
  time,
  primeiro,
  aoConvidar,
}: {
  time: Membro[];
  primeiro: boolean;
  aoConvidar: (novo: Membro) => void;
}) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState<Papel>("profissional");
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState<Retorno>(null);

  const recusado = retorno?.tipo === "ja-no-time" || retorno?.tipo === "convite-pendente";

  function convidar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setRetorno(null);
    setEnviando(true);
    // Simula a gravação do convite e o envio do e-mail.
    window.setTimeout(() => {
      const resultado = convidarMock(time, { nome, email, papel });
      setEnviando(false);
      if (!resultado.ok) {
        setRetorno({ tipo: resultado.motivo, email: resultado.email });
        return;
      }
      aoConvidar(resultado.membro);
      setRetorno({ tipo: "enviado", email: resultado.membro.email });
      setNome("");
      setEmail("");
    }, 500);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-lg font-semibold">
          {primeiro ? "Convide a primeira pessoa" : "Convidar pessoa"}
        </CardTitle>
        <CardDescription>O Lida manda um e-mail com o link para criar a senha. O link vale 7 dias.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={convidar} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="convite-nome">Nome</Label>
            <Input
              id="convite-nome"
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
              type="email"
              autoComplete="off"
              placeholder="nome@empresa.com.br"
              required
              disabled={enviando}
              aria-invalid={recusado || undefined}
              aria-describedby={recusado ? "convite-recusado" : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (recusado) setRetorno(null);
              }}
            />
            {retorno?.tipo === "ja-no-time" && (
              <p id="convite-recusado" role="alert" className="text-sm text-destructive">
                {retorno.email} já está no time. Nenhum convite foi enviado.
              </p>
            )}
            {retorno?.tipo === "convite-pendente" && (
              <p id="convite-recusado" role="alert" className="text-sm text-destructive">
                {retorno.email} já tem um convite pendente. Nenhum convite novo foi enviado.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="convite-papel">Papel</Label>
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
          <p role="status" className="text-sm">
            {retorno?.tipo === "enviado" && (
              <>
                Convite enviado para <span className="font-medium break-all">{retorno.email}</span>.
              </>
            )}
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
