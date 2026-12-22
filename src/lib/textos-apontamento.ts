// Os textos de tela do lançamento de horas (#20), em PT-BR: a action e a simulação do protótipo dizem a mesma
// coisa. O domínio só devolve códigos por campo; quem traduz é daqui.
import { type CodigosPorCampo, duracaoCurta } from "@/lib/domain/apontamentos";
import { dataDoIso } from "@/lib/formato";

export type ErrosDoApontamento = Partial<Record<"projeto" | "data" | "duracao" | "descricao", string>>;

export function textosDeValidacao(campos: CodigosPorCampo): ErrosDoApontamento {
  const textos: ErrosDoApontamento = {};
  if (campos.projeto) textos.projeto = "Escolha o projeto.";
  if (campos.data) {
    textos.data = campos.data === "vazio" ? "Informe a data." : "Use a data no formato dd/mm/aaaa.";
  }
  if (campos.duracao === "vazio") textos.duracao = "Informe a duração. Ex.: 2h30.";
  else if (campos.duracao === "formato") textos.duracao = "Não entendi a duração. Escreva como 2h30, 45min ou 1,5.";
  else if (campos.duracao === "zero") textos.duracao = "A duração precisa ser maior que zero.";
  else if (campos.duracao === "limite") textos.duracao = "A duração passa de 24h num dia só.";
  if (campos.descricao) {
    textos.descricao = campos.descricao === "vazio" ? "Escreva o que você fez." : "A descrição passa de 500 caracteres.";
  }
  return textos;
}

// "2h30 lançadas em Portal, 02/12/2026." O ", como não faturável" só entra quando a pessoa marcou a caixa num
// projeto com cliente (no interno, tudo já fica fora da cobrança).
export function avisoDoLancamento(dados: {
  minutos: number;
  projetoNome: string;
  data: string;
  marcadoNaoFaturavel: boolean;
}): string {
  return `${duracaoCurta(dados.minutos)} lançadas em ${dados.projetoNome}, ${dataDoIso(dados.data)}${
    dados.marcadoNaoFaturavel ? ", como não faturável" : ""
  }.`;
}

type ResumoDoApontamento = { minutos: number; projetoNome: string; data: string };

// "Portal de pedidos, 02/12/2026, 2h30": como a confirmação e os avisos da #22 nomeiam um apontamento.
export function resumoDoApontamento(a: ResumoDoApontamento): string {
  return `${a.projetoNome}, ${dataDoIso(a.data)}, ${duracaoCurta(a.minutos)}`;
}

// #22: "Apontamento corrigido: Portal de pedidos, 02/12/2026, 3h00."
export function avisoDaCorrecao(a: ResumoDoApontamento): string {
  return `Apontamento corrigido: ${resumoDoApontamento(a)}.`;
}

// #22: "Apontamento excluído: Portal de pedidos, 02/12/2026, 2h30. Ele sai do fechamento do mês."
export function avisoDaExclusao(a: ResumoDoApontamento): string {
  return `Apontamento excluído: ${resumoDoApontamento(a)}. Ele sai do fechamento do mês.`;
}
