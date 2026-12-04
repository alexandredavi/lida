---
issue: 10
epic: 4
slug: entrar-no-lida
status: dev
---

# #10 — Entrar no Lida

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** entrar no Lida com o meu e-mail e a minha senha, **para** que só pessoas autorizadas vejam os dados da empresa.

### Contexto

Porta de entrada do esqueleto que anda. O Lida tem login próprio (PRD, requisitos não funcionais), feito com uma solução de autenticação pronta. O primeiro gestor já existe, criado na instalação do sistema; não há cadastro aberto.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-10.1 — Entra com credenciais válidas

```gherkin
Cenário: Entra com credenciais válidas
  Dado que sou o gestor Bruno com conta ativa no Lida
  Quando entro com o meu e-mail e a minha senha
  Então vejo a página inicial do Lida
  E vejo o meu nome no topo da página
```

#### AC-10.2 — Credenciais inválidas não entram

```gherkin
Cenário: Credenciais inválidas não entram
  Dado que estou na tela de entrada
  Quando informo uma senha errada
  Então vejo a mensagem de que e-mail ou senha estão incorretos
  E continuo na tela de entrada
```

#### AC-10.3 — Página interna exige entrada

```gherkin
Cenário: Página interna exige entrada
  Dado que não entrei no Lida
  Quando abro o endereço de uma página interna
  Então sou levado para a tela de entrada
```

#### AC-10.4 — Sai do Lida

```gherkin
Cenário: Sai do Lida
  Dado que entrei no Lida
  Quando escolho sair
  Então volto para a tela de entrada
  E ao voltar para a página anterior continuo na tela de entrada
```

### Fora de escopo

- Recuperar senha esquecida
- Entrar com conta Google ou Microsoft
- Convidar outras pessoas

## Design

### Rotas
- `/entrar` — tela de entrada: à esquerda o nome Lida e a nota de que o acesso é só por convite; à direita o formulário de e-mail e senha, com a ação principal Entrar.
- `/inicio` — página inicial, dentro do shell do app (cabeçalho com Lida, navegação, nome e papel da pessoa e o botão Sair). Mostra os três passos para fechar o primeiro mês, já que ainda não há dados.
- `/` — redireciona para `/inicio`.

Credenciais de teste do protótipo (mock, não são de ninguém): `bruno.carvalho@estudiopaineira.com.br` / `paineira-2026`. A sessão é simulada no `sessionStorage` da aba.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-10.1 | `/entrar` → `/inicio` | Entre com as credenciais de teste: abre o Início com "Bruno Carvalho · Gestor" no topo |
| AC-10.2 | `/entrar` | Entre com o e-mail de teste e outra senha: aparece "E-mail ou senha incorretos", a senha é limpa e a tela continua em `/entrar` |
| AC-10.3 | `/inicio` | Abra `/inicio` numa aba nova, sem ter entrado: a tela vai para `/entrar` |
| AC-10.4 | `/inicio` | Depois de entrar, clique em Sair: volta para `/entrar`. O Voltar do navegador continua em `/entrar`, porque Sair substitui o histórico e o shell volta a checar a sessão |

### Estados
| Estado | URL |
|---|---|
| Entrar, padrão | `/entrar` |
| Entrar, carregando | `/entrar?estado=carregando` (campos e botão desabilitados, "Entrando…") |
| Entrar, erro de serviço | `/entrar?estado=erro` (o Lida não respondeu, com Tentar de novo) |
| Entrar, vazio | Não se aplica: é um formulário, não uma lista |
| Início, padrão | `/inicio?estado=padrao` (ou `/inicio` depois de entrar) |
| Início, carregando | `/inicio?estado=carregando` |
| Início, erro | `/inicio?estado=erro` |
| Início, vazio | Não se aplica à parte: o padrão já é o estado de empresa sem dados (os três primeiros passos) |

Com `?estado=`, o shell mostra a tela como o gestor inicial sem exigir entrada, para a revisão no preview. Sem `?estado=`, a checagem de sessão vale.

### Componentes do DS
`Button`, `Input`, `Label`, `Alert`, `Separator`, `Skeleton`. Novos: `src/components/app-shell.tsx` (shell do app, pedido pela fábrica), `src/components/acesso/` (tela e formulário de entrada, sessão simulada) e `src/components/inicio/tela-inicio.tsx`. Nenhum componente novo do shadcn.

### Mocks
`src/lib/mocks/acesso.ts` — o gestor inicial (Bruno Carvalho), a senha de teste, `autenticarMock` e a data de referência do Início. `src/components/acesso/sessao.ts` — sessão simulada no `sessionStorage`. O /fsf:dev troca os dois pela solução de autenticação pronta (PRD, requisitos não funcionais) e por uma sessão de verdade, checada no servidor.

