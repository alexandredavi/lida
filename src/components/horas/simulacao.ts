// O lançamento do protótipo (?estado= fora da produção): em memória, sem tocar o banco nem a sessão. Usa a mesma
// validação do domínio e os mesmos textos da action real.
import type { ResultadoLancarHoras } from "@/app/(app)/horas/actions";
import { validarApontamento } from "@/lib/domain/apontamentos";
import { avisoDoLancamento, textosDeValidacao } from "@/lib/textos-apontamento";
import type { ApontamentoNaLista, ProjetoParaApontar } from "@/lib/types/apontamento";

export function lancarSimulado(
  formData: FormData,
  projetos: ProjetoParaApontar[],
  pessoaId: string,
  total: number,
): { resultado: ResultadoLancarHoras; novo?: ApontamentoNaLista } {
  const texto = (campo: string) => String(formData.get(campo) ?? "");
  const validado = validarApontamento({
    projetoId: texto("projetoId"),
    data: texto("data"),
    duracao: texto("duracao"),
    descricao: texto("descricao"),
  });
  const projeto = validado.ok ? projetos.find((p) => p.id === validado.dados.projetoId) : undefined;
  if (!validado.ok || !projeto) {
    const campos = validado.ok ? { projeto: "vazio" as const } : validado.campos;
    return {
      resultado: { ok: false, motivo: "validacao", erro: "Confira os campos.", campos: textosDeValidacao(campos) },
    };
  }
  const comCliente = projeto.clienteNome !== null;
  const marcado = formData.get("naoFaturavel") !== null;
  const novo: ApontamentoNaLista = {
    id: `a-simulado-${total + 1}`,
    pessoaId,
    projetoId: projeto.id,
    data: validado.dados.data,
    minutos: validado.dados.minutos,
    descricao: validado.dados.descricao,
    faturavel: comCliente && !marcado,
    projetoNome: projeto.nome,
    clienteNome: projeto.clienteNome,
  };
  return {
    resultado: {
      ok: true,
      aviso: avisoDoLancamento({
        minutos: novo.minutos,
        projetoNome: projeto.nome,
        data: novo.data,
        marcadoNaoFaturavel: comCliente && marcado,
      }),
      apontamento: novo,
    },
    novo,
  };
}
