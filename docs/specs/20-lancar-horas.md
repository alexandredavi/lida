---
issue: 20
epic: 7
slug: lancar-horas
status: spec
---

# #20 — Lançar horas manualmente

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** lançar a data, a duração e a descrição do que fiz num projeto, **para** que as minhas horas entrem no fechamento do mês.

### Contexto

CAP-4: todo apontamento tem profissional, projeto, data, duração e descrição. Só projetos em que a pessoa está alocada e ativos aparecem. Apontamento não faturável entra no pagamento e fica fora da cobrança.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-20.1 — Lança horas num projeto

```gherkin
Cenário: Lança horas num projeto
  Dado que estou alocada no projeto Portal
  Quando lanço 2h30 em 02/12/2026 no Portal com a descrição Reunião de kickoff
  Então o apontamento aparece na minha lista de 02/12/2026 com 2h30
```

#### AC-20.2 — Marca como não faturável

```gherkin
Cenário: Marca como não faturável
  Dado que estou lançando horas no Portal
  Quando marco o apontamento como não faturável e salvo
  Então o apontamento aparece com a marca de não faturável
```

#### AC-20.3 — Campos obrigatórios

```gherkin
Cenário: Campos obrigatórios
  Dado que estou lançando horas
  Quando tento salvar sem descrição ou com duração zero
  Então vejo o que falta preencher
  E o apontamento não é salvo
```

#### AC-20.4 — Sem projetos alocados

```gherkin
Cenário: Sem projetos alocados
  Dado que não estou alocada em nenhum projeto ativo
  Quando abro a tela de apontar horas
  Então vejo a mensagem de que preciso ser alocada num projeto pelo gestor
```

### Fora de escopo

- Timer
- Editar ou excluir apontamento
- Apontar por outra pessoa

## Design

