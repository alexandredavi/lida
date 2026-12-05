"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ConviteAberto } from "@/lib/types/convite";

const SENHA_MINIMA = 8;
const PAPEL = { gestor: "gestor", profissional: "profissional" } as const;

type Falha = { campo: "senha" | "confirmacao"; mensagem: string };

// Protótipo: a conta é "criada" em memória e a tela segue para o Time simulado.
// O /fsf:dev troca o onSubmit por uma server action que cria a conta, entra e vai para /inicio.
export function FormAceitarConvite({ convite }: { convite: ConviteAberto }) {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [falha, setFalha] = useState<Falha | null>(null);
  const [enviando, setEnviando] = useState(false);

  function criar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (senha.length < SENHA_MINIMA) {
      setFalha({ campo: "senha", mensagem: `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` });
      return;
    }
    if (confirmacao !== senha) {
      setFalha({ campo: "confirmacao", mensagem: "As duas senhas não são iguais. Digite de novo." });
      return;
    }
    setFalha(null);
    setEnviando(true);
    router.push("/time?estado=aceito");
  }

  return (
    <form onSubmit={criar} noValidate className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Crie a sua senha</h1>
        <p className="text-sm text-muted-foreground">Você entra no Lida como {PAPEL[convite.papel]}, com o e-mail</p>
        <p className="text-sm font-medium break-words">{convite.email}</p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            name="senha"
            type="password"
            autoComplete="new-password"
            required
            disabled={enviando}
            aria-invalid={falha?.campo === "senha" || undefined}
            aria-describedby="senha-regra"
            value={senha}
            onChange={(e) => {
              setSenha(e.target.value);
              if (falha?.campo === "senha") setFalha(null);
            }}
          />
          {falha?.campo === "senha" ? (
            <p id="senha-regra" role="alert" className="text-sm text-destructive">
              {falha.mensagem}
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
            disabled={enviando}
            aria-invalid={falha?.campo === "confirmacao" || undefined}
            aria-describedby={falha?.campo === "confirmacao" ? "confirmacao-erro" : undefined}
            value={confirmacao}
            onChange={(e) => {
              setConfirmacao(e.target.value);
              if (falha?.campo === "confirmacao") setFalha(null);
            }}
          />
          {falha?.campo === "confirmacao" && (
            <p id="confirmacao-erro" role="alert" className="text-sm text-destructive">
              {falha.mensagem}
            </p>
          )}
        </div>
      </div>

      <Button type="submit" size="lg" disabled={enviando}>
        {enviando ? "Criando a conta…" : "Criar senha e entrar"}
      </Button>
    </form>
  );
}
