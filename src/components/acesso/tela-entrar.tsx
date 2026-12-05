import { FormEntrar } from "./form-entrar";
import { MolduraAcesso } from "./moldura-acesso";

export function TelaEntrar() {
  return (
    <MolduraAcesso
      lateral={
        <>
          <p className="font-heading text-xl font-medium">Apontamento de horas e fechamento do mês da equipe.</p>
          <p className="text-sm text-muted-foreground">
            O acesso é só por convite. Se você ainda não tem conta, peça um convite ao gestor da sua equipe.
          </p>
        </>
      }
    >
      <FormEntrar />
    </MolduraAcesso>
  );
}
