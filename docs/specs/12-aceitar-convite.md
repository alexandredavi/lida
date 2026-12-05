---
issue: 12
epic: 4
slug: aceitar-convite
status: spec
---

# #12 — Aceitar convite e criar conta

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** aceitar o convite e criar a minha senha, **para** começar a usar o Lida.

### Contexto

CAP-1: o convite leva a uma tela de criação de conta. O convite vale uma vez e expira em 7 dias.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-12.1 — Aceita convite válido

```gherkin
Cenário: Aceita convite válido
  Dado que recebi um convite válido do Lida
  Quando abro o link do convite e crio a minha senha
  Então entro no Lida
  E apareço como ativo na lista do time
```

#### AC-12.2 — Convite expirado ou já usado

```gherkin
Cenário: Convite expirado ou já usado
  Dado que o meu convite expirou
  Quando abro o link do convite
  Então vejo a mensagem de que o convite não vale mais
  E vejo a orientação de pedir um novo convite ao gestor
```

#### AC-12.3 — Senha fraca

```gherkin
Cenário: Senha fraca
  Dado que abri um convite válido
  Quando tento criar uma senha com menos de 8 caracteres
  Então vejo a mensagem com a regra de senha
  E a conta não é criada
```

### Fora de escopo

- Completar perfil com foto ou dados extras

## Design

### Rotas
- `/convite/[token]`: a página que o link do e-mail da #11 abre (`${base}/convite/${token}`). Fica fora do grupo `(app)`, sem o shell, porque quem abre ainda não tem conta. Mostra quem convidou, com qual papel e até quando o convite vale, e pede a senha duas vezes. No protótipo, qualquer token abre o mesmo convite do mock.
- `/time?estado=aceito`: o Time visto por quem acabou de aceitar. É uma simulação em cima da tela real da #11, sem tocar no banco.
- `src/proxy.ts`: `convite/` entrou nas exceções do matcher. Sem isso, quem não tem sessão era mandado para `/entrar` antes de ver o convite.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-12.1 | `/convite/qualquer-token` → `/time?estado=aceito` | Digite a mesma senha, com 8 caracteres ou mais, nos dois campos e clique em Criar senha e entrar. O protótipo leva ao Time simulado, com Renata Okabe como Ativo e "(você)". No preview, o `/time` exige sessão: entre antes como gestor. Até o /fsf:dev, o cabeçalho do shell continua mostrando quem está logado. |
| AC-12.2 | `/convite/qualquer-token?estado=expirado` e `?estado=usado` | Aparece "Este convite não vale mais", o motivo (passou dos 7 dias ou já foi usado) e a orientação "Peça um novo convite ao gestor da sua equipe", com o atalho "Já tenho conta: entrar". |
| AC-12.3 | `/convite/qualquer-token` | Digite uma senha com menos de 8 caracteres e clique em Criar senha e entrar. Aparece "A senha precisa ter pelo menos 8 caracteres." no campo Senha e a tela não sai do lugar. Senhas diferentes nos dois campos mostram "As duas senhas não são iguais. Digite de novo." |

### Estados
| Estado | URL |
|---|---|
| Padrão (convite válido) | `/convite/k7Qm2Rv9` |
| Convite expirado | `/convite/k7Qm2Rv9?estado=expirado` |
| Convite já usado | `/convite/k7Qm2Rv9?estado=usado` |
| Carregando | `/convite/k7Qm2Rv9?estado=carregando` (o servidor conferindo o link) |
| Erro | `/convite/k7Qm2Rv9?estado=erro` (o banco não respondeu: o convite continua valendo, com "Tentar de novo") |
| Vazio | Não se aplica: a página mostra um convite ou diz que ele não vale. Um token que não existe cai na tela de "não vale mais", igual ao expirado, para não revelar se um link já existiu. |
| Depois do aceite | `/time?estado=aceito` (simulação, exige estar logado) |

### Componentes do DS
`Button` (a ação principal "Criar senha e entrar"; `secondary` no atalho para entrar), `Input`, `Label`, `Alert` (destrutivo no erro de serviço), `Skeleton`. Reaproveita a `TelaTime` da #11 na simulação.
Novos: `src/components/acesso/moldura-acesso.tsx`, a moldura de duas colunas que já existia dentro de `tela-entrar.tsx` e foi extraída para servir também ao convite. É o mesmo layout, sem mudança visual no `/entrar`; os testes AC-10.1 a AC-10.4 passam.

