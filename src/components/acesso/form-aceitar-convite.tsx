"use client";

import { useActionState } from "react";
import { aceitarConvite, type ResultadoAceitar } from "@/app/convite/[token]/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ConviteAberto } from "@/lib/types/convite";

const SENHA_MINIMA = 8;
const PAPEL = { gestor: "gestor", profissional: "profissional" } as const;

export function FormAceitarConvite({ convite, token }: { convite: ConviteAberto; token: string }) {
  const [resultado, enviar, pendente] = useActionState<ResultadoAceitar | null, FormData>(aceitarConvite, null);
  const falha = resultado && !resultado.ok ? resultado : null;
  const erroSenha = falha?.motivo === "senha-curta" ? falha.erro : null;
  const erroConfirmacao = falha?.motivo === "senhas-diferentes" ? falha.erro : null;
  const erroGeral = falha && (falha.motivo === "convite-invalido" || falha.motivo === "servico") ? falha.erro : null;

  return (
    <form action={enviar} noValidate className="flex w-full max-w-sm flex-col gap-6">
      <input type="hidden" name="token" value={token} />
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Crie a sua senha</h1>
        <p className="text-sm text-muted-foreground">Você entra no Lida como {PAPEL[convite.papel]}, com o e-mail</p>
        <p className="text-sm font-medium break-words">{convite.email}</p>
      </div>

      {erroGeral && (
        <Alert variant="destructive">
          <AlertDescription>{erroGeral}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            name="senha"
            type="password"
            autoComplete="new-password"
            required
            disabled={pendente}
            aria-invalid={erroSenha ? true : undefined}
            aria-describedby="senha-regra"
          />
          {erroSenha ? (
            <p id="senha-regra" role="alert" className="text-sm text-destructive">
              {erroSenha}
            </p>
          ) : (
            <p id="senha-regra" className="text-xs text-muted-foreground">
              Pelo menos {SENHA_MINIMA} caracteres.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmacao">Repita a senha</Label>
          <Input
            id="confirmacao"
            name="confirmacao"
            type="password"
            autoComplete="new-password"
            required
            disabled={pendente}
            aria-invalid={erroConfirmacao ? true : undefined}
            aria-describedby={erroConfirmacao ? "confirmacao-erro" : undefined}
          />
          {erroConfirmacao && (
            <p id="confirmacao-erro" role="alert" className="text-sm text-destructive">
              {erroConfirmacao}
            </p>
          )}
        </div>
      </div>

      <Button type="submit" size="lg" disabled={pendente}>
        {pendente ? "Criando conta…" : "Criar senha e entrar"}
      </Button>
    </form>
  );
}
