---
issue: 11
epic: 4
slug: convidar-pessoa
status: dev
---

# #11 — Convidar uma pessoa

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** convidar uma pessoa por e-mail, escolhendo se ela é gestor ou profissional, **para** que a equipe use o Lida sem cadastro aberto.

### Contexto

CAP-1: só entra quem foi convidado por um gestor. O convite define o papel. Só gestores convidam.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-11.1 — Convida um profissional

```gherkin
Cenário: Convida um profissional
  Dado que sou gestor
  Quando convido ana@empresa.com como profissional
  Então Ana aparece na lista do time com o status Convite pendente
  E um e-mail de convite é enviado para ana@empresa.com
```

#### AC-11.2 — E-mail já cadastrado

```gherkin
Cenário: E-mail já cadastrado
  Dado que ana@empresa.com já faz parte do time
  Quando convido ana@empresa.com de novo
  Então vejo a mensagem de que esse e-mail já está no time
  E nenhum convite novo é enviado
```

#### AC-11.3 — Profissional não convida

```gherkin
Cenário: Profissional não convida
  Dado que entrei como profissional
  Quando abro a área do time
  Então não vejo a opção de convidar pessoas
```

#### AC-11.4 — Time só com o gestor

```gherkin
Cenário: Time só com o gestor
  Dado que sou o único membro do time
  Quando abro a área do time
  Então vejo só o meu nome
  E vejo um convite para chamar a primeira pessoa
```

### Fora de escopo

- Reenviar ou cancelar convite
- Alterar o papel depois do convite

## Design

### Rotas

- `/time` — nova, no menu do app (Início · Time). A lista do time (nome, e-mail, papel e situação: Ativo ou Convite pendente, com a data do envio) e, só para gestor, o formulário "Convidar pessoa" (nome, e-mail e papel). A ação principal é "Enviar convite".

### Como ver cada critério

| AC | Onde | Como |
|---|---|---|
| AC-11.1 | `/time?estado=padrao` | Preencha Nome (Ana Beatriz Lopes), E-mail `ana@empresa.com` e deixe Papel em Profissional. Clique em Enviar convite: Ana entra na lista com o selo "Convite pendente" e "enviado em 02/12", e o formulário mostra "Convite enviado para ana@empresa.com." (o e-mail é simulado) |
| AC-11.2 | `/time?estado=padrao` | Convide `caio.mendes@estudiopaineira.com.br` (já ativo): o campo E-mail fica em erro com "… já está no time. Nenhum convite foi enviado." e a lista não muda. Com `rafael.tavares.sa@gmail.com` (convite pendente), a mensagem é "… já tem um convite pendente. Nenhum convite novo foi enviado." |
| AC-11.3 | `/time?como=profissional` | A tela aparece como Larissa Nogueira (profissional): só a lista, sem o formulário, e a linha "Para chamar alguém para o time, fale com um gestor." |
| AC-11.4 | `/time?estado=vazio` | A lista tem só Bruno Carvalho (você); o formulário vira "Convide a primeira pessoa" e, abaixo da lista, "Por enquanto, o time é só você. Convide a primeira pessoa…" |

### Estados

| Estado | URL |
|---|---|
| Padrão (gestor, time com 4 ativos e 1 convite pendente) | `/time?estado=padrao` |
| Vazio (só o gestor) | `/time?estado=vazio` |
| Carregando | `/time?estado=carregando` |
| Erro | `/time?estado=erro` |
| Visão do profissional | `/time?como=profissional` (combina com `estado`) |

Sem `?estado=` nem `?como=`, a tela segue a sessão simulada da story #10 (entrar como o gestor inicial) e começa com o time do mock.

### Componentes do DS

`Table` (lista do time), `Badge` outline (Convite pendente), `Card` (o formulário de convite é uma unidade), `Input`, `Label`, `Select` (papel, com uma linha que explica o que cada papel faz), `Button` (uma ação principal: Enviar convite), `Skeleton`, `Alert` destructive. Novos: nenhum.

O `AppShell` ganhou o item "Time" na navegação, o parâmetro `?como=profissional` e o hook `usePessoaAtual()`, que entrega à página quem está usando o Lida (é por ele que o formulário some para o profissional).