### Rotas
- `/horas` — Apontar horas: à esquerda, o formulário do apontamento (Projeto, Data, Duração, O que você fez, Não faturável) com a ação principal **Lançar horas**; à direita, as horas da pessoa, um grupo por dia (do mais recente ao mais antigo) com o total do dia. Vista como a profissional da simulação, Juliana Toledo, alocada no Portal de pedidos e na Loja virtual (Cervejaria Serra Azul) e no Site institucional do estúdio (interno). Os links levam `&como=profissional` para o cabeçalho também mostrá-la. Protótipo: a página só existe fora da produção (`notFound()` em produção) e o item **Horas** entra na navegação só fora dela.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-20.1 | `/horas?estado=padrao&como=profissional` | Escolha Portal de pedidos, troque a data para 02/12/2026, escreva 2h30 em Duração e Reunião de kickoff em O que você fez, e clique em Lançar horas. O apontamento entra no grupo Quarta, 02/12/2026 com 2h30 (o total do dia passa de 1h45 para 4h15) e o aviso diz "2h30 lançadas em Portal de pedidos, 02/12/2026." |
| AC-20.2 | `/horas?estado=padrao&como=profissional` | Escolha Portal de pedidos, preencha duração e descrição, marque Não faturável e clique em Lançar horas. A linha nova mostra a marca Não faturável (a mesma do Retrabalho no banner de Natal, de 15/12). Em projeto interno a caixa não aparece: a tela diz que as horas ficam fora da cobrança de qualquer jeito |
| AC-20.3 | `/horas?estado=padrao&como=profissional` | Sem escolher projeto, escreva 0 em Duração, deixe a descrição vazia e clique em Lançar horas. Cada campo mostra o que falta ("Escolha o projeto.", "A duração precisa ser maior que zero.", "Escreva o que você fez.") e a lista não muda |
| AC-20.4 | `/horas?estado=vazio&como=profissional` | Sem projeto ativo: "Você ainda não está em nenhum projeto. Para lançar horas, peça ao gestor para alocar você num projeto ativo." e nenhum formulário |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/horas?estado=padrao&como=profissional` |
| Vazio (sem projeto ativo, AC-20.4) | `/horas?estado=vazio&como=profissional` |
| Carregando | `/horas?estado=carregando&como=profissional` |
| Erro | `/horas?estado=erro&como=profissional` |

Alocada mas sem nenhuma hora lançada, a lista diz "Nenhuma hora lançada ainda. O que você lançar aparece aqui, separado por dia." (não tem URL própria: é o mesmo vazio do mês novo na tela real).

### Componentes do DS
`Card` (o formulário, que é uma unidade), `Select`, `Input`, `Textarea`, `Label`, `Checkbox`, `Button`, `Table`, `Badge` (Não faturável). Novos: `Checkbox` (`npx shadcn@4.23.1 add checkbox`), para marcar o não faturável; nenhum outro.

### Componentes do produto
Reusados: `EstadoVazio`, `CarregandoLista` e `AvisoDeErro` de `src/components/estados/` (instalados neste PR pelo `ensure.mjs componentes`: o produto foi montado antes deles; a seção "Componentes" e as linhas "Componentes de estado" e "Erro de rota" entraram em `docs/arquitetura.md`). Novos, na área `src/components/horas/`: `tela-horas.tsx` (compõe a tela e guarda os apontamentos em memória), `form-apontamento.tsx` (o formulário e a validação por campo), `lista-de-apontamentos.tsx` (o livro-caixa por dia), `apontar.ts` (regras puras da simulação: ler duração e data, validar, agrupar por dia) e `textos.ts` (textos do erro, divididos com o `error.tsx`). Nenhum existente servia: é a primeira tela da área de horas, e a lista por dia com total não existe em outra área. Movidos para `comum/`: nenhum. O `src/components/app-shell.tsx` ganhou a prop `comPrototipo` e o item Horas só fora da produção.

### Mocks
`src/lib/mocks/apontamentos.ts` — as 13 horas que a Juliana Toledo já lançou em dezembro (01/12 a 17/12, durações quebradas, duas não faturáveis por serem do projeto interno e uma marcada à mão). Os projetos para apontar saem de `src/lib/mocks/alocacoes.ts` e `src/lib/mocks/projetos.ts` (alocados e sem arquivamento). Lançar é em memória: nada é gravado. O /fsf:dev troca por dados reais (a pessoa da sessão, as alocações e os apontamentos do banco), leva as regras de `src/components/horas/apontar.ts` para o domínio com testes, valida de novo na server action, tira o `notFound()` de produção e move Horas para a navegação normal.

### Autocrítica visual
Capturas de `/horas` nos quatro estados e nos três roteiros (lançar em 02/12, não faturável, campos obrigatórios), desktop e celular, em duas rodadas.

- Celular — o item novo Horas empurrou Time para fora do cabeçalho (o aperto já existia com quatro itens) → a navegação passou a quebrar linha (`flex-wrap`).
- G8 / Direto — no desktop, com a lista do mês, o formulário sumia ao rolar → o formulário acompanha a rolagem (`lg:sticky`): lançar continua a ação principal à vista.
- Direto — o título do card dizia "Lançar horas", igual ao botão → virou "Novo apontamento"; o botão é a única ação em cor primária.
- Acessibilidade — o rótulo Não faturável não marcava a caixa ao ser clicado → o rótulo passou a envolver a caixa.
- Texto — o aviso dizia "como não faturável" ao lançar em projeto interno → só diz quando a pessoa marcou a caixa num projeto com cliente.
- Preciso — durações em `font-mono tabular-nums` alinhadas à direita, no formato do AC (2h30, sempre com os minutos: 5h00). Escolha registrada: o DS pede hh:mm:ss, que é do timer (#21); o lançamento manual não tem segundos.
- Assinatura — não aparece aqui de propósito: o cartão de ponto é do timer (#21). A tela só usa o total do dia em mono, sem valor em R$ (o valor da profissional é da #26).
- G1–G7, G9–G17 — não aparecem (nada de card de KPI, gradiente ou grade de três; mocks com nomes, projetos e durações do Estúdio Paineira).

## Técnica

### Visão geral

A tela `/horas`, que hoje é só protótipo, passa a ler e gravar no banco: a pessoa da sessão vê os projetos ativos em que está alocada, lança um apontamento (projeto, data, duração, descrição, não faturável) e vê as próprias horas por dia. Nasce a tabela `apontamento`, base do timer (#21), da edição (#22), do fechamento (#23 a #26) e da cobrança (#27 e #28). A validação sai do cliente e passa a ser do servidor: o domínio devolve códigos por campo, e a action traduz para PT-BR. O item Horas entra na navegação normal e a página deixa de dar `notFound()` em produção.

### Modelo de dados

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `apontamento` (nova) | `id` | text | PK (`crypto.randomUUID()` no domínio) |
| | `pessoa_id` | text | not null, FK `user.id`. Quem trabalhou (na #20, sempre a pessoa da sessão) |
| | `projeto_id` | text | not null, FK `projeto.id`. Sem FK para `alocacao`: remover a pessoa do projeto não apaga o histórico (como no `valor_hora`) |
| | `data` | date (`mode: "string"`) | not null. O dia trabalhado (aaaa-mm-dd), sem fuso |
| | `minutos` | integer | not null, check `minutos > 0 and minutos <= 1440` |
| | `descricao` | text | not null, check `char_length(descricao) between 1 and 500` (já sem espaços nas pontas) |
| | `faturavel` | boolean | not null. Gravado no lançamento: `false` se o projeto é interno ou a pessoa marcou não faturável |
| | `created_at` | timestamptz | not null, default now() |
| | índices | | `(pessoa_id, data)` para a lista da pessoa e o fechamento por profissional; `(projeto_id, data)` para a cobrança por cliente |

Migração só aditiva (tabela nova). O reset dos testes já zera todas as tabelas.

### Regras de negócio

- `registrarApontamento(db, dados)` em `src/lib/domain/apontamentos.ts` — valida os campos (`validarApontamento`) e grava num único `INSERT … SELECT … WHERE EXISTS … RETURNING`: só grava se a pessoa está ativa, alocada no projeto, e o projeto e o cliente dele não estão arquivados. `faturavel` = projeto com cliente e não marcado como não faturável. Sem linha devolvida, uma leitura diz o motivo (`nao-alocada`, `projeto-arquivado`, `pessoa-inativa`) (AC-20.1, AC-20.2)
- `validarApontamento(campos)` em `src/lib/domain/apontamentos.ts` (pura) — projeto vazio, data inválida (`lerData` de `valores-hora.ts`, ano de 2000 a 2100), duração vazia, ilegível, zero ou acima de 24h, descrição vazia ou com mais de 500 caracteres: devolve só códigos por campo, nunca o texto da tela (AC-20.3)
- `lerDuracao(texto)` em `src/lib/domain/apontamentos.ts` (pura) — "2h30", "2h", "45min", "2:30", "2,5" e "2.5" viram minutos; texto que não é duração vira `null`; "0" vira 0 (AC-20.1, AC-20.3)
- `duracaoCurta(minutos)` em `src/lib/domain/apontamentos.ts` (pura) — 150 vira "2h30", 300 vira "5h00" (AC-20.1)
- `agruparPorDia(apontamentos)` em `src/lib/domain/apontamentos.ts` (pura) — um grupo por dia, do mais recente ao mais antigo, com o total do dia; dentro do dia, o último lançado vem antes (AC-20.1)
- `listarProjetosParaApontar(db, pessoaId)` em `src/lib/domain/apontamentos.ts` — só projetos em que a pessoa está alocada, sem arquivamento do projeto nem do cliente, com o nome do cliente (`null` no interno), em ordem de nome; pessoa inativa não tem nenhum (AC-20.1, AC-20.4)
- `listarApontamentos(db, pessoaId)` em `src/lib/domain/apontamentos.ts` — as últimas 200 linhas da pessoa, da data mais recente para a mais antiga e, no mesmo dia, o último lançado primeiro; só as dela, nunca de outra pessoa. Inclui projeto hoje arquivado ou do qual ela saiu (AC-20.1, AC-20.2)

### Contratos

- **Leitura:** `listarProjetosParaApontar` e `listarApontamentos` → `src/app/(app)/horas/page.tsx` (confere `obterPessoaAtual()` antes) → `TelaHoras` com `ProjetoParaApontar[]` e `Apontamento[]` de `src/lib/types/apontamento.ts` (o tipo não muda).
- **Server action** `lancarHoras(anterior, formData)` em `src/app/(app)/horas/actions.ts` → `{ ok: true, aviso, apontamento }` · `{ ok: false, motivo, erro, campos }` (padrão "Erro por campo da action"). Lê a pessoa da sessão; sem sessão devolve `sem-permissao`. Campos do formulário: `projetoId`, `data`, `duracao`, `descricao`, `naoFaturavel`. Revalida `/horas`. erros:
  - `validacao` · "Confira os campos." com `campos`: "Escolha o projeto.", "Informe a data." / "Use a data no formato dd/mm/aaaa.", "Informe a duração. Ex.: 2h30." / "Não entendi a duração. Escreva como 2h30, 45min ou 1,5." / "A duração precisa ser maior que zero." / "A duração passa de 24h num dia só.", "Escreva o que você fez." / "A descrição passa de 500 caracteres."
  - `nao-alocada` · "Você não está mais neste projeto. Peça ao gestor para alocar você."
  - `projeto-arquivado` · "Este projeto foi arquivado. Escolha outro projeto."
  - `sem-permissao` (sem sessão) · "Entre de novo para lançar horas."
  - `pessoa-inativa` · "Sua conta está inativa."
  - `servico` · "Não foi possível lançar agora. Nada foi salvo; tente de novo."
  - Aviso de sucesso: "2h30 lançadas em Portal, 02/12/2026." (com ", como não faturável" só quando marcado num projeto com cliente), o mesmo texto do protótipo, em `src/lib/textos-apontamento.ts`.

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `APONTAMENTOS_SIMULADOS` (`src/lib/mocks/apontamentos.ts`) | `listarApontamentos(db, pessoa.id)`; o mock fica só para `?estado=` |
| `ALOCACOES_SIMULADAS` + `PROJETOS_SIMULADOS` + `CLIENTES_SIMULADOS` em `projetosParaApontar` | `listarProjetosParaApontar(db, pessoa.id)` |
| `PROFISSIONAL_DO_PROTOTIPO` na página | `obterPessoaAtual()` (a simulação só com `?estado=` e `prototipoSemLoginPermitido()`) |
| `validarApontamento`, `lerDuracao`, `duracaoCurta`, `agruparPorDia` em `src/components/horas/apontar.ts` | `src/lib/domain/apontamentos.ts`; `apontar.ts` é apagado (`diaDaSemana` vai junto para o domínio, pura) |
| `aoSalvar` em memória do `FormApontamento` | `lancarHoras` com `useActionState`; a tela limpa duração, descrição e a caixa no sucesso e mantém projeto e data. Na simulação (`?estado=`), segue em memória, sem tocar o banco |
| `notFound()` em produção e `NAVEGACAO_DO_PROTOTIPO` | Saem: Horas entra em `NAVEGACAO` e `comPrototipo` do `AppShell` perde o motivo de existir |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem projeto ativo alocado → `EstadoVazio` "Você ainda não está em nenhum projeto" (sem formulário). Alocada sem horas → o texto "Nenhuma hora lançada ainda. O que você lançar aparece aqui, separado por dia." na lista |
| Carregando | `CarregandoLista` (rótulo "Carregando suas horas") no fallback do Suspense da página |
| Erro | `src/app/(app)/horas/error.tsx` com `AvisoDeErro` e `retry` (já existe); falha da action vira a mensagem `servico` junto do formulário, sem perder o que foi digitado |

### Plano de testes

Preparação comum (só pela UI): o gestor Bruno entra, cadastra o cliente Acme e o projeto Portal e aloca a profissional Larissa (como nos testes da #18); a Larissa entra num segundo contexto do navegador e abre `/horas`.

| AC | Teste de aceite (`e2e/20-lancar-horas.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-20.1 | `AC-20.1 — Lança horas num projeto`: escolhe Portal, data 02/12/2026, 2h30, "Reunião de kickoff"; confere o grupo de 02/12/2026 com a linha e 2h30 | Gestor cadastra Acme e Portal e aloca Larissa pela UI | `registrarApontamento` (grava e devolve o apontamento), `lerDuracao`, `duracaoCurta`, `agruparPorDia`, `listarProjetosParaApontar`, `listarApontamentos` |
| AC-20.2 | `AC-20.2 — Marca como não faturável`: marca a caixa, lança e confere a marca "Não faturável" na linha nova | Igual ao AC-20.1 | `registrarApontamento` (`faturavel` falso com a caixa marcada, falso no projeto interno, verdadeiro no projeto com cliente) |
| AC-20.3 | `AC-20.3 — Campos obrigatórios`: sem projeto, duração 0 e descrição vazia; confere as três mensagens (`role=alert`) e que a lista não ganha linha | Igual ao AC-20.1 | `validarApontamento` (um código por campo), `registrarApontamento` (não grava com campo inválido) |
| AC-20.4 | `AC-20.4 — Sem projetos alocados`: a Larissa entra sem alocação e vê a mensagem de pedir ao gestor; sem formulário | Só o reset: Larissa existe sem nenhuma alocação | `listarProjetosParaApontar` (vazio sem alocação, com projeto arquivado e com pessoa inativa) |

