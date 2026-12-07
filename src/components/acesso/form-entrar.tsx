"use client";

import { useActionState, useState } from "react";
import { entrar, type MotivoEntrar, type ResultadoEntrar } from "@/app/entrar/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TITULO_FALHA: Record<MotivoEntrar, string> = {
  "credenciais-invalidas": "E-mail ou senha incorretos",
  servico: "Não foi possível entrar agora",
  limite: "Muitas tentativas",
  desativado: "Acesso desativado",
};

export function FormEntrar() {
  const [resultado, acao, enviando] = useActionState<ResultadoEntrar | null, FormData>(entrar, null);
  // O e-mail fica no campo depois de uma falha; a senha é limpa (o formulário é zerado após a action).
  const [email, setEmail] = useState("");
  const falha = resultado && !resultado.ok ? resultado : null;

  return (
    <form action={acao} className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Entrar no Lida</h1>
        <p className="text-sm text-muted-foreground">Use o e-mail e a senha da sua conta do Lida.</p>
      </div>

      {falha && !enviando && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{TITULO_FALHA[falha.motivo]}</AlertTitle>
          <AlertDescription>{falha.erro}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nome@empresa.com.br"
            required
            disabled={enviando}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="senha">Senha</Label>
          <Input id="senha" name="senha" type="password" autoComplete="current-password" required disabled={enviando} />
        </div>
      </div>

      <Button type="submit" size="lg" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
