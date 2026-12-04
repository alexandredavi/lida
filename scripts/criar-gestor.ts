// Cria o primeiro gestor do Lida. Roda uma vez por ambiente (#10):
//
//   LIDA_GESTOR_NOME, LIDA_GESTOR_EMAIL e LIDA_GESTOR_SENHA no ambiente (ou no .env.local) e
//   npm run gestor:criar
//
// Com DATABASE_URL, grava no Neon (rode antes `npm run db:migrate` no mesmo banco).
// Sem DATABASE_URL, só com PGLITE_DIR (banco local guardado em disco); em memória não faria sentido.
import { dadosGestorDoAmbiente, instalarGestorInicial, SENHA_MINIMA } from "../src/lib/instalacao";

async function main() {
  const dados = dadosGestorDoAmbiente();
  if (!dados) {
    console.error("Defina LIDA_GESTOR_NOME, LIDA_GESTOR_EMAIL e LIDA_GESTOR_SENHA antes de rodar.");
    return 1;
  }
  if (dados.senha.length < SENHA_MINIMA) {
    console.error(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`);
    return 1;
  }
  if (!process.env.DATABASE_URL && !process.env.PGLITE_DIR) {
    console.error("Sem DATABASE_URL nem PGLITE_DIR: o gestor iria para um banco em memória e sumiria. Defina um dos dois.");
    return 1;
  }

  const resultado = await instalarGestorInicial(dados);
  if (!resultado.ok) {
    console.error(`Já existe uma pessoa com o e-mail ${dados.email.trim().toLowerCase()}. Nada foi feito.`);
    return 1;
  }
  console.log(`Gestor criado: ${resultado.pessoa.nome} (${resultado.pessoa.email}). Já dá para entrar no Lida.`);
  return 0;
}

main().then(
  (codigo) => process.exit(codigo),
  (erro) => {
    console.error("Não foi possível criar o gestor:", erro instanceof Error ? erro.message : erro);
    process.exit(1);
  },
);