### Mocks

`src/lib/mocks/time.ts` — o time do Estúdio Paineira (2 gestores, 2 profissionais ativos e 1 convite pendente), o time só com o gestor, a profissional da revisão (`PROFISSIONAL_PROTOTIPO`) e `convidarMock`, que normaliza o e-mail (minúsculas, sem espaços), recusa e-mail já ativo ou com convite pendente e devolve o convite novo com a data de hoje. Nada é gravado nem enviado: a lista vive no estado da página. Tipos em `src/lib/types/time.ts`. O /fsf:dev troca pela tabela de pessoas e convites, pelo envio real do e-mail e pela checagem do papel no servidor (o formulário escondido não basta para AC-11.3).

Decisões para a spec técnica:

- O convite pede o **nome**, além do e-mail e do papel: a story #12 só cria a senha, então o nome que aparece na lista (AC-11.1, "Ana aparece") precisa vir do convite.
- E-mail com **convite pendente** também é recusado, com mensagem própria: reenviar convite está fora do escopo desta story.
- O texto "O link vale 7 dias" vem do contexto da story #12.
- A sessão desta tela ainda é a simulada da #10 (`sessionStorage`). Quando o /fsf:dev da #10 trocar a sessão, `usePessoaAtual()` passa a ler a pessoa real e `?como=profissional` some junto com os outros mocks.

### Autocrítica visual

Capturas em desktop e celular (Chrome), em duas rodadas, incluindo os roteiros de convite enviado e de e-mail já no time.

- Preciso — no celular, a coluna Papel espremia a coluna Pessoa e os e-mails quebravam a cada poucas letras → a coluna Papel some abaixo de `sm` e o papel aparece sob o nome. E-mails longos ainda quebram em duas linhas no celular, sem cortar.
- Direto — uma ação principal por tela (Enviar convite, o único botão em primária); no celular o formulário vem antes da lista, no desktop fica à direita.
- G4 — Card só no formulário de convite; a lista é uma tabela, não uma grade de cards por pessoa.
- G7 — o cabeçalho conta "4 pessoas ativas · 1 convite pendente" em texto, sem cards de KPI.
- G1, G2, G3, G5, G6, G12, G13, G15, G16, G17 — não aparecem. Os nomes e e-mails do mock são variados e plausíveis (domínio do estúdio e um freelancer com Gmail).

## Técnica

### Visão geral

