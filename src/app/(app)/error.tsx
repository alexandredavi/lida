"use client";

import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { Button } from "@/components/ui/button";

export default function ErroDaPagina({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AvisoErroDaPagina>
      <Button variant="outline" size="sm" onClick={reset}>
        Tentar de novo
      </Button>
    </AvisoErroDaPagina>
  );
}
