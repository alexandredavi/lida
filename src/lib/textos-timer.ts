// Os textos de tela do timer (#21), em PT-BR: a action e a simulação do protótipo dizem a mesma coisa. O domínio só
// devolve códigos (o desfecho de parar); quem traduz é daqui.
import { type DesfechoSemLancamento, relogio } from "@/lib/domain/timer";
import { avisoDoLancamento } from "@/lib/textos-apontamento";

export const ERRO_DA_DESCRICAO = {
  vazio: "Escreva o que você fez. O timer continua contando.",
  limite: "A descrição passa de 500 caracteres.",
} as const;

export const JA_RODANDO_DETALHE = "Pare esse timer antes de iniciar outro. Ele continua contando.";

export function erroJaRodando(projetoNome: string): string {
  return `Já há um timer rodando em ${projetoNome}`;
}

// "Timer parado em 00:45:12. 0h45 lançadas em Portal de pedidos, 19/12/2026."
export function avisoDoTimerLancado(dados: { segundos: number; minutos: number; projetoNome: string; data: string }): string {
  return `Timer parado em ${relogio(dados.segundos)}. ${avisoDoLancamento({
    minutos: dados.minutos,
    projetoNome: dados.projetoNome,
    data: dados.data,
    marcadoNaoFaturavel: false,
  })}`;
}

// Parou, mas nada foi lançado: diz o tempo medido e por quê.
export function avisoDoTimerSemLancamento(desfecho: DesfechoSemLancamento, segundos: number, projetoNome: string): string {
  const parado = `Timer parado em ${relogio(segundos)}.`;
  switch (desfecho) {
    case "curto":
      return `${parado} Menos de um minuto não vira apontamento: nada foi lançado.`;
    case "longo":
      return `${parado} Mais de 24h não vira apontamento: nada foi lançado. Lance as horas à mão.`;
    case "nao-alocada":
      return `${parado} Você não está mais em ${projetoNome}: nada foi lançado.`;
    case "projeto-arquivado":
      return `${parado} ${projetoNome} foi arquivado: nada foi lançado.`;
    case "pessoa-inativa":
      return `${parado} Sua conta está inativa: nada foi lançado.`;
  }
}
