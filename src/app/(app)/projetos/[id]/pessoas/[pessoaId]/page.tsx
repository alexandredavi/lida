import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { TelaValorHora, ValorHoraCarregando } from "@/components/projetos/tela-valor-hora";
import { buttonVariants } from "@/components/ui/button";
import { getDb } from "@/db";
import { obterValorHoraDaPessoa } from "@/lib/domain/valores-hora";
import { dataCompleta, hojeIso } from "@/lib/formato";
import { ALOCACOES_SIMULADAS, TIME_SIMULADO } from "@/lib/mocks/alocacoes";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { VALORES_HORA_SIMULADOS } from "@/lib/mocks/valores-hora";
import { comoNoPrototipo, prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Valor hora · Lida" };

// O valor hora de uma pessoa num projeto (#18 e #19). Só o gestor a abre, e a barreira é a do servidor (AC-18.4).
export default function ValorHoraPage({ params, searchParams }: PageProps<"/projetos/[id]/pessoas/[pessoaId]">) {
  return (
    <Suspense fallback={<ValorHoraCarregando />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const ESTADOS_SIMULADOS = ["padrao", "vazio", "carregando", "erro"];

async function Conteudo({
  params,
  searchParams,
}: Pick<PageProps<"/projetos/[id]/pessoas/[pessoaId]">, "params" | "searchParams">) {
  await connection();
  const [{ id, pessoaId }, { estado, como }] = await Promise.all([params, searchParams]);

  // Simulação do protótipo: só com ?estado= conhecido e fora da produção. Nunca toca o banco.
  if (typeof estado === "string" && ESTADOS_SIMULADOS.includes(estado) && prototipoSemLoginPermitido()) {
    // AC-18.4: a profissional não chega aos valores, nem pelo endereço.
    if (comoNoPrototipo(como) === "profissional") notFound();
    if (estado === "carregando") return <ValorHoraCarregando />;
    if (estado === "erro") {
      return (
        <AvisoErroDaPagina>
          <Link
            href={`/projetos/${encodeURIComponent(id)}/pessoas/${encodeURIComponent(pessoaId)}?estado=padrao`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Tentar de novo
          </Link>
        </AvisoErroDaPagina>
      );
    }

    const projeto = PROJETOS_SIMULADOS.find((p) => p.id === id);
    const alocacao = ALOCACOES_SIMULADAS.find((a) => a.projetoId === id && a.pessoaId === pessoaId);
    const membro = TIME_SIMULADO.find((m) => m.id === pessoaId);
    if (!projeto || !alocacao || !membro) notFound();
    const cliente = CLIENTES_SIMULADOS.find((c) => c.id === projeto.clienteId) ?? null;
    // vazio: a pessoa ainda não tem nenhum valor neste projeto (no padrão, é o caso do Caio Mendes no Portal de pedidos).
    const vazio = estado === "vazio";
    return (
      <TelaValorHora
        key={`${id}-${pessoaId}-${vazio ? "vazio" : "padrao"}`}
        projeto={projeto}
        cliente={cliente}
        pessoa={{
          id: membro.id,
          nome: membro.nome,
          papel: membro.papel,
          ativo: membro.situacao === "ativo",
          alocadaEm: alocacao.alocadoEm,
        }}
        valores={vazio ? [] : VALORES_HORA_SIMULADOS.filter((v) => v.projetoId === id && v.pessoaId === pessoaId)}
        hoje={hojeIso()}
        simulado
      />
    );
  }

  // Dados reais: a sessão é conferida antes de qualquer leitura. A profissional recebe 404, e o domínio recusa de novo.
  const atual = await obterPessoaAtual();
  if (!atual) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  if (atual.papel !== "gestor") notFound();
  const dados = await obterValorHoraDaPessoa(await getDb(), { projetoId: id, pessoaId, porId: atual.id });
  if (!dados) notFound();
  return (
    <TelaValorHora
      key={`${id}-${pessoaId}`}
      projeto={{
        id: dados.projeto.id,
        clienteId: dados.projeto.clienteId,
        nome: dados.projeto.nome,
        cadastradoEm: dataCompleta(dados.projeto.createdAt),
        arquivadoEm: dados.projeto.arquivadoEm ? dataCompleta(dados.projeto.arquivadoEm) : undefined,
      }}
      cliente={dados.projeto.clienteId ? { id: dados.projeto.clienteId, nome: dados.projeto.clienteNome ?? "" } : null}
      pessoa={{
        id: dados.pessoa.id,
        nome: dados.pessoa.nome,
        papel: dados.pessoa.papel,
        ativo: dados.pessoa.ativo,
        alocadaEm: dataCompleta(dados.pessoa.alocadaEm),
      }}
      valores={dados.valores.map((v) => ({
        id: `${v.tipo}-${v.aPartirDe}`,
        projetoId: id,
        pessoaId,
        tipo: v.tipo,
        centavos: v.centavos,
        aPartirDe: v.aPartirDe,
      }))}
      hoje={hojeIso()}
    />
  );
}
