---
issue: 21
epic: 7
slug: timer-iniciar-parar
status: dev
---

# #21 — Iniciar e parar o timer

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** iniciar e parar um timer num projeto, **para** registrar as horas enquanto trabalho, sem fazer conta depois.

### Contexto

CAP-4: só um timer rodando por profissional por vez. Ao parar, o timer vira um apontamento com a duração medida.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-21.1 — Inicia o timer

```gherkin
Cenário: Inicia o timer
  Dado que estou alocada no projeto Portal
  Quando inicio o timer no Portal
  Então vejo o tempo correndo a partir de 00:00:00
```

#### AC-21.2 — Para o timer e gera apontamento

```gherkin
Cenário: Para o timer e gera apontamento
  Dado que o timer está rodando no Portal há 45 minutos
  Quando paro o timer e informo a descrição Ajuste no layout
  Então um apontamento de 0h45 aparece na minha lista de hoje
```

#### AC-21.3 — Só um timer por vez

```gherkin
Cenário: Só um timer por vez
  Dado que o timer está rodando no Portal
  Quando tento iniciar um timer em outro projeto
  Então vejo o aviso de que já há um timer rodando no Portal
  E o timer do Portal continua rodando
```

#### AC-21.4 — Timer continua após recarregar

```gherkin
Cenário: Timer continua após recarregar
  Dado que o timer está rodando no Portal
  Quando recarrego a página
  Então o timer continua mostrando o tempo desde o início
```

### Fora de escopo

- Pausar e retomar o mesmo timer
- Lembrete de timer esquecido ligado

## Design

### Rotas
- `/horas` — a tela de horas da #20, que já é real. Sem `?estado=`, ela segue igual, sem timer. Com `?estado=`, a coluna da esquerda ganha duas abas, **Timer** (aberta) e **Lançar à mão** (o formulário da #20). Uma aba por vez deixa uma só ação principal à vista. A aba Timer é o cartão de ponto, a assinatura do DS. Parado, ele mostra "Nenhum timer rodando", o relógio em 00:00:00 (apagado), o campo Projeto e **Iniciar timer**. Rodando, mostra "Rodando · cliente", o nome do projeto, o tempo grande, o campo "O que você está fazendo" e **Parar timer**. Embaixo, separado por uma linha, fica "Começar em outro projeto" com **Iniciar**. A lista "Suas horas" à direita é a da #20. Na simulação, a pessoa é a profissional Juliana Toledo; os links levam `&como=profissional` para o cabeçalho também mostrá-la.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-21.1 | `/horas?estado=padrao&como=profissional` | Na aba Timer, escolha Portal de pedidos em Projeto e clique em Iniciar timer. O cartão passa a "Rodando · Cervejaria Serra Azul / Portal de pedidos" e o relógio corre a partir de 00:00:00 |
| AC-21.2 | `/horas?estado=rodando&como=profissional` | O timer já corre no Portal de pedidos há 00:45:12. Escreva Ajuste no layout em "O que você está fazendo" e clique em Parar timer. O aviso diz "Timer parado em 00:45:… 0h45 lançadas em Portal de pedidos, <hoje>." e o apontamento de 0h45 entra, em destaque, no grupo de hoje da lista. Sem descrição, o campo diz "Escreva o que você fez. O timer continua contando." e nada para |
| AC-21.3 | `/horas?estado=rodando&como=profissional` | Em "Começar em outro projeto", escolha Loja virtual e clique em Iniciar. O aviso diz "Já há um timer rodando em Portal de pedidos" / "Pare esse timer antes de iniciar outro. Ele continua contando." e o relógio do Portal segue correndo |
| AC-21.4 | `/horas?estado=rodando&como=profissional` (ou `padrao`, depois de iniciar) | Com o timer rodando, recarregue a página (F5). O relógio volta mostrando o tempo desde o início, sem zerar. A descrição já digitada também fica. Na simulação, o início fica no localStorage do navegador; na tela real, fica no banco |