Também em unidade (regras sem AC próprio, de segurança): `registrarApontamento` recusa projeto onde a pessoa não está alocada, projeto ou cliente arquivado e pessoa inativa; `listarApontamentos` não devolve horas de outra pessoa; descrição de 501 caracteres e minutos acima de 1440 são barrados.

### Decisões e riscos

- **Tabela `apontamento` guarda `faturavel` no lançamento**, e não o deriva depois do projeto — o projeto interno nunca é faturável e o fechamento e a cobrança leem o que foi lançado. Sem `valor_hora` copiado: o valor vigente na data é calculado no fechamento (#23), como o PRD pede.
- **Duração em minutos inteiros**, até 1440 por apontamento, sem segundos (o timer da #21 arredonda para minuto ao salvar). A tela mostra `2h30`, sempre com os minutos; o DS pede hh:mm:ss só para o timer.
- **Validação só no servidor**, sem repetir no cliente: o padrão "Erro por campo da action" (#18) vale; o formulário passa de `noValidate` com validação local para `useActionState` e a tela não perde o digitado quando falha. Isso troca o `validarApontamento` do protótipo (em `src/components/horas/apontar.ts`) pelo do domínio.
- **Datas aceitas de 2000 a 2100**, como no valor hora (`lerData` reaproveitada de `valores-hora.ts`, em vez de uma segunda cópia). Data futura é permitida: o PRD não proíbe, e o fechamento mostra o que foi lançado; registrado como risco, caso a #22 ou o review peçam um limite.
- **Lista limitada às últimas 200 linhas**, sem filtro por mês, para o teste de aceite (data fixa 02/12/2026) não depender do dia em que roda. Paginação e filtro por mês ficam para quando a lista crescer (risco baixo no MVP). (escolha do Mr. Whiz) — alternativa: só o mês corrente e o anterior, o que exigiria `page.clock` no servidor, que não alcança.
- **Quem lança é sempre a pessoa da sessão**, gestor ou profissional (o gestor alocado também aponta; "apontar por outra pessoa" está fora de escopo). A action nunca lê `pessoaId` do formulário. (escolha do Mr. Whiz) — alternativa: só profissional, o que impediria o gestor-sócio de apontar as próprias horas.
- **Projeto arquivado ou pessoa removida do projeto depois de lançar**: as horas ficam na lista (o projeto aparece pelo nome, o que a lista do protótipo já mostra), mas não entram em novas escolhas.
- **Padrões novos em `docs/arquitetura.md`:** "Lançamento por pessoa da sessão" (a action lê a pessoa só da sessão e o domínio confere alocação e arquivamento no mesmo `INSERT … SELECT`). A regra 8 de "Login e modo protótipo" deixa de citar `/horas` como exemplo vivo: o dev da #20 move o item para a navegação normal. Nenhuma tela antiga muda.
- **Componentes:** nenhum componente novo em `estados/` nem `comum/`; a lista por dia e o formulário seguem na área `src/components/horas/` (nenhuma outra área as usa hoje). A #21 vai usar a lista: quando usar, ela sobe para `comum/` (regra 2 de Componentes).
- **Risco de sobreposição com a #21:** a coluna `minutos` e os índices servem ao timer; se o timer precisar de início e fim, a #21 acrescenta colunas nuláveis (migração aditiva).
