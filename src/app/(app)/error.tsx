"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function ErroDaPagina({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-start gap-3 px-6 py-8">
      <Alert variant="destructive">
        <AlertTitle>Não foi possível carregar esta página</AlertTitle>
        <AlertDescription>O Lida não respondeu. Nada foi perdido; tente de novo.</AlertDescription>
      </Alert>
      <Button variant="outline" size="sm" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  );
}
