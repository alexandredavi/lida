// Timer (#21, CAP-4): o tempo que corre enquanto a pessoa trabalha num projeto. Só um rodando por pessoa. Ao parar,
// vira um apontamento de hoje (src/lib/types/apontamento.ts) com a duração medida, arredondada ao minuto.
import type { ProjetoParaApontar } from "./apontamento";

export type TimerRodando = {
  // O id do Projeto em que o timer corre.
  projetoId: string;
  projetoNome: string;
  // null: projeto interno.
  clienteNome: string | null;
  // Quando começou (ISO 8601, UTC), medido no servidor.
  iniciadoEm: string;
  // Segundos desde o início, medidos no servidor na hora da leitura. A tela soma o tempo desde que montou, sem
  // depender do relógio do computador da pessoa. A descrição não é guardada no banco: só chega ao parar.
  segundos: number;
};

// Um projeto onde o timer pode correr: os mesmos do lançamento manual, com o valor pago vigente hoje para a
// pessoa, em centavos por hora. null: o cartão não mostra quanto o tempo rendeu. Na #21 é sempre null, porque a
// profissional não vê o próprio valor (decisão da #18); a #26 o preenche quando liberar o "meu valor".
export type ProjetoDoTimer = ProjetoParaApontar & { valorHoraCentavos: number | null };
