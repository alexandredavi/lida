import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoErroDaPagina } from "@/components/aviso-erro-da-pagina";
import { pessoasParaAlocar } from "@/components/projetos/simulacao";
import { ProjetoCarregando, TelaProjeto } from "@/components/projetos/tela-projeto";
import { buttonVariants } from "@/components/ui/button";
import { getDb } from "@/db";
import { listarPessoasParaAlocar, obterProjetoComPessoas } from "@/lib/domain/alocacoes";
import { listarValoresDoProjeto } from "@/lib/domain/valores-hora";
import { dataCompleta, hojeIso } from "@/lib/formato";
import { ALOCACOES_SIMULADAS, TIME_SIMULADO } from "@/lib/mocks/alocacoes";
import { CLIENTES_SIMULADOS } from "@/lib/mocks/clientes";
import { PROJETOS_SIMULADOS } from "@/lib/mocks/projetos";
import { VALORES_HORA_SIMULADOS } from "@/lib/mocks/valores-hora";
import { comoNoPrototipo, prototipoSemLoginPermitido } from "@/lib/prototipo";
import { obterPessoaAtual } from "@/lib/sessao";
import type { OpcaoDePessoa, PessoaDoProjeto } from "@/lib/types/alocacao";
import type { ValorHora } from "@/lib/types/valor-hora";

export const metadata: Metadata = { title: "Projeto · Lida" };

export default function ProjetoPage({ params, searchParams }: PageProps<"/projetos/[id]">) {
  return (
    <Suspense fallback={<ProjetoCarregando />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const ESTADOS_SIMULADOS = ["padrao", "vazio", "carregando", "erro"];

async function Conteudo({ params, searchParams }: Pick<PageProps<"/projetos/[id]">, "params" | "searchParams">) {
  await connection();
  const [{ id }, { estado, como }] = await Promise.all([params, searchParams]);

  // Simulação do protótipo: só com ?estado= conhecido e fora da produção. Nunca toca o banco.
  if (typeof estado === "string" && ESTADOS_SIMULADOS.includes(estado) && prototipoSemLoginPermitido()) {
    if (estado === "carregando") return <ProjetoCarregando />;
    if (estado === "erro") {
      return (
        <AvisoErroDaPagina>
          <Link
            href={`/projetos/${encodeURIComponent(id)}?estado=padrao`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Tentar de novo
          </Link>
        </AvisoErroDaPagina>
      );
    }
    const projeto = PROJETOS_SIMULADOS.find((p) => p.id === id);
    if (!projeto) notFound();
    const cliente = CLIENTES_SIMULADOS.find((c) => c.id === projeto.clienteId) ?? null;
    // vazio: ninguém alocado ainda. No padrão, a Migração do ERP acadêmico também não tem ninguém.
    const vazio = estado === "vazio";
    const alocacoes = vazio ? [] : ALOCACOES_SIMULADAS.filter((a) => a.projetoId === id);
    const pessoas: PessoaDoProjeto[] = alocacoes.flatMap((a) => {
      const membro = TIME_SIMULADO.find((m) => m.id === a.pessoaId);
      if (!membro) return [];
      return [
        { id: membro.id, nome: membro.nome, papel: membro.papel, ativo: membro.situacao === "ativo", alocadaEm: a.alocadoEm },
      ];
    });
    // #18: só o gestor vê os valores hora; ?como=profissional mostra a tela como a profissional (AC-18.4).
    const gestor = comoNoPrototipo(como) === "gestor";
    const opcoes: OpcaoDePessoa[] = pessoasParaAlocar(TIME_SIMULADO, alocacoes).map((m) => ({
      id: m.id,
      nome: m.nome,
      papel: m.papel,
    }));
    return (
      <TelaProjeto
        key={`${id}-${vazio ? "vazio" : "padrao"}-${gestor ? "gestor" : "profissional"}`}
        projeto={projeto}
        cliente={cliente}
        pessoas={pessoas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))}
        opcoes={opcoes}
        podeAlocar={gestor}
        valores={gestor ? VALORES_HORA_SIMULADOS.filter((v) => v.projetoId === id) : undefined}
        hoje={hojeIso()}
        simulado
      />
    );
  }

  const pessoa = await obterPessoaAtual();
  if (!pessoa) throw new Error("Sessão ausente: o layout deveria ter redirecionado para /entrar.");
  const db = await getDb();
  const dados = await obterProjetoComPessoas(db, id);
  if (!dados) notFound();
  const podeAlocar = pessoa.papel === "gestor";
  // #17: só o gestor vê os arquivados.
  if (!podeAlocar && dados.projeto.arquivadoEm) notFound();
  const opcoes = podeAlocar ? await listarPessoasParaAlocar(db, id) : [];
  // #18: só o gestor recebe os valores hora (AC-18.4): para a profissional a leitura nem é chamada.
  const doBanco = podeAlocar ? await listarValoresDoProjeto(db, { projetoId: id, porId: pessoa.id }) : null;
  const valores: ValorHora[] | undefined = doBanco?.map((v) => ({
    id: `${v.pessoaId}-${v.tipo}-${v.aPartirDe}`,
    projetoId: id,
    pessoaId: v.pessoaId,
    tipo: v.tipo,
    centavos: v.centavos,
    aPartirDe: v.aPartirDe,
  }));
  return (
    <TelaProjeto
      projeto={{
        id: dados.projeto.id,
        clienteId: dados.projeto.clienteId,
        nome: dados.projeto.nome,
        cadastradoEm: dataCompleta(dados.projeto.createdAt),
        arquivadoEm: dados.projeto.arquivadoEm ? dataCompleta(dados.projeto.arquivadoEm) : undefined,
      }}
      cliente={
        dados.projeto.clienteId
          ? {
              id: dados.projeto.clienteId,
              nome: dados.projeto.clienteNome ?? "",
              arquivadoEm: dados.projeto.clienteArquivadoEm ? dataCompleta(dados.projeto.clienteArquivadoEm) : undefined,
            }
          : null
      }
      pessoas={dados.pessoas.map((p) => ({
        id: p.id,
        nome: p.nome,
        papel: p.papel,
        ativo: p.ativo,
        alocadaEm: dataCompleta(p.alocadaEm),
      }))}
      opcoes={opcoes}
      podeAlocar={podeAlocar}
      valores={valores}
      hoje={hojeIso()}
    />
  );
}
