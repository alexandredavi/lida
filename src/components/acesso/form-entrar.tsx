"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { autenticarMock } from "@/lib/mocks/acesso";
import { gravarSessao } from "./sessao";

export type EstadoEntrar = "padrao" | "carregando" | "erro";

type Falha = "credenciais" | "servico" | null;

export function FormEntrar({ estado = "padrao" }: { estado?: EstadoEntrar }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(estado === "carregando");
  const [falha, setFalha] = useState<Falha>(estado === "erro" ? "servico" : null);

  function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setFalha(null);
    setEnviando(true);
    // Simula a ida à solução de autenticação.
    window.setTimeout(() => {
      const resultado = autenticarMock(email, senha);
      if (resultado.ok) {
        gravarSessao(resultado.pessoa);
        router.push("/inicio");
        return;
      }
      setEnviando(false);
      setSenha("");
      setFalha("credenciais");
    }, 600);
  }

  return (
    <form onSubmit={entrar} className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Entrar no Lida</h1>
        <p className="text-sm text-muted-foreground">Use o e-mail e a senha da sua conta do Lida.</p>
      </div>

      {falha === "credenciais" && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>E-mail ou senha incorretos</AlertTitle>
          <AlertDescription>Confira os dois campos e tente de novo.</AlertDescription>
        </Alert>
      )}

      {falha === "servico" && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Não foi possível entrar agora</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            O Lida não respondeu. Seus dados estão seguros; tente de novo em alguns segundos.
            <Button type="button" variant="outline" size="sm" onClick={() => setFalha(null)}>
              Tentar de novo
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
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
          <Input
            id="senha"
            type="password"
            autoComplete="current-password"
            required
            disabled={enviando}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>
      </div>

      <Button type="submit" size="lg" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