### Mocks
`src/lib/mocks/convite.ts` simula três coisas: o convite aberto (Renata Okabe, profissional, convidada por Bruno Carvalho, válido até 11/12), a pessoa que aceitou e o time depois do aceite, com Renata ativa, Laís ativa e um convite pendente de Tiago. Os tipos ficam em `src/lib/types/convite.ts`.
O /fsf:dev troca o mock por dados reais e apaga quatro coisas:
- o mock em `src/lib/mocks/convite.ts`;
- o `?estado=` de `/convite/[token]`;
- a simulação `estado === "aceito"` em `src/app/(app)/time/page.tsx`;
- o `router.push` do `form-aceitar-convite.tsx`. No lugar dele entra uma server action que confere o token, cria a conta, entra e vai para `/inicio`.

### Autocrítica visual
Capturas em `.fsf/capturas/rodada-1` e `rodada-2`, desktop e celular, com roteiro para senha fraca e senhas diferentes.
- **Preciso:** o e-mail do convite quebrava no meio da palavra (`break-all`) → foi para uma linha própria e quebra só se não couber.
- **Direto:** na tela de convite inválido, o atalho "Já tenho conta: entrar" em `outline` parecia texto solto no fundo claro → virou `secondary`.
- **Carregando:** o `Skeleton` na faixa lateral sumia no fundo `muted` → a faixa mostra o texto padrão do Lida enquanto o convite carrega.
- G1 a G17 não aparecem: nenhum card de enfeite, uma ação principal por tela e os textos dizem o fato e o próximo passo.
- **Sem captura:** o `/time?estado=aceito` exige sessão, e a captura sobe o app sem login. A tela é a `TelaTime` da #11, já revisada; só os dados são do mock.

## Técnica

### Visão geral