### Estados
| Estado | URL |
|---|---|
| Padrão (timer parado) | `/horas?estado=padrao&como=profissional` |
| Rodando (Portal de pedidos há 00:45:12) | `/horas?estado=rodando&como=profissional` |
| Vazio (sem projeto ativo: sem timer nem formulário, AC-20.4) | `/horas?estado=vazio&como=profissional` |
| Carregando | `/horas?estado=carregando&como=profissional` |
| Erro | `/horas?estado=erro&como=profissional` |

Parar com menos de um minuto não lança nada: o aviso diz "Timer parado em 00:00:41. Menos de um minuto não vira apontamento: nada foi lançado." Esse caso não tem URL própria; basta iniciar e parar logo em seguida.

### Componentes do DS
`Card` (o cartão de ponto, uma unidade), `Tabs` (Timer e Lançar à mão), `Select`, `Input`, `Label`, `Button` (Iniciar e Parar timer no tamanho `lg`, Iniciar em outro projeto em `outline`), `Separator` e `Alert` (o aviso de só um timer, na variante padrão). Novos: nenhum.

### Componentes do produto
Reusados: `EstadoVazio`, `CarregandoLista` e `AvisoDeErro` de `src/components/estados/`, e da área `horas/` a `TelaHoras`, o `FormApontamento` e a `ListaDeApontamentos` da #20. A `TelaHoras` ganhou a prop `timer`, que só a simulação passa. Com ela, a tela mostra as abas e o apontamento gerado entra na lista em memória.

Novos, todos na área `src/components/horas/`, porque nenhuma outra área tem timer:
- `cartao-de-ponto.tsx`: o timer parado e rodando.
- `outro-projeto.tsx`: a tentativa de iniciar outro timer (AC-21.3).
- `seletor-de-projeto.tsx`: o campo Projeto com rótulo e erro. O cartão e o outro-projeto o usam; o `FormApontamento` da #20 ficou como está para não mexer na tela real.
- `timer.ts`: regras puras (relógio hh:mm:ss, minutos arredondados, segundos desde o início, valor até agora).
- `timer-simulado.ts`: o timer guardado no localStorage e o relógio que bate a cada segundo, com `useSyncExternalStore`.

Movidos para `comum/`: nenhum.

### Mocks
- `src/lib/mocks/timer.ts`: o timer que já corre em `?estado=rodando` (Portal de pedidos, 00:45:12, sem descrição).
- Os projetos e as horas vêm dos mocks da #20 (`alocacoes.ts`, `projetos.ts`, `apontamentos.ts`).

Iniciar, parar e guardar o timer é em memória e no localStorage, sem tocar o banco nem a sessão. O /fsf:dev troca por dados reais:
- o timer da pessoa da sessão guardado no banco, com o início no servidor, e só um por pessoa;
- as server actions de iniciar e parar, com parar gravando o apontamento pela regra da #20;
- as regras de `timer.ts`, que vão para o domínio, com testes;
- as abas na tela real.

Depois disso, `timer-simulado.ts` e `src/lib/mocks/timer.ts` são apagados.

