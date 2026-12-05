// Só existe em modo E2E (E2E=1, ligado pelo playwright.config.ts): zera o banco entre testes.
// Fora do modo E2E responde 403, e o e2e/support.ts falha em vez de seguir com dados sujos.
// Nunca roda contra um banco remoto: com DATABASE_URL (Neon) a rota se recusa, mesmo com E2E=1.
import { is, sql } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { criarConvite, hashTokenConvite } from "@/lib/domain/time";
import { dadosGestorDoAmbiente, dadosProfissionalDoAmbiente, instalarGestorInicial, instalarProfissionalDeTeste } from "@/lib/instalacao";

export async function POST(request: Request) {
  if (process.env.E2E !== "1") return new Response("Reset só existe com E2E=1.", { status: 403 });
  if (process.env.DATABASE_URL || process.env.VERCEL_ENV) {
    return new Response("Reset recusado: DATABASE_URL/VERCEL_ENV definidos. O E2E roda só com o banco local em memória.", { status: 403 });
  }
  const tabelas = (Object.values(schema) as unknown[])
    .filter((t): t is PgTable => is(t, PgTable))
    .map((t) => {
      const { name, schema: s } = getTableConfig(t);
      return s ? `"${s}"."${name}"` : `"${name}"`;
    });
  if (tabelas.length) {
    const db = await getDb();
    await db.execute(sql.raw(`TRUNCATE ${tabelas.join(", ")} RESTART IDENTITY CASCADE`));
  }
  // #10: o gestor inicial é recriado a cada reset, com a mesma rotina do script de instalação
  // e os dados de LIDA_GESTOR_* (definidos no playwright.config.ts, só para o teste).
  const gestor = dadosGestorDoAmbiente();
  const gestorCriado = gestor ? await instalarGestorInicial(gestor) : null;
  // #11: o profissional do AC-11.3 (sem outra story que aceite convites ainda), só no ambiente de teste.
  // Com ?sem-profissional=1 o time fica só com o gestor (AC-11.4).
  const semProfissional = new URL(request.url).searchParams.get("sem-profissional") === "1";
  const profissional = semProfissional ? null : dadosProfissionalDoAmbiente();
  if (profissional) await instalarProfissionalDeTeste(profissional);
  // #12: com ?convite=valido | expirado, cria o convite de LIDA_CONVITE_* com o token fixo do teste.
  // O expirado nasce com a data do envio 8 dias atrás. Sem o parâmetro, o reset não cria convite.
  const tipoConvite = new URL(request.url).searchParams.get("convite");
  let convite = false;
  if (tipoConvite === "valido" || tipoConvite === "expirado") {
    const token = process.env.LIDA_CONVITE_TOKEN;
    const nome = process.env.LIDA_CONVITE_NOME;
    const email = process.env.LIDA_CONVITE_EMAIL;
    if (!token || !nome || !email || !gestorCriado?.ok) {
      return new Response("Reset com ?convite= pede LIDA_CONVITE_* e o gestor do ambiente.", { status: 500 });
    }
    const agora = new Date(Date.now() - (tipoConvite === "expirado" ? 8 * 24 * 60 * 60 * 1000 : 0));
    const criado = await criarConvite(await getDb(), {
      nome,
      email,
      papel: "profissional",
      convidadoPorId: gestorCriado.pessoa.id,
      tokenHash: hashTokenConvite(token),
      agora,
    });
    convite = criado.ok;
  }
  return Response.json({ ok: true, tabelas: tabelas.length, gestor: Boolean(gestor), profissional: Boolean(profissional), convite });
}