`/convite/[token]` passa a ler o convite real: o token do link vira SHA-256 e acha a linha de `convite` (criada pela #11). Aceitar é uma server action que valida a senha, consome o convite e cria a pessoa e a conta de senha num único comando SQL, entra com a senha nova e vai para `/inicio`. Não há tabela nova: o convite some ao ser usado, então "já usado" e "nunca existiu" são a mesma coisa para o banco. Sai o mock `src/lib/mocks/convite.ts`, o `?estado=` da rota e a simulação `?estado=aceito` do `/time`.

### Modelo de dados

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `convite` (existente, #11) | todas | — | Sem coluna nova. A #12 lê por `tokenHash` (já único) e **apaga** a linha ao aceitar |
| `user` (existente, #10) | todas | — | Sem coluna nova. Nasce com `name`, `email` e `papel` do convite, `ativo = true` |
| `account` (existente, #10) | todas | — | Nasce com `provider_id = 'credential'` e o hash da senha, como em `criarPessoaComSenha` |

Nenhuma migração: o schema não muda.

### Regras de negócio

- `hashTokenConvite(token)` em `src/lib/domain/time.ts` (pura) — SHA-256 em hexadecimal do token; é o que `gerarTokenConvite` já usa para gravar e o que a leitura usa para achar o convite (AC-12.1, AC-12.2).
- `buscarConvitePorToken(db, token, agora)` em `src/lib/domain/time.ts` — acha o convite pelo hash do token e devolve `{ ok: true, convite: { nome, email, papel, convidadoPor, expiraEm } }` (`convidadoPor` é o nome de quem convidou). Token sem convite (inexistente ou já consumido) dá `{ ok: false, erro: "invalido" }`; convite com `expiraEm` no passado ou igual a `agora` dá `{ ok: false, erro: "expirado" }` (AC-12.1, AC-12.2).
- `aceitarConvite(db, { token, senhaHash, agora })` em `src/lib/domain/time.ts` — **um único comando SQL** (sem transação): CTE `DELETE FROM convite WHERE token_hash = … AND expira_em > agora RETURNING …`, seguida de `INSERT INTO "user"` (nome, e-mail e papel do convite, ativo) e `INSERT INTO account` com o hash da senha, devolvendo a pessoa. O `DELETE` só devolve a linha a quem chega primeiro, então dois aceites do mesmo link criam uma conta só. Sem linha devolvida, uma leitura (`buscarConvitePorToken`) diz o motivo: `{ ok: false, erro: "invalido" | "expirado" }`. Sucesso: `{ ok: true, pessoa }` (AC-12.1, AC-12.2).
- `validarNovaSenha(senha, confirmacao)` em `src/lib/domain/acesso.ts` (pura) — mínimo de 8 caracteres e as duas senhas iguais. `{ ok: false, campo: "senha", erro: "A senha precisa ter pelo menos 8 caracteres." }` ou `{ ok: false, campo: "confirmacao", erro: "As duas senhas não são iguais. Digite de novo." }`; a senha curta vence a diferença. Roda na action antes de qualquer escrita, então a conta não é criada (AC-12.3).
- `gerarHashDeSenha` de `src/lib/auth.ts` (não é de domínio) — o hash é o mesmo algoritmo que a entrada confere, para a pessoa nova conseguir entrar (AC-12.1).
- `aceitarConvite` (action, `src/app/convite/[token]/actions.ts`) — depois de criar a conta, entra com `auth.api.signInEmail` (o `nextCookies` grava o cookie) e faz `redirect("/inicio")`. Se a conta nasceu e a entrada falhou, vai para `/entrar`: a senha já vale (AC-12.1).
- Quem aparece como ativo: `listarTime` (#11) já lista `user` ativo, então a pessoa nova entra na lista sem código novo, e o convite sumido deixa de ser "pendente" (AC-12.1).

### Contratos

- **Leitura:** `buscarConvitePorToken(db, token, agora)` → `src/app/convite/[token]/page.tsx`. A página chama `await connection()` antes de ler o banco, dentro de `<Suspense fallback={<ConviteCarregando />}>`, formata `expiraEm` em dd/mm (`dataCurta`, `America/Sao_Paulo`) e passa `ConviteAberto` à `TelaConvite`; `invalido` e `expirado` viram `ConviteInvalido` (`usado` e `expirado`). A tela não consulta o banco.
- **Server action** `aceitarConvite(estadoAnterior, formData)` em `src/app/convite/[token]/actions.ts` (com `useActionState`; o token vai num `<input type="hidden" name="token">`, as senhas em `senha` e `confirmacao`): valida, gera o hash, chama `aceitarConvite` do domínio, entra e redireciona para `/inicio`. Falha → `ResultadoAcao` `{ ok: false, motivo, erro }`. Erros:
  - `senha-curta`: "A senha precisa ter pelo menos 8 caracteres." (no campo Senha)
  - `senhas-diferentes`: "As duas senhas não são iguais. Digite de novo." (no campo de confirmação)
  - `convite-invalido`: "Este convite não vale mais. Peça um novo convite ao gestor da sua equipe." (o convite venceu ou foi usado entre abrir a página e enviar o formulário)
  - `servico`: "O Lida não respondeu. O convite continua valendo; tente de novo em alguns segundos."
- **Tipos:** `src/lib/types/convite.ts` mantém `ConviteAberto` e `MotivoConviteInvalido`. O motivo `usado` passa a valer também para o link que não existe (o convite consumido é apagado), e o texto dele vira "O link já foi usado ou não é válido."
- **`src/proxy.ts`:** já deixa `convite/` fora da barreira de sessão (feito no protótipo); nada a mudar.

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `src/lib/mocks/convite.ts` (`CONVITE_ABERTO`, `PESSOA_QUE_ACEITOU`, `TIME_DEPOIS_DO_ACEITE`) | Apagado. O convite vem de `buscarConvitePorToken`; o time, de `listarTime` |
| `?estado=expirado \| usado \| carregando \| erro` em `src/app/convite/[token]/page.tsx` | Removido. Expirado e usado vêm do resultado do domínio; o carregando é o `Suspense`; o erro é a falha do banco (`try/catch` da página → `ConviteErro` com "Tentar de novo") |
| `FormAceitarConvite`: `useState`, validação local e `router.push("/time?estado=aceito")` | `useActionState(aceitarConvite)`; "Criando conta…" vem do `pending`; as mensagens vêm do resultado da action; sucesso é o `redirect("/inicio")` |
| Simulação `estado === "aceito"` em `src/app/(app)/time/page.tsx` | Removida: o `/time` mostra só `listarTime` |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Não se aplica. Token sem convite cai na tela "Este convite não vale mais" (`invalido`), sem revelar se o link já existiu |
| Carregando | `<Suspense fallback={<ConviteCarregando />}>` na página; o botão fica "Criando conta…" enquanto a action roda |
| Erro | Leitura: a página captura a falha do banco e mostra `ConviteErro` ("Tentar de novo" volta ao mesmo link). Action: a mensagem de `ResultadoAcao` junto do campo (senha) ou em `Alert` (convite inválido, serviço) |

### Plano de testes

| AC | Teste de aceite (`e2e/12-aceitar-convite.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-12.1 | Abre `/convite/<token>`, digita a senha nas duas caixas e clica "Criar senha e entrar"; `toHaveURL(/\/inicio$/)`. Depois abre `/time` e, na linha da pessoa, `toContainText("Ativo")` e `not.toContainText("Convite pendente")` | Reset com `?convite=valido` (rota de teste, ver Decisões): cria o convite de `LIDA_CONVITE_*` com o token fixo do `playwright.config.ts`, convidado pelo gestor Bruno | `describe("aceitarConvite")`, `describe("buscarConvitePorToken")`, `describe("hashTokenConvite")` em `src/lib/domain/time.test.ts` (conta e senha criadas, convite apagado, papel e nome do convite; pessoa nova aparece em `listarTime` como `ativo`) |
| AC-12.2 | Convite expirado: abre o link; `getByRole("heading")` com `toContainText("Este convite não vale mais")` e `toContainText("Peça um novo convite ao gestor")` no texto da tela. Convite já usado: aceita uma vez, abre o mesmo link de novo e vê as mesmas mensagens | Expirado: reset com `?convite=expirado` (convite criado com a data do envio 8 dias atrás). Usado: pela própria UI, aceitando o convite válido antes | `describe("aceitarConvite")` (convite vencido dá `expirado` e nada é criado; segundo aceite do mesmo token dá `invalido`; limite exato `expiraEm = agora` dá `expirado`), `describe("buscarConvitePorToken")` (token inexistente dá `invalido`; vencido dá `expirado`) |
| AC-12.3 | Com o convite válido, digita 7 caracteres nas duas caixas e clica "Criar senha e entrar"; `getByRole("alert")` (ou o campo Senha) com `toContainText("A senha precisa ter pelo menos 8 caracteres.")` e `toHaveURL(/\/convite\//)`. Para "a conta não é criada": abre `/entrar`, tenta com o e-mail do convite e a senha curta e vê "E-mail ou senha incorretos" | Reset com `?convite=valido` | `describe("validarNovaSenha")` em `src/lib/domain/acesso.test.ts` (7 caracteres, 8 caracteres, senhas diferentes, senha curta vence a diferença) |

### Decisões e riscos

- Aceitar apaga o convite, em vez de marcar `usadoEm` (escolha do Mr. Whiz) — o `convite.email` é único e a #11 trata a linha como "convite pendente"; apagar mantém a lista do time certa sem coluna nova e a migração fica de fora. Consequência: "já usado" e "inexistente" não se distinguem, e as duas caem na mesma tela. Alternativa: coluna `usadoEm` nullable, que separaria os dois casos mas pede mudar `listarTime`, `criarConvite` e a unicidade do e-mail.
- Criar a pessoa e a conta duplica o `INSERT` de `criarPessoaComSenha` dentro da CTE do convite (escolha do Mr. Whiz) — sem transação, consumir o convite e criar a conta precisam ser o mesmo comando SQL; compor duas funções deixaria o convite apagado sem conta se a segunda falhasse. Alternativa: chamar `criarPessoaComSenha` e depois `removerConvite`, o que permite aceite duplo e convite vivo com conta já criada.
- O convite vencido não é apagado ao tentar aceitar — a #11 já o ignora na lista e o substitui no próximo convite ao mesmo e-mail.
- Depois de criar a conta, a action entra com `auth.api.signInEmail` (mesma mecânica da `entrar`), em vez de gravar a sessão à mão — um único caminho de login. Se a entrada falhar com a conta criada, vai para `/entrar`; o convite já foi consumido, mas a senha vale.
- O formulário de convite só confere o formato da senha; a mensagem de "convite não vale mais" no envio cobre a corrida entre abrir a página e enviar (convite vence ou é usado no meio).
- Erro de leitura do banco na página vira `ConviteErro` por `try/catch`, e não `error.tsx` (escolha do Mr. Whiz) — a tela com "Tentar de novo" e o texto "o convite continua valendo" já foi aprovada no protótipo e não tem o shell do `(app)`; alternativa: um `src/app/convite/error.tsx`, que mostraria o texto genérico do DS.
- Token inexistente e consumido mostram a mesma tela; o expirado diz o motivo (passou dos 7 dias). Isso revela que o link já existiu a quem o tem; é o que o protótipo aprovou e o link só chega por e-mail.
- **Dado de teste:** o harness ganha `?convite=valido` e `?convite=expirado` no `POST /api/e2e/reset`, que criam o convite com `criarConvite` (convidado pelo gestor do reset), com o token fixo de `LIDA_CONVITE_TOKEN`, o nome e o e-mail de `LIDA_CONVITE_NOME` e `LIDA_CONVITE_EMAIL`, definidas só no `playwright.config.ts`. O token só existe hasheado no banco e o e-mail do convite vai para o log do servidor, então sem essa rota o teste não teria um link para abrir. O expirado usa `agora` de 8 dias atrás. Mesmo padrão do `?sem-profissional=1` da #11, e o acesso direto ao banco nos testes continua proibido.
- Sem `?convite=`, o reset não cria convite: os testes da #11 (contagem de convites pendentes) seguem iguais.
- O limite de tentativas de senha do Better Auth vale na entrada; o aceite não tem limite próprio. O token de 32 bytes aleatórios torna inviável adivinhar um link; risco aceito.
- Não há ajuste de teste de aceite: a seção Design não aponta nenhum.
- Padrões novos em `docs/arquitetura.md`: rota pública com action que cria a conta e entra, e dado de teste preparado por parâmetro do reset.
- Esta spec tem 4 escolhas do Mr. Whiz, marcadas acima.
