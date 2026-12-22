// Schema do banco (Drizzle). Cada story adiciona as suas tabelas aqui, conforme a seção Técnica da spec.
// Depois de mudar: `npm run db:generate` cria a migração em ./drizzle (commitada junto).
import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgTable, primaryKey, text, timestamp, unique } from "drizzle-orm/pg-core";

const criadoEm = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const atualizadoEm = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// #10 — Acesso. Tabelas no formato do Better Auth (user, session, account, verification).
// `user` é a pessoa do Lida, com `papel` e `ativo` como colunas próprias.
export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    papel: text("papel").notNull().default("profissional"),
    ativo: boolean("ativo").notNull().default(true),
    // #13 — data da desativação; null enquanto a pessoa está ativa.
    desativadoEm: timestamp("desativado_em", { withTimezone: true }),
    createdAt: criadoEm(),
    updatedAt: atualizadoEm(),
  },
  (t) => [check("user_papel_check", sql`${t.papel} in ('gestor', 'profissional')`)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: criadoEm(),
    updatedAt: atualizadoEm(),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    createdAt: criadoEm(),
    updatedAt: atualizadoEm(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

// #11 — Convite. O token nunca é gravado, só o SHA-256 dele. A #12 consome o convite.
export const convite = pgTable(
  "convite",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull().unique(),
    nome: text("nome").notNull(),
    papel: text("papel").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
    convidadoPorId: text("convidado_por_id")
      .notNull()
      .references(() => user.id),
    createdAt: criadoEm(),
  },
  (t) => [
    check("convite_papel_check", sql`${t.papel} in ('gestor', 'profissional')`),
    index("convite_convidado_por_id_idx").on(t.convidadoPorId),
  ],
);

// #14 — Cliente: a raiz dos projetos (#15) e da cobrança. `nomeChave` é o nome sem acento, em minúsculas e
// com espaços colapsados (calculada no domínio): o índice único barra o nome repetido.
export const cliente = pgTable(
  "cliente",
  {
    id: text("id").primaryKey(),
    nome: text("nome").notNull(),
    nomeChave: text("nome_chave").notNull(),
    // #17 — data do arquivamento; null enquanto o cliente está ativo.
    arquivadoEm: timestamp("arquivado_em", { withTimezone: true }),
    createdAt: criadoEm(),
  },
  (t) => [
    unique("cliente_nome_chave_unique").on(t.nomeChave),
    check("cliente_nome_chave_check", sql`${t.nomeChave} <> ''`),
  ],
);

// #15 — Projeto: pertence a um cliente ou, com `clienteId` nulo, é um projeto interno. `nomeChave` segue a do
// cliente; a unicidade usa NULLS NOT DISTINCT para o projeto interno também não repetir nome.
export const projeto = pgTable(
  "projeto",
  {
    id: text("id").primaryKey(),
    clienteId: text("cliente_id").references(() => cliente.id),
    nome: text("nome").notNull(),
    nomeChave: text("nome_chave").notNull(),
    // #17 — data do arquivamento (null = ativo) e se foi arquivado junto com o cliente.
    arquivadoEm: timestamp("arquivado_em", { withTimezone: true }),
    arquivadoComCliente: boolean("arquivado_com_cliente").notNull().default(false),
    createdAt: criadoEm(),
  },
  (t) => [
    unique("projeto_cliente_nome_chave_unique").on(t.clienteId, t.nomeChave).nullsNotDistinct(),
    check("projeto_nome_chave_check", sql`${t.nomeChave} <> ''`),
    check("projeto_arquivado_com_cliente_check", sql`${t.arquivadoComCliente} = false or ${t.arquivadoEm} is not null`),
  ],
);

// #16 — Alocação: quem atua em cada projeto. PK composta: a mesma pessoa não entra duas vezes. Remover apaga a
// linha; as horas já apontadas (#20) guardam o próprio projeto_id e pessoa_id.
export const alocacao = pgTable(
  "alocacao",
  {
    projetoId: text("projeto_id")
      .notNull()
      .references(() => projeto.id),
    pessoaId: text("pessoa_id")
      .notNull()
      .references(() => user.id),
    createdAt: criadoEm(),
  },
  (t) => [primaryKey({ columns: [t.projetoId, t.pessoaId] }), index("alocacao_pessoa_id_idx").on(t.pessoaId)],
);

// #18 — Valor hora: uma linha por valor (pago ou cobrado) de uma pessoa num projeto, com o dia em que passa a
// valer. O fim do período não é guardado: é a véspera do próximo valor do mesmo tipo. Sem FK para `alocacao`:
// remover e realocar a pessoa não apaga o histórico. Dois valores do mesmo tipo não começam no mesmo dia.
export const valorHora = pgTable(
  "valor_hora",
  {
    id: text("id").primaryKey(),
    projetoId: text("projeto_id")
      .notNull()
      .references(() => projeto.id),
    pessoaId: text("pessoa_id")
      .notNull()
      .references(() => user.id),
    tipo: text("tipo").notNull(),
    centavos: integer("centavos").notNull(),
    aPartirDe: date("a_partir_de", { mode: "string" }).notNull(),
    criadoPorId: text("criado_por_id")
      .notNull()
      .references(() => user.id),
    createdAt: criadoEm(),
  },
  (t) => [
    check("valor_hora_tipo_check", sql`${t.tipo} in ('pago', 'cobrado')`),
    check("valor_hora_centavos_check", sql`${t.centavos} > 0 and ${t.centavos} <= 10000000`),
    unique("valor_hora_vigencia_unique").on(t.projetoId, t.pessoaId, t.tipo, t.aPartirDe),
    index("valor_hora_projeto_id_idx").on(t.projetoId),
    index("valor_hora_pessoa_id_idx").on(t.pessoaId),
  ],
);

// #20 — Apontamento: as horas que uma pessoa trabalhou num projeto, num dia. Sem FK para `alocacao`: remover a
// pessoa do projeto não apaga o histórico. `faturavel` é gravado no lançamento (falso em projeto interno ou
// quando a pessoa marca não faturável); o valor hora vigente é calculado no fechamento, não é copiado aqui.
export const apontamento = pgTable(
  "apontamento",
  {
    id: text("id").primaryKey(),
    pessoaId: text("pessoa_id")
      .notNull()
      .references(() => user.id),
    projetoId: text("projeto_id")
      .notNull()
      .references(() => projeto.id),
    data: date("data", { mode: "string" }).notNull(),
    minutos: integer("minutos").notNull(),
    descricao: text("descricao").notNull(),
    faturavel: boolean("faturavel").notNull(),
    createdAt: criadoEm(),
  },
  (t) => [
    check("apontamento_minutos_check", sql`${t.minutos} > 0 and ${t.minutos} <= 1440`),
    check("apontamento_descricao_check", sql`char_length(${t.descricao}) between 1 and 500`),
    index("apontamento_pessoa_data_idx").on(t.pessoaId, t.data),
    index("apontamento_projeto_data_idx").on(t.projetoId, t.data),
  ],
);

// #21 — Timer: o tempo que corre enquanto a pessoa trabalha num projeto. A PK é a própria pessoa: só um timer
// rodando por vez, mesmo com duas abas. O início vem do `agora` do servidor (UTC). Parar apaga a linha e grava o
// apontamento num único comando. Sem FK para `alocacao` (como `apontamento`).
export const timer = pgTable(
  "timer",
  {
    pessoaId: text("pessoa_id")
      .primaryKey()
      .references(() => user.id),
    projetoId: text("projeto_id")
      .notNull()
      .references(() => projeto.id),
    iniciadoEm: timestamp("iniciado_em", { withTimezone: true }).notNull(),
  },
  (t) => [index("timer_projeto_id_idx").on(t.projetoId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: criadoEm(),
  updatedAt: atualizadoEm(),
});
