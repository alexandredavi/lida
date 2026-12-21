// Protótipo da #21 (iniciar e parar o timer): só alimenta /horas?estado=rodando fora da produção. A tela real lê o
// timer do banco. Quem usa o timer é a profissional da simulação, Juliana Toledo.

// Sem valor em R$ no cartão: a profissional só vê o próprio valor com a #26.
// ?estado=rodando: o timer da Juliana já corre no Portal de pedidos há 00:45:12 (AC-21.2: parar gera 0h45; AC-21.3:
// tentar outro projeto mostra o aviso). A simulação é em memória: recarregar volta ao começo.
export const TIMER_SIMULADO = {
  projetoId: "p-portal-pedidos",
  segundosRodando: 45 * 60 + 12,
};
