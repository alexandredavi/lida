import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// O aviso de "página não carregou", com a ação de tentar de novo. Usado pelo error.tsx do grupo (app)
// e pelo ?estado=erro dos protótipos, que não podem lançar erro para mostrá-lo.
export function AvisoErroDaPagina({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-start gap-3 px-6 py-8">
      <Alert variant="destructive">
        <AlertTitle>Não foi possível carregar esta página</AlertTitle>
        <AlertDescription>O Lida não respondeu. Nada foi perdido; tente de novo.</AlertDescription>
      </Alert>
      {children}
    </div>
  );
}