O time passa a vir do banco: a lista junta as pessoas ativas (tabela `user`, da #10) com os convites ainda válidos (tabela nova `convite`). Convidar grava o convite com um token de uso único (guardado só como hash), manda o e-mail com o link e atualiza a lista. Só gestor convida, e isso é conferido no servidor, na action e no próprio comando SQL do domínio. O `/time` deixa de usar o mock e o `?estado=` / `?como=`. O link do e-mail aponta para `/convite/<token>`, a tela da story #12.

### Modelo de dados

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `convite` (nova) | `id` | text | PK (uuid gerado no domínio) |
| | `email` | text | not null, **único**; gravado normalizado (minúsculas, sem espaços) |
| | `nome` | text | not null; o nome que a pessoa terá na lista (a #12 só cria a senha) |
| | `papel` | text | not null, check em (`gestor`, `profissional`) |
| | `tokenHash` | text | not null, **único**; SHA-256 do token, nunca o token |
| | `expiraEm` | timestamptz | not null; 7 dias depois do envio |
| | `convidadoPorId` | text | not null, FK → `user.id`; índice |
| | `createdAt` | timestamptz | not null, default now(); é a "data do envio" da lista |
| `user` (existente) | — | — | Sem coluna nova. `papel` e `ativo` já existem (#10); o e-mail único dela é a barreira de "já está no time" |

Migração gerada por `npm run db:generate`: só uma tabela nova, logo aditiva. A #12 consome o convite (cria a pessoa com a senha e apaga o convite); a #13 estende `user`.

### Regras de negócio

- `listarTime(db, agora)` em `src/lib/domain/time.ts` — devolve as pessoas ativas (mais antigas primeiro) seguidas dos convites não expirados (mais antigos primeiro), cada um como `Membro` com `situacao` `ativo` ou `convite-pendente` e, nos pendentes, `convidadoEm` (Date). Time só com o gestor devolve uma linha (AC-11.1, AC-11.4).
- `criarConvite(db, { nome, email, papel, convidadoPorId, tokenHash, agora })` em `src/lib/domain/time.ts` — normaliza o e-mail e grava o convite com validade de 7 dias, em **um único comando SQL** (sem transação): `INSERT … SELECT … WHERE EXISTS (gestor ativo com esse id) AND NOT EXISTS (user com o e-mail) ON CONFLICT (email) DO UPDATE … WHERE convite.expiraEm < agora RETURNING id`. Convite vencido é substituído (novo token e nova data); convite vigente não é tocado. Sem linha devolvida, uma leitura diz o motivo: `{ ok: false, erro: "sem-permissao" }` (quem convida não é gestor ativo), `"ja-no-time"` (e-mail de uma pessoa) ou `"convite-pendente"` (e-mail com convite vigente). Sucesso: `{ ok: true, convite: { id, email } }` (AC-11.1, AC-11.2, AC-11.3).
- `removerConvite(db, id)` em `src/lib/domain/time.ts` — apaga o convite; a action usa quando o e-mail não sai, para o gestor poder tentar de novo sem cair em "convite pendente" (AC-11.1).
- `gerarTokenConvite()` em `src/lib/domain/time.ts` (pura) — devolve `{ token, tokenHash }`: 32 bytes aleatórios em base64url e o SHA-256 deles (AC-11.1).
- `criarPessoaComSenha(db, { nome, email, papel, senhaHash })` em `src/lib/domain/acesso.ts` — generaliza `criarGestorInicial` (que passa a chamá-la com papel `gestor`), no mesmo comando SQL único; `{ ok: false, erro: "ja-existe" }` se o e-mail existe. Serve ao reset do teste (cria o profissional do AC-11.3) e à #12 (AC-11.3).
- O envio do convite fica em `src/lib/email.ts` (função `enviarConviteEmail`, que não é de domínio nem consulta o banco) — monta o e-mail em PT-BR (quem convidou, papel, o link, "vale 7 dias") e o entrega pelo transporte do ambiente: Resend por HTTP em preview e produção; em dev e teste, registra no log do servidor e não envia nada. Falha de envio lança erro, que a action trata (AC-11.1).
- Quem convida: `src/lib/sessao.ts` (`obterPessoaAtual()`) dá a pessoa e a action recusa quem não é gestor antes de gravar; `TelaTime` esconde o formulário do profissional, mas a barreira que vale é a do servidor (AC-11.3).

### Contratos

- **Leitura:** `listarTime(db, agora)` → `src/app/(app)/time/page.tsx` (server component dentro de `<Suspense fallback={<TimeCarregando />}>`), que formata `convidadoEm` em dd/mm no fuso `America/Sao_Paulo` com `src/lib/formato.ts` (criado pela #10; se ainda não existir, esta story o cria) e passa `Membro[]` e a pessoa atual à `TelaTime`. A tela não consulta o banco.
- **Server action** `convidarPessoa(estadoAnterior, formData)` em `src/app/(app)/time/actions.ts` (com `useActionState`): confere gestor, valida, gera o token, chama `criarConvite`, envia o e-mail com o link `${BETTER_AUTH_URL}/convite/<token>` e faz `revalidatePath("/time")`. Sucesso → `{ ok: true, email }` (o e-mail normalizado, para a tela dizer "Convite enviado para …"). Falha → `{ ok: false, motivo, erro }`. Erros:
  - `validacao`: "Informe o nome da pessoa." / "Informe um e-mail válido." / "Escolha o papel: gestor ou profissional."
  - `ja-no-time`: "{email} já está no time. Nenhum convite foi enviado."
  - `convite-pendente`: "{email} já tem um convite pendente. Nenhum convite novo foi enviado."
  - `sem-permissao`: "Só gestores podem convidar pessoas."
  - `servico`: "Não conseguimos enviar o e-mail. Nenhum convite foi criado; tente de novo."
- **Tipos:** `src/lib/types/time.ts` mantém `Membro` e `SituacaoMembro`; `convidadoEm` passa a ser o texto dd/mm já formatado pela página. `NovoConvite` e `ResultadoConvite` saem; `ResultadoAcao` (de `src/lib/types/acesso.ts`) ganha a forma `{ ok: true } & dados` (aditivo, ver Decisões).
- **Variáveis de ambiente novas:** `RESEND_API_KEY`, `EMAIL_REMETENTE`, `EMAIL_TRANSPORTE` (`resend` ou `log`; padrão `log` fora de produção).

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `src/lib/mocks/time.ts` (`MEMBROS_TIME`, `TIME_SO_COM_GESTOR`, `PROFISSIONAL_PROTOTIPO`, `convidarMock`, `normalizarEmail`, data fixa) | Apagado. A lista vem de `listarTime`; o convite, de `criarConvite`; `normalizarEmail` já é de `src/lib/domain/acesso.ts` |
| `FormConvite`: estado local, `setTimeout`, `convidarMock`, `aoConvidar` | `useActionState(convidarPessoa)`; "Enviando convite…" vem do `pending`; as mensagens vêm do resultado da action; o formulário limpa quando `ok` |
| `TelaTime`: `useState` da lista, `?estado=`, mocks | Recebe `membros` por prop da página; a lista atualiza pelo `revalidatePath`; sem `?estado=` |
| `usePessoaAtual()` com `?como=profissional` | A pessoa real do layout `(app)` (#10); `?como=` removido |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | `listarTime` devolve só o gestor: a tela mostra "Convide a primeira pessoa" e o texto abaixo da lista |
| Carregando | `<Suspense fallback={<TimeCarregando />}>` na página; o botão fica "Enviando convite…" enquanto a action roda |
| Erro | Leitura: `src/app/(app)/error.tsx` com "Tentar de novo". Action: a mensagem de `ResultadoAcao` junto do campo (e-mail já no time ou com convite) ou em `Alert` (serviço, permissão) |

### Plano de testes

| AC | Teste de aceite (`e2e/11-convidar-pessoa.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-11.1 | Gestor entra, abre `/time`, preenche nome e e-mail de Ana e papel Profissional, clica Enviar convite; `toContainText("Convite enviado para ana@empresa.com")` no status e, na linha de Ana, `toContainText("Convite pendente")` | Gestor Bruno criado pelo reset do harness (como na #10); entra pela tela. O envio do e-mail não é observável no navegador: fica no unit (`enviarConviteEmail`) e na mensagem de sucesso, que só aparece depois do envio | `describe("criarConvite")`, `describe("listarTime")`, `describe("gerarTokenConvite")`, `describe("removerConvite")` em `src/lib/domain/time.test.ts`; `describe("enviarConviteEmail")` em `src/lib/email.test.ts` (com `fetch` simulado) |
| AC-11.2 | Em `/time`, convida o e-mail do próprio gestor Bruno (já ativo); `toContainText("já está no time")` junto do campo e `toContainText("Nenhum convite foi enviado")`; a linha de contagem do cabeçalho não muda | Pela própria UI: o gestor já faz parte do time | `describe("criarConvite")` (e-mail de pessoa dá `ja-no-time`; e-mail com convite vigente dá `convite-pendente`; convite vencido é substituído; e-mail em maiúsculas casa) |
| AC-11.3 | Entra como a profissional e abre `/time`; `expect(getByRole("button", { name: "Enviar convite" })).toHaveCount(0)` e `toContainText("fale com um gestor")` | O reset do harness cria o profissional com `criarPessoaComSenha` (senha em `LIDA_PROFISSIONAL_*` no ambiente de teste); o teste não toca no banco | `describe("criarConvite")` (convidador profissional ou inativo dá `sem-permissao` e nada é gravado), `describe("criarPessoaComSenha")` em `src/lib/domain/acesso.test.ts` |
| AC-11.4 | Gestor sozinho abre `/time`; a tabela tem uma linha com "Bruno Carvalho" e `toContainText("Convide a primeira pessoa")` | Estado inicial do reset: só o gestor | `describe("listarTime")` (só o gestor devolve uma linha) |

### Decisões e riscos

- Tabela própria `convite`, em vez de reaproveitar `verification` da biblioteca (escolha do Mr. Whiz) — o convite carrega nome, papel e quem convidou, e a lista precisa consultá-lo por e-mail; alternativa: `verification` com JSON em `value`, que não tem coluna para consultar nem restrição de e-mail único.
- Token de 32 bytes aleatórios guardado só como SHA-256 (escolha do Mr. Whiz) — vazamento do banco não entrega links válidos; alternativa: guardar o token, mais simples mas inseguro.
- Convite vencido não aparece na lista e pode ser substituído por um novo convite ao mesmo e-mail (escolha do Mr. Whiz) — "reenviar" está fora de escopo, e sem isso um convite que expirou bloquearia o e-mail para sempre; alternativa: mostrar "Convite expirado" na lista e exigir cancelamento, o que pede a story de reenviar ou cancelar.
- Envio de e-mail por Resend via HTTP, sem SDK (escolha do Mr. Whiz) — funciona em Vercel e Neon sem dependência nova; alternativa: SMTP (Nodemailer), que pede conexão TCP e um provedor com credenciais SMTP. Em dev e teste o e-mail só vai para o log. Risco: o domínio do remetente precisa estar verificado no Resend antes do preview.
- Falha ao enviar o e-mail apaga o convite recém-criado (`removerConvite`) — sem transação, é a compensação mais simples, e o gestor tenta de novo sem ficar com "convite pendente" fantasma. Se o apagar também falhar, o convite fica e vale por 7 dias; risco aceito e raro.
- A permissão é conferida em três pontos: a tela esconde o formulário, a action recusa quem não é gestor e `criarConvite` só grava se o convidador for gestor ativo, no mesmo SQL. O formulário escondido não basta (AC-11.3).
- Corrida entre dois convites ao mesmo e-mail: a unicidade de `convite.email` e o `ON CONFLICT` decidem no banco; quem perde recebe `convite-pendente`.
- O link `/convite/<token>` só abre de verdade quando a #12 existir. Até lá o e-mail de convite leva a uma página que não existe; a #11 e a #12 devem ir à produção juntas.
- `?estado=` e `?como=profissional` removidos, pelo mesmo motivo da #10 (brecha de acesso por URL). A vitrine `/design` continua mostrando o visual.
- O reset do harness de teste cria também o profissional do AC-11.3, com `criarPessoaComSenha`. Sem outra story pronta (a #12 ainda não aceita convites), é a única forma de ter um profissional sem acessar o banco no teste.
- `ResultadoAcao` ganha dados opcionais no sucesso (`{ ok: true } & dados`) (escolha do Mr. Whiz) — a tela precisa do e-mail normalizado para a confirmação; alternativa: a tela repetir a normalização, que duplicaria a regra. A #10 ainda não está implementada, então o dev da #10 já cria o tipo com essa forma, ou o da #11 o estende, sem mudar o uso em `entrar`.
- Padrão novo: depois de escrever, a action chama `revalidatePath` da rota da lista; e-mails saem por `src/lib/email.ts`. Ambos em `docs/arquitetura.md`.
- Não há ajuste de teste de aceite: a seção Design não aponta nenhum.
- Esta spec tem 5 escolhas do Mr. Whiz, marcadas acima.

### Notas de implementação

- `listarTime` devolve `MembroDoTime` (com `convidadoEm` como `Date`), tipo exportado do próprio domínio; a página converte para o `Membro` da tela (dd/mm).
- `criarConvite` guarda o SHA-256 em hexadecimal; `gerarTokenConvite` devolve o token com 43 caracteres base64url.
- O envio do e-mail fica em `enviarConviteEmail` (com `montarConviteEmail` auxiliar) e aceita `env` e `fetch` por parâmetro, para o teste de unidade.
- `dataCurta` foi acrescentada a `src/lib/formato.ts` (a #10 já o havia criado).
- O reset do harness cria o profissional com `LIDA_PROFISSIONAL_*` definidas no `playwright.config.ts`, que também fixa `EMAIL_TRANSPORTE=log`.