### Autocrítica visual
Duas rodadas de captura (desktop e celular) de todas as rotas e estados, mais um roteiro para cada AC (`.fsf/capturas/rodada-1` e `rodada-2`); os quatro roteiros confirmaram o texto esperado.

- G9 — `/entrar` no celular — a grade de duas linhas esticava o painel do nome até a metade da tela e empurrava o formulário para baixo → no celular virou coluna, com o painel na altura do conteúdo.
- Hierarquia — `/inicio?estado=erro` — o link Tentar de novo dentro do `AlertDescription` herdava o sublinhado do alerta e perdia o contorno → saiu de dentro do alerta e virou um botão `outline` abaixo dele. Corrigido depois da rodada 2 e conferido só no build e no código, sem nova captura (limite de duas rodadas).
- G8 — `/inicio` — a tela não tem botão de ação principal: o primeiro passo, Convidar o time, aparece marcado como "Próximo passo" e vira botão quando a story #11 existir. Mantido de propósito, para não ter botão que não leva a lugar nenhum.
- G6, G7 — `/inicio` — sem hero de boas-vindas e sem cartões de KPI: os primeiros passos são uma lista numerada (números em mono, como o DS pede), separada por linhas.
- G14, G17 — mensagens dizem o que houve e o que fazer ("E-mail ou senha incorretos. Confira os dois campos e tente de novo."), sem "Ops!" nem "Bem-vindo de volta!".
- G1–G5, G10–G13, G15, G16 — não aparecem.

## Técnica

### Visão geral

Primeira story com dados: o repo ainda não tem banco. Ela cria `src/db` (Drizzle, PGlite em dev e teste, Neon em preview e produção), o schema de acesso (pessoa, sessão, conta) e liga o login por e-mail e senha com o Better Auth, a solução pronta de autenticação (PRD, requisitos não funcionais). A sessão passa a ser um cookie HttpOnly com a sessão guardada no banco, checada no servidor. O shell do app e o `/inicio` deixam de ler o `sessionStorage` e passam a receber a pessoa do servidor. O primeiro gestor é criado por um script de instalação, não por uma tela.

### Modelo de dados

