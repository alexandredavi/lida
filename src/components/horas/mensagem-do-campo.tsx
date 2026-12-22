// O texto de erro junto de um campo da área de horas (#20, #21): some quando não há erro.
export function MensagemDoCampo({ id, texto }: { id: string; texto: string | undefined }) {
  if (!texto) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {texto}
    </p>
  );
}