### Decisões para a spec técnica
- **Sem valor em R$ no cartão.** A assinatura do DS põe "R$ … até agora" abaixo do relógio, mas o Design da #18 decidiu que a profissional não vê valor, nem o próprio. Por decisão da pessoa revisora neste protótipo, o timer mostra só o tempo. O cartão já aceita o valor (`valorHoraCentavos`, hoje sempre `null`); a #26 o liga quando liberar o "meu valor".
- **Duração:** arredondada ao minuto mais próximo (00:45:12 → 0h45; 00:45:31 → 0h46). Abaixo de 30 segundos dá 0, e nada é lançado. É o "o timer da #21 arredonda para minuto ao salvar" da spec da #20.
- **Data do apontamento:** o dia de hoje em São Paulo, quando o timer para. Um timer que passa da meia-noite fica no dia em que parou. Fica para a spec técnica decidir se cai no dia do início.
- **Descrição:** escrita enquanto o timer corre e obrigatória para parar. Sem ela, o timer não para e continua contando.
- **Faturável:** o apontamento do timer é faturável em projeto com cliente e não faturável no interno. Marcar como não faturável fica para a edição (#22), para o cartão ter uma ação só.
- **Só um timer:** a tela troca Iniciar por Parar, e o "Começar em outro projeto" mostra a recusa. A barreira real é do servidor, por exemplo com um índice único por pessoa: assim, duas abas abertas também não iniciam dois timers.

### Autocrítica visual
Capturas de `/horas` nos cinco estados e em quatro roteiros, em desktop e celular, em duas rodadas: iniciar, parar com descrição, parar sem descrição e tentar outro projeto. A troca do valor por só o tempo veio depois da rodada 2: o lint, os tipos, o build e os testes rodaram de novo, sem uma terceira captura.
- Direto: o título do cartão parado dizia "Timer", igual à aba → virou "Nenhum timer rodando", que diz o estado.
- G8 / Direto: Iniciar timer ou Parar timer e Lançar horas ficariam juntos, dois botões primários → as abas deixam só um à vista; "Iniciar" em outro projeto é `outline`.
- Assinatura: o relógio em `font-mono text-6xl sm:text-7xl font-semibold tabular-nums` cabe na coluna do desktop e no celular de 390px sem cortar. Parado, ele fica em `text-muted-foreground`, e rodando, na cor do texto.
- Celular: "Começar em outro projeto" empilha o campo e o botão abaixo de `sm`; nada é cortado.
- Pendência do README do DS (coluna Valor da tabela da vitrine cortada em 390px): não se aplica aqui, porque o cartão do timer não tem tabela; a lista de horas da #20 já cabe no celular.
- G1–G7, G9–G17: não aparecem. Não há KPI, gradiente nem grade de três; os mocks são os do Estúdio Paineira, com durações quebradas.

## Técnica

### Visão geral

O timer sai do localStorage e passa a morar no banco: nasce a tabela `timer`, com no máximo uma linha por pessoa (a chave primária é a própria pessoa), guardando o projeto e o instante de início medido no servidor. Iniciar é um `INSERT … ON CONFLICT DO NOTHING` que também confere alocação e arquivamento; parar é um único comando que apaga o timer e grava o apontamento da #20 com a duração arredondada ao minuto. A tela `/horas` real ganha as abas Timer e Lançar à mão do protótipo, e o relógio conta a partir dos segundos que o servidor mediu, então recarregar não zera e o relógio do navegador não desloca o tempo.

### Modelo de dados

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `timer` (nova) | `pessoa_id` | text | PK, FK `user.id`. A PK é a barreira de "só um timer por pessoa": duas abas ou dois cliques não criam dois |
| | `projeto_id` | text | not null, FK `projeto.id`. Sem FK para `alocacao` (como `apontamento`) |
| | `iniciado_em` | timestamptz | not null. O instante do início, vindo do `agora` do servidor (UTC) |
| `apontamento` (existente, #20) | — | — | Sem mudança: o timer grava nela com `minutos` (1 a 1440), `data` e `faturavel` pelas mesmas regras |

Migração só aditiva (tabela nova). O reset dos testes já zera todas as tabelas do schema.

### Regras de negócio

- `abrirTimer(db, { pessoaId, projetoId, agora })` em `src/lib/domain/timer.ts` — projeto vazio devolve `validacao` (código `vazio` no campo `projeto`). Grava num único `INSERT INTO timer … SELECT … FROM "user" JOIN alocacao JOIN projeto LEFT JOIN cliente WHERE <pessoa ativa, alocada, projeto e cliente sem arquivamento> ON CONFLICT (pessoa_id) DO NOTHING RETURNING`. Sem linha, uma leitura diz o motivo nesta ordem: `ja-rodando` (com o nome do projeto do timer que já corre), `pessoa-inativa`, `nao-alocada`, `projeto-arquivado`. Devolve o timer com projeto, cliente e `segundos: 0` (AC-21.1, AC-21.3)
- `obterTimerRodando(db, pessoaId, agora)` em `src/lib/domain/timer.ts` — o timer da pessoa (só o dela) com o nome do projeto, o nome do cliente (`null` no interno), `iniciadoEm` em ISO e `segundos` = `agora − iniciado_em` medido no servidor; `null` sem timer. Devolve também o timer de projeto hoje arquivado ou do qual a pessoa saiu, para ela poder parar (AC-21.1, AC-21.4)
- `fecharTimer(db, { pessoaId, descricao, agora })` em `src/lib/domain/timer.ts` — descrição sem espaços nas pontas, vazia ou acima de 500 caracteres devolve `validacao` e **não toca o timer** (ele continua contando). Senão, um único comando SQL: `WITH parado AS (DELETE FROM timer WHERE pessoa_id = … RETURNING …), medido AS (<segundos e minutos arredondados>), novo AS (INSERT INTO apontamento … SELECT … FROM medido JOIN projeto JOIN alocacao JOIN "user" LEFT JOIN cliente WHERE minutos BETWEEN 1 AND 1440 AND <pessoa ativa, alocada, projeto e cliente sem arquivamento> RETURNING …) SELECT …`. A data do apontamento é o dia de `agora` em `America/Sao_Paulo`; `faturavel` = projeto com cliente. O resultado diz o desfecho: `lancado` (com o apontamento), `curto` (menos de 30 segundos, arredonda para 0), `longo` (mais de 24h), `nao-alocada` ou `projeto-arquivado` (o timer é apagado e nada é lançado), sempre com os `segundos` medidos e o nome do projeto; sem timer devolve `sem-timer` (AC-21.2)
- `recuarTimer(db, pessoaId, minutos)` em `src/lib/domain/timer.ts` — só para o teste de aceite: `UPDATE timer SET iniciado_em = iniciado_em - <minutos>` da pessoa; devolve se havia timer. Chamado apenas pela rota `/api/e2e/timer` (AC-21.2, AC-21.4)
- `relogio(segundos)` em `src/lib/domain/timer.ts` (pura) — 2712 vira "00:45:12"; negativo vira "00:00:00"; passa de 99h sem cortar ("100:00:00") (AC-21.1, AC-21.4)
- `minutosDoTimer(segundos)` em `src/lib/domain/timer.ts` (pura) — arredonda ao minuto mais próximo: 2712 vira 45, 2731 vira 46, 29 vira 0. É a mesma conta que o SQL do `fecharTimer` faz, e o teste de unidade confere as duas com os mesmos casos (AC-21.2)
- `segundosDesde(iniciadoEm, agoraEmSegundos)` em `src/lib/domain/timer.ts` (pura) — segundos entre o início em ISO e agora, nunca negativo (AC-21.4)
- `validarDescricaoDoTimer(descricao)` em `src/lib/domain/timer.ts` (pura) — a descrição sem espaços nas pontas; vazia devolve `vazio`, acima de 500 caracteres devolve `limite`. Usada pelo `fecharTimer` e pela simulação do protótipo (AC-21.2)
- `desfechoPelaDuracao(minutos)` em `src/lib/domain/timer.ts` (pura) — `curto` abaixo de 1 minuto, `longo` acima de 24h, `null` quando cabe num apontamento. Usada pelo `fecharTimer` e pela simulação do protótipo (AC-21.2)

### Contratos

- **Leitura:** `obterTimerRodando(db, pessoa.id, new Date())` entra no `Promise.all` de `src/app/(app)/horas/page.tsx`, ao lado de `listarProjetosParaApontar` e `listarApontamentos` → `TelaHoras` recebe `timer: TimerNaTela | null`. Tipos em `src/lib/types/timer.ts`: `TimerRodando` passa a ser `{ projetoId, projetoNome, clienteNome, iniciadoEm, segundos }` (a descrição sai do tipo: ela não é guardada no banco). `ProjetoDoTimer` (com `valorHoraCentavos`, sempre `null`) continua.
- **Server action** `iniciarTimer(anterior, formData)` em `src/app/(app)/horas/actions.ts` → `{ ok: true, timer: TimerRodando }` · `{ ok: false, motivo, erro, detalhe?, campos }`. Lê a pessoa da sessão (padrão "Lançamento pela pessoa da sessão"); campo do formulário: `projetoId`. Revalida `/horas`. erros:
  - `validacao` · "Confira os campos." com `campos.projeto` "Escolha o projeto."
  - `ja-rodando` · "Já há um timer rodando em Portal de pedidos" com `detalhe` "Pare esse timer antes de iniciar outro. Ele continua contando." (o `Alert` do `OutroProjeto`)
  - `nao-alocada` · "Você não está mais neste projeto. Peça ao gestor para alocar você."
  - `projeto-arquivado` · "Este projeto foi arquivado. Escolha outro projeto."
  - `pessoa-inativa` · "Sua conta está inativa."
  - `sem-permissao` (sem sessão) · "Entre de novo para usar o timer."
  - `servico` · "Não foi possível iniciar o timer agora. Tente de novo."
- **Server action** `pararTimer(anterior, formData)` em `src/app/(app)/horas/actions.ts` → `{ ok: true, aviso, apontamento: Apontamento | null }` · `{ ok: false, motivo, erro, campos }`. Campo: `descricao`. Revalida `/horas`. Avisos de sucesso (`role=status`), em `src/lib/textos-timer.ts`:
  - `lancado` · "Timer parado em 00:45:12. 0h45 lançadas em Portal de pedidos, 19/12/2026." (a segunda frase é o `avisoDoLancamento` da #20)
  - `curto` · "Timer parado em 00:00:41. Menos de um minuto não vira apontamento: nada foi lançado."
  - `longo` · "Timer parado em 26:10:00. Mais de 24h não vira apontamento: nada foi lançado. Lance as horas à mão."
  - `nao-alocada` · "Timer parado em 01:10:00. Você não está mais em Portal de pedidos: nada foi lançado."
  - `projeto-arquivado` · "Timer parado em 01:10:00. Portal de pedidos foi arquivado: nada foi lançado."
  - erros: `validacao` · `campos.descricao` "Escreva o que você fez. O timer continua contando." / "A descrição passa de 500 caracteres."; `sem-timer` · "Nenhum timer rodando. Ele pode ter sido parado em outra aba."; `sem-permissao` · "Entre de novo para usar o timer."; `servico` · "Não foi possível parar o timer agora. Ele continua contando; tente de novo."
- **Rota de teste** `POST /api/e2e/timer?recuarMinutos=<n>` em `src/app/api/e2e/timer/route.ts` — com a mesma guarda do reset (só com `E2E=1`, recusa com `DATABASE_URL` ou `VERCEL_ENV`), lê a pessoa da sessão por `obterPessoaAtual()` e chama `recuarTimer`. 403 fora do modo E2E, 404 sem timer.

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `useTimerGuardado` (localStorage) em `src/components/horas/timer-simulado.ts` | `obterTimerRodando` na página + `iniciarTimer` e `pararTimer` com `useActionState`. `timer-simulado.ts` é apagado; `useAgoraEmSegundos` vira `src/components/horas/use-segundos-correndo.ts`, que conta a partir dos `segundos` do servidor e do instante em que a tela montou |
| `relogio`, `minutosDoTimer`, `segundosDesde`, `valorAteAgora` em `src/components/horas/timer.ts` | `src/lib/domain/timer.ts` (puras, com testes); `src/components/horas/timer.ts` é apagado |
| Descrição guardada junto do timer no localStorage | Fica no `localStorage` do navegador, chave `lida-timer-descricao:<iniciadoEm>`, só como conveniência (com `try/catch`); o servidor só a recebe ao parar |
| Apontamento montado no cliente em `parar()` do `CartaoDePonto` e `aoParar` em memória da `TelaHoras` | O apontamento devolvido por `pararTimer`; a lista relê pelo `revalidatePath` e a `TelaHoras` destaca o id devolvido |
| `tentou` local do `OutroProjeto` (recusa sem perguntar ao servidor) | `iniciarTimer` com o projeto escolhido; o `Alert` mostra `erro` e `detalhe` do `ja-rodando` |
| Prop `timer` só na simulação, abas só com ela | As abas valem na tela real; a `TelaHoras` recebe `timer` sempre (real ou simulado) e as ações do cartão por prop (`acoes: { iniciar, parar }`), como o `simular` do formulário da #20 |
| `TIMER_SIMULADO` (`src/lib/mocks/timer.ts`) e `?estado=rodando` | Continuam só para a simulação (`?estado=` fora da produção), agora em memória (`useState`), sem localStorage: recarregar a simulação volta ao começo |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem projeto ativo alocado e sem timer → `EstadoVazio` "Você ainda não está em nenhum projeto" (da #20), sem abas. Com um timer rodando num projeto que saiu da lista (arquivado ou pessoa removida), a aba Timer aparece mesmo assim, só com Parar timer, para a pessoa poder fechá-lo |
| Carregando | `CarregandoLista` (rótulo "Carregando suas horas") no fallback do Suspense da página, como na #20; o timer é lido na mesma leitura |
| Erro | `src/app/(app)/horas/error.tsx` com `AvisoDeErro` e `retry` (já existe). Falha das actions vira a mensagem `servico` no cartão; em `pararTimer`, a descrição digitada fica e o timer continua contando |

### Plano de testes

Preparação comum (só pela UI, como na #20): o gestor Bruno entra, cadastra o cliente Acme com o projeto Portal e aloca a profissional Larissa; a Larissa entra num segundo contexto do navegador e abre `/horas` (aba Timer aberta). O "há 45 minutos" e o "desde o início" vêm de `paginaDela.request.post("/api/e2e/timer?recuarMinutos=…")`, que usa a sessão dela: o `page.clock` não alcança o servidor, onde o início é guardado.

| AC | Teste de aceite (`e2e/21-timer-iniciar-parar.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-21.1 | `AC-21.1 — Inicia o timer`: escolhe Portal em Projeto, clica Iniciar timer; o cartão (`aria-label="Timer"`) mostra "Rodando · Acme" e "Portal", o `role=timer` começa em `00:00:0` e depois passa de `00:00:00` | Preparação comum | `abrirTimer` (grava; projeto vazio dá `validacao`; `nao-alocada`, `projeto-arquivado`, `pessoa-inativa`), `obterTimerRodando` (`segundos` 0 no início), `relogio` |
| AC-21.2 | `AC-21.2 — Para o timer e gera apontamento`: inicia no Portal, recua 45 min, recarrega, escreve "Ajuste no layout" em "O que você está fazendo" e clica Parar timer; o `role=status` tem "0h45 lançadas em Portal" e o grupo de hoje (`rowgroup` "Horas de <hoje em dd/mm/aaaa, São Paulo>") tem a linha "Ajuste no layout" com 0h45 | Preparação comum + `recuarMinutos=45` | `fecharTimer` com `agora` fixo: 45:12 dá 45 min, 45:31 dá 46, 29 s dá `curto` e apaga o timer, mais de 24h dá `longo`, descrição vazia dá `validacao` e o timer fica, sem timer dá `sem-timer`, pessoa removida do projeto dá `nao-alocada` sem apontamento, `data` = dia em São Paulo (`agora` 2026-12-03T02:30Z grava 2026-12-02), `faturavel` falso no interno; `minutosDoTimer`; `recuarTimer` |
| AC-21.3 | `AC-21.3 — Só um timer por vez`: com o timer no Portal, escolhe Loja em "Começar em outro projeto" e clica Iniciar; o `Alert` diz "Já há um timer rodando em Portal" e o cartão continua com "Portal" e o `role=timer` correndo | Preparação comum, com o gestor cadastrando também o projeto Loja na Acme e alocando a Larissa nele; ela inicia o timer no Portal pela UI | `abrirTimer` (segunda chamada da mesma pessoa dá `ja-rodando` com o nome do Portal e não troca o timer; outra pessoa inicia o dela normalmente) |
| AC-21.4 | `AC-21.4 — Timer continua após recarregar`: inicia no Portal, recua 10 min, recarrega (`page.reload()`); o `role=timer` mostra `00:10:` e o cartão segue "Portal" | Preparação comum + `recuarMinutos=10` | `obterTimerRodando` (`segundos` = agora − início; só o da pessoa; devolve timer de projeto arquivado), `segundosDesde` |

Também em unidade (regras sem AC próprio): `obterTimerRodando` nunca devolve o timer de outra pessoa; `fecharTimer` de uma pessoa não mexe no timer de outra; `fecharTimer` com projeto arquivado durante o timer dá `projeto-arquivado` e apaga o timer.

### Decisões e riscos

- **Um timer por pessoa pela chave primária** (`timer.pessoa_id`), não por uma checagem antes de gravar — é a barreira que o Design pediu: duas abas ou dois cliques ao mesmo tempo esbarram no `ON CONFLICT` e o segundo vira `ja-rodando`.
- **Parar é um único comando** (`DELETE … RETURNING` + `INSERT … SELECT` numa CTE), sem transação, como pedem as Regras da fábrica: não existe timer apagado sem apontamento quando a gravação é válida, nem apontamento com timer ainda rodando.
- **`agora` por parâmetro no domínio** (`abrirTimer`, `obterTimerRodando`, `fecharTimer`), nunca `now()` do banco: os testes de unidade fixam o horário (virada do dia, arredondamento) e a action passa `new Date()`.
- **A tela conta a partir dos segundos do servidor**, somando o tempo desde que montou, e não de `Date.now() − iniciadoEm` — o relógio do computador da pessoa adiantado ou atrasado não muda o que ela vê, e o que ela vê bate com o que é lançado. (escolha do Mr. Whiz) — alternativa: contar pelo `iniciadoEm` com o relógio do navegador, como no protótipo, mais simples mas sujeito ao relógio local.
- **Data do apontamento é o dia em que o timer para**, em São Paulo, como no protótipo; um timer que passa da meia-noite fica inteiro no dia seguinte. (escolha do Mr. Whiz) — alternativa: o dia do início, o que mudaria o aviso e o grupo da lista em que o apontamento aparece.
- **Mais de 24h não vira apontamento**: o timer é apagado e o aviso manda lançar à mão — a coluna `minutos` só aceita até 1440 e inventar um teto lançaria horas que ninguém conferiu. (escolha do Mr. Whiz) — alternativa: manter o timer e pedir para descartar, o que pediria um botão a mais no cartão (o lembrete de timer esquecido está fora de escopo).
- **Pessoa removida do projeto ou projeto arquivado com o timer rodando**: parar apaga o timer e não lança nada, dizendo o motivo com o tempo medido. (escolha do Mr. Whiz) — alternativa: lançar mesmo assim, o que fugiria da regra da #20 de só gravar apontamento com alocação e projeto ativo.
- **Descrição não vai para o banco enquanto o timer corre**: fica no `localStorage` do navegador (conveniência para recarregar, como no protótipo) e só chega ao servidor ao parar. Em outro navegador ela não aparece. (escolha do Mr. Whiz) — alternativa: coluna `descricao` nulável em `timer` e uma action a cada mudança, mais escritas no banco por um rascunho.
- **Aba Timer aberta por padrão na tela real**, como o protótipo aprovado. Isso muda o `e2e/20-lancar-horas.spec.ts`: o ajudante `larissaAlocadaEmHoras` clica na aba "Lançar à mão" antes de conferir o `form` "Lançar horas" (o teste de sem projetos da #20 continua conferindo que não há formulário). O /fsf:dev ajusta esse teste no mesmo PR. (escolha do Mr. Whiz) — alternativa: abrir em "Lançar à mão" quando não há timer rodando, sem mexer no teste da #20, mas com o timer escondido atrás de um clique.
- **Rota `/api/e2e/timer`** para preparar o tempo decorrido no teste de aceite: o início fica no servidor e o `page.clock` não o alcança; o reset não serve, porque o timer precisa do projeto e da alocação criados pela UI antes. Segue a guarda do reset (só `E2E=1`, nunca com banco remoto). Padrão novo em `docs/arquitetura.md` ("Tempo do servidor no teste de aceite").
- **`valorAteAgora` vai para o domínio** junto das outras puras, com teste, mas sem AC nesta story: o cartão segue aceitando `valorHoraCentavos`, sempre `null` até a #26 (decisão do Design da #18).
- **Simulação do protótipo continua** em `?estado=padrao` e `?estado=rodando` (padrão "Página real com simulação"), agora em memória: o `TIMER_SIMULADO` fica, o `timer-simulado.ts` sai. O Design previa apagar os dois; manter a semente deixa `?estado=rodando` abrindo o cartão rodando para quem revisa. (escolha do Mr. Whiz) — alternativa: apagar também `src/lib/mocks/timer.ts` e o estado `rodando`.
- **Componentes:** nenhum novo em `estados/` nem `comum/`. `CartaoDePonto`, `OutroProjeto` e `SeletorDeProjeto` ficam em `src/components/horas/` (só a área de horas tem timer). A `ListaDeApontamentos` continua na área: o timer a usa pela mesma `TelaHoras`, sem segunda área.
- **Padrões novos em `docs/arquitetura.md`:** "Um por pessoa pela chave primária", "Relógio que corre na tela" e "Tempo do servidor no teste de aceite". Nenhum padrão existente muda, e nenhuma tela antiga é tocada além da `/horas`.
- Textos do timer em `src/lib/textos-timer.ts` (padrão "Lançamento pela pessoa da sessão": o domínio só devolve códigos).

### Notas de implementação

- **`fecharTimer` ganhou o desfecho `pessoa-inativa`**: a Técnica listava `lancado`, `curto`, `longo`, `nao-alocada` e `projeto-arquivado`, mas o comando também confere `user.ativo` (como o `registrarApontamento` da #20). Sem esse desfecho, uma pessoa desativada com timer rodando cairia em `projeto-arquivado`, com o motivo errado. O aviso é "Timer parado em … Sua conta está inativa: nada foi lançado." Na prática, a sessão de quem foi desativado já não vale, então é um caso de corrida.
- **Índice `timer_projeto_id_idx`** na tabela nova, para a FK de `projeto_id` (como `alocacao_pessoa_id_idx`).
- **`pararTimer` com `validacao`**: o `erro` é o mesmo texto do campo (`campos.descricao`), porque a tela só mostra o do campo.
- **Simulação**: `iniciarSimulado` e `pararSimulado` ficam em `src/components/horas/simulacao.ts`, ao lado do `lancarSimulado` da #20, com as regras puras do domínio e os textos de `src/lib/textos-timer.ts`. O `TIMER_SIMULADO` perdeu a `descricao` (ela não é mais parte do timer).
- **Componentes da área**: a descrição guardada no navegador ficou em `src/components/horas/descricao-guardada.ts` (o `useSyncExternalStore` do localStorage, com `try/catch`), e o `MensagemDoCampo`, que o `FormApontamento` e o cartão repetiam, virou `src/components/horas/mensagem-do-campo.tsx` (regra 2 de Componentes).
- **Timer num projeto que saiu da lista e nenhum projeto ativo**: a tela mostra só o cartão, sem as abas (não há onde lançar à mão). Depois de parar, o cartão some e a tela cai no estado vazio; o aviso do desfecho ("… nada foi lançado.") sobe para a `TelaHoras` (o `aoParar` do cartão o entrega) e aparece no `role=status` acima do estado vazio (achado do review, #77).
- **Regras puras da descrição e da duração** (`validarDescricaoDoTimer`, `desfechoPelaDuracao`): extraídas do `fecharTimer` para a simulação usar as mesmas, como o `lancarSimulado` da #20 usa o `validarApontamento` (achado do review).