Tabelas no formato gerado pelo Better Auth (`user`, `session`, `account`, `verification`), no Drizzle, em `src/db/schema.ts`. A tabela `user` é a "pessoa" do Lida e ganha duas colunas próprias. As stories #11, #12 e #13 estendem estas tabelas, sempre de forma aditiva.

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `user` (nova) | `id` | text | PK |
| | `name` | text | not null; o nome mostrado no topo |
| | `email` | text | not null, **único**; gravado em minúsculas e sem espaços nas pontas |
| | `emailVerified` | boolean | not null, default false (exigência da biblioteca; o Lida não usa) |
| | `image` | text | nullable (exigência da biblioteca; o Lida não usa) |
| | `papel` | text | not null, default `profissional`, check em (`gestor`, `profissional`) |
| | `ativo` | boolean | not null, default true; pessoa inativa não entra (a story #13 liga e desliga) |
| | `createdAt`, `updatedAt` | timestamptz | not null, default now() |
| `account` (nova) | `id` | text | PK |
| | `accountId` | text | not null; para login com senha é o id da pessoa |
| | `providerId` | text | not null; `credential` para e-mail e senha |
| | `userId` | text | not null, FK → `user.id`, on delete cascade; índice |
| | `password` | text | hash da senha (nunca a senha); nullable por causa de outros provedores, que o Lida não usa |
| | demais colunas da biblioteca (tokens, escopos, validades) | text, timestamptz | nullable |
| | `createdAt`, `updatedAt` | timestamptz | not null, default now() |
| `session` (nova) | `id` | text | PK |
| | `token` | text | not null, **único** |
| | `expiresAt` | timestamptz | not null |
| | `userId` | text | not null, FK → `user.id`, on delete cascade; índice |
| | `ipAddress`, `userAgent` | text | nullable |
| | `createdAt`, `updatedAt` | timestamptz | not null, default now() |
| `verification` (nova) | `id`, `identifier`, `value`, `expiresAt`, `createdAt`, `updatedAt` | text, timestamptz | exigência da biblioteca; fica vazia nesta story e é o que o convite (#11 e #12) pode reaproveitar |

Primeira migração gerada por `npm run db:generate` (tudo é tabela nova, logo aditiva).

### Regras de negócio

- `normalizarEmail(email)` em `src/lib/domain/acesso.ts` (pura) — tira espaços e põe em minúsculas, para o mesmo e-mail casar com o gravado, na tela e no script de instalação (AC-10.1, AC-10.2).
- `buscarPessoaAtivaPorEmail(db, email)` em `src/lib/domain/acesso.ts` — devolve a pessoa com esse e-mail só se `ativo` for true; senão `null`. A action usa antes de pedir a entrada, para uma conta inativa receber a mesma mensagem de credenciais incorretas, sem revelar que a conta existe (AC-10.1, AC-10.2).
- `buscarPessoaAtiva(db, id)` em `src/lib/domain/acesso.ts` — devolve `{ id, nome, email, papel }` da pessoa ativa, ou `null` se não existir ou estiver inativa. É o que o servidor chama em toda página interna depois de achar a sessão: sem pessoa ativa, a página interna não abre (AC-10.1, AC-10.3).
- `criarGestorInicial(db, { nome, email, senhaHash })` em `src/lib/domain/acesso.ts` — cria a pessoa com papel `gestor` e a conta de senha em **um único comando SQL** (CTE com `INSERT … RETURNING` de `user` seguido do `INSERT` de `account`), porque não há transação. Se já existe uma pessoa com o e-mail, não faz nada e devolve `{ ok: false, erro: "ja-existe" }` (AC-10.1).
- Entrar e sair em si (conferir a senha, criar e apagar a sessão, cookie) são da biblioteca, não do domínio: `src/lib/auth.ts` (AC-10.1, AC-10.2, AC-10.4).
- Quem pode abrir uma página interna: `src/lib/sessao.ts` (`obterPessoaAtual()` lê a sessão da requisição e chama `buscarPessoaAtiva`) e `src/proxy.ts` (barra cedo quem não tem cookie de sessão); a checagem que vale é a de `src/lib/sessao.ts` (AC-10.3, AC-10.4).

### Contratos

- **Leitura:** `buscarPessoaAtiva(db, id)` via `obterPessoaAtual()` (`src/lib/sessao.ts`) → `src/app/(app)/layout.tsx`, que passa a pessoa ao `AppShell` e ao `/inicio`. Sem pessoa: `redirect("/entrar")`. O layout lê cookies, então roda dentro de `<Suspense>` com o `ShellCarregando` de fallback (Cache Components).
- **Data do Início:** a data de hoje, por extenso, é calculada no servidor em `America/Sao_Paulo` por `src/lib/formato.ts` e passada à `TelaInicio`, dentro do mesmo `<Suspense>`.
- **Server action** `entrar(estadoAnterior, formData)` em `src/app/entrar/actions.ts` (usada com `useActionState`): valida e-mail e senha preenchidos, normaliza o e-mail, chama `buscarPessoaAtivaPorEmail` e depois `auth.api.signInEmail`. Sucesso → `redirect("/inicio")`. Falha → `{ ok: false, motivo, erro }`. Erros: `credenciais-invalidas` ("E-mail ou senha incorretos. Confira os dois campos e tente de novo."), `servico` ("O Lida não respondeu. Seus dados estão seguros; tente de novo em alguns segundos.") e `limite` ("Muitas tentativas. Espere um minuto e tente de novo.", do limite de tentativas da biblioteca).
- **Server action** `sair()` em `src/app/(app)/actions.ts`: `auth.api.signOut` apaga a sessão no banco e o cookie, e `redirect("/entrar", RedirectType.replace)`. · erros: nenhum previsto para a tela; se falhar, cai no `error.tsx` da rota.
- **Rota de autenticação** `src/app/api/auth/[...all]/route.ts` (handler do Better Auth). O cadastro aberto fica **desligado** (`emailAndPassword.disableSignUp: true`): só o script de instalação e, depois, o convite criam contas.
- **Script** `scripts/criar-gestor.ts` (`npm run gestor:criar`, lê nome, e-mail e senha de variáveis de ambiente): gera o hash com o contexto da biblioteca e chama `criarGestorInicial`. Roda uma vez por ambiente.
- **Variáveis de ambiente novas:** `BETTER_AUTH_SECRET` e `BETTER_AUTH_URL`.
- **Tipos:** `src/lib/types/acesso.ts` mantém `Papel` e `Pessoa`. Sai `ResultadoEntrada`; entra `ResultadoAcao` (ver Decisões).

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `src/lib/mocks/acesso.ts` (`GESTOR_INICIAL`, `autenticarMock`, `HOJE_PROTOTIPO`) | Apagado. O gestor vem do banco (script de instalação); a entrada vem da action `entrar`; a data vem de `src/lib/formato.ts` |
| `src/components/acesso/sessao.ts` (sessão no `sessionStorage`) | Apagado. A sessão é o cookie da biblioteca, lida no servidor por `src/lib/sessao.ts` |
| `FormEntrar`: `autenticarMock`, `gravarSessao`, `setTimeout` | `useActionState(entrar)`; o estado "Entrando…" vem do `pending`; os alertas vêm do resultado da action |
| `AppShell`: `useSessao`, `GESTOR_INICIAL`, `?estado=`, redirecionamento no cliente | Recebe `pessoa` por prop do layout do servidor; o botão Sair chama a action `sair`; sem `?estado=` |
| `/inicio?estado=` e `/entrar?estado=` | Removidos (ver Decisões) |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Não se aplica à entrada (é um formulário). No Início, o padrão já é o de empresa sem dados: os três primeiros passos, que não dependem de consulta |
| Carregando | Entrar: botão "Entrando…" e campos desabilitados enquanto a action roda (`pending`). Início: `<Suspense fallback={<ShellCarregando />}>` no layout `(app)` |
| Erro | Entrar: `Alert` com a mensagem de credenciais, de serviço ou de limite, vinda do resultado da action. Início: `src/app/(app)/error.tsx` com "Tentar de novo" (`reset()`) |

### Plano de testes

| AC | Teste de aceite (`e2e/10-entrar-no-lida.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-10.1 | Preenche e-mail e senha do gestor, clica Entrar; confere a URL `/inicio` e `toContainText("Bruno Carvalho")` no cabeçalho | O gestor Bruno é criado pelo reset do harness de teste, que chama a mesma rotina do script de instalação depois de zerar o banco (o teste não toca no banco) | `describe("buscarPessoaAtivaPorEmail")`, `describe("buscarPessoaAtiva")`, `describe("criarGestorInicial")`, `describe("normalizarEmail")` em `src/lib/domain/acesso.test.ts` |
| AC-10.2 | Em `/entrar`, informa o e-mail certo e uma senha errada; `toContainText("E-mail ou senha incorretos")` no alerta e a URL continua `/entrar` | Mesma conta do AC-10.1; a tela de entrada abre direto | `describe("buscarPessoaAtivaPorEmail")` (conta inativa e e-mail inexistente dão `null`) |
| AC-10.3 | Sem entrar, abre `/inicio`; a URL vira `/entrar` | Contexto novo do navegador, sem cookie | `describe("buscarPessoaAtiva")` (id inexistente ou pessoa inativa dá `null`) |
| AC-10.4 | Entra, clica Sair; a URL é `/entrar`; `page.goBack()` e a URL continua `/entrar` | Entra pela própria tela, como no AC-10.1 | `describe("buscarPessoaAtiva")` (depois de inativada, a pessoa não é devolvida) |

### Decisões e riscos

- Better Auth (e-mail e senha, adaptador Drizzle, sessão em banco com cookie HttpOnly) como solução pronta (escolha do Mr. Whiz) — é a que melhor cobre convite por e-mail e conta própria (#11, #12), tem limite de tentativas embutido e usa o Drizzle que a fábrica já adota; alternativa: Auth.js com provedor Credentials e sessão JWT, que não guarda sessão no banco, mas é menos pronto para convite e desativação imediata.
- A pessoa do Lida é a tabela `user` da biblioteca, com `papel` e `ativo` como colunas extras (escolha do Mr. Whiz) — evita duas tabelas para a mesma pessoa e o vínculo entre elas; alternativa: tabela `pessoa` própria ligada a `user`, que isola o domínio da biblioteca mas duplica nome e e-mail.
- Sessão guardada no banco, não só no cookie (escolha do Mr. Whiz) — desativar uma pessoa (#13) tem efeito na próxima requisição, e `buscarPessoaAtiva` confere `ativo` a cada página interna; alternativa: cookie assinado sem consulta, mais barato mas a pessoa desativada continuaria dentro até o cookie vencer.
- O Better Auth não pode depender de `db.transaction()`: o `src/lib/auth.ts` usa só as operações simples de e-mail e senha, sessão e conta, que não abrem transação. O dev confere isso rodando o login no banco do preview (Neon HTTP) e, se alguma operação da biblioteca exigir transação, o resultado vai para o PR como bloqueio. Risco registrado.
- `src/lib/auth.ts` fica fora do domínio e recebe o banco de `getDb()` sem importar `@/db/schema` (o adaptador usa o schema registrado no `db`), para respeitar `fsf-arch/camadas`.
- Duas barreiras para AC-10.3 (escolha do Mr. Whiz): `src/proxy.ts` redireciona cedo quem não tem cookie de sessão, e o layout `(app)` confere de verdade no servidor. O proxy sozinho não basta (o cookie pode ser falso ou vencido); o dev lê o guia do Next instalado sobre `proxy` antes de escrever, já que o `node_modules/next/dist/docs` não estava instalado ao escrever esta spec. Alternativa: só o layout, sem proxy, com um passo a mais no servidor para quem não entrou.
- AC-10.4, voltar do navegador: `sair()` usa `redirect` com `replace`, e as rotas internas respondem com `Cache-Control: no-store` para o navegador não restaurar a página antiga do cache de ida e volta. Se o navegador do teste ainda assim restaurar a página, o shell escuta `pageshow` com `persisted` e chama `router.refresh()`, que refaz a checagem no servidor.
- `?estado=` removido (escolha do Mr. Whiz) — no protótipo ele pulava a entrada para a revisão; com sessão real isso seria uma brecha de acesso por URL. As telas de erro e carregando passam a ser exercidas pelo `error.tsx`, pelo Suspense e pelo resultado da action; a vitrine `/design` continua mostrando o visual. Alternativa: manter o parâmetro só fora de produção, o que deixaria um desvio de segurança no código.
- Não há ajuste de teste de aceite para esta story: a seção Design não aponta nenhum.
- Primeira story com dados: o dev cria `src/db/index.ts` (`getDb()`, tipo `Db`, PGlite ou Neon pelo ambiente), `drizzle.config.ts`, os scripts `db:generate` e `db:migrate`, o Vitest e o Playwright com o reset do banco antes de cada teste, já que o repo ainda não tem nada disso.
- O gestor inicial vem do script de instalação, e o teste de aceite o recria no reset; a senha de teste fica no ambiente do teste (`LIDA_GESTOR_*`), nunca no código de produção. As credenciais do protótipo (`bruno.carvalho@…` e `paineira-2026`) saem do código com o mock.
- Padrão novo: formato de resultado `ResultadoAcao` e o jeito de a action avisar a tela, registrados em `docs/arquitetura.md` (esta spec tem 5 escolhas do Mr. Whiz, marcadas acima).

### Notas de implementação

- **Dev rodado localmente** (`/fsf:dev 10 --local`): o Mr. Whiz parou a etapa dev sem abrir PR. O conserto do Mr. Whiz segue à parte.
- **Transação no Better Auth:** o adaptador Drizzle da biblioteca (1.7) só abre `db.transaction()` com o provedor MySQL. Com `provider: "pg"` e `transaction` desligado (o padrão), as operações de entrar, sair e ler a sessão não usam transação: o risco registrado acima não se confirmou.
- **Erro da biblioteca:** `instanceof APIError` falha na action (a classe vem de outra cópia do pacote), então `src/app/entrar/actions.ts` lê o `statusCode` do erro: 401/400 viram credenciais incorretas, 429 vira limite. Achado ao testar no navegador, onde a senha errada caía em "O Lida não respondeu".
- **Limite de tentativas:** o da biblioteca vale para as rotas HTTP `/api/auth/*`; a action chama `auth.api` direto, então o motivo `limite` só aparece se a biblioteca devolver 429 também nesse caminho.
- **Reset do E2E:** `src/app/api/e2e/reset/route.ts` recria o gestor com `instalarGestorInicial` (`src/lib/instalacao.ts`, a mesma rotina do script) quando `LIDA_GESTOR_*` existe. O `playwright.config.ts` define `LIDA_GESTOR_*`, `BETTER_AUTH_SECRET` e `BETTER_AUTH_URL` só para o teste.
- **Scripts novos:** `npm run db:migrate` (`drizzle-kit migrate`, aplica `./drizzle` no banco de `DATABASE_URL`) e `npm run gestor:criar` (`tsx`, lê o `.env.local` se existir). O script recusa rodar sem `DATABASE_URL` nem `PGLITE_DIR`, para não criar o gestor num banco em memória.
- **Tela de entrar:** o botão "Tentar de novo" dentro do alerta de serviço saiu: com a action, tentar de novo é clicar em Entrar outra vez.
- **Protótipo da #11 (`/time`):** continua com mocks, mas agora em cima da sessão real. A pessoa logada entra na frente da lista do mock; `?estado=` e `?como=profissional` passaram do shell para a própria página do Time e só mudam a visão dela, sem pular a entrada. O /fsf:dev da #11 apaga isso junto com os mocks dela.
- **Proxy:** `src/proxy.ts` deixa passar `/entrar`, `/api/*`, `/design` e os arquivos do Next; o resto sem cookie de sessão vai para `/entrar`, e as páginas internas saem com `Cache-Control: no-store`.
