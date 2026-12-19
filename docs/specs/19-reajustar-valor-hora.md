---
issue: 19
epic: 6
slug: reajustar-valor-hora
status: dev
---

# #19 — Reajustar valor a partir de uma data

> Épico: #6 Valor hora por profissional e projeto · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** registrar um novo valor hora a partir de uma data, **para** que reajustes não mudem os meses passados.

### Contexto

CAP-3: um novo valor vale a partir da sua data; não pode haver dois valores do mesmo tipo vigentes na mesma data para o mesmo profissional e projeto.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-19.1 — Registra reajuste

```gherkin
Cenário: Registra reajuste
  Dado que Ana tem valor pago de R$ 80,00 no Portal desde 01/12/2026
  Quando registro valor pago de R$ 90,00 a partir de 01/02/2027
  Então o histórico mostra R$ 80,00 de 01/12/2026 a 31/01/2027
  E mostra R$ 90,00 a partir de 01/02/2027
```

#### AC-19.2 — Mesma data em conflito

```gherkin
Cenário: Mesma data em conflito
  Dado que Ana tem valor pago no Portal a partir de 01/02/2027
  Quando tento registrar outro valor pago para Ana no Portal a partir de 01/02/2027
  Então vejo a mensagem de que já existe valor pago vigente nessa data
```

### Fora de escopo

- Reajuste em lote para vários profissionais

## Design

Prototipada junto com a #18: as telas são as mesmas. Esta seção diz só o que é da #19.

### Rotas
- `/projetos/[id]/pessoas/[pessoaId]` (da #18) — o reajuste é o mesmo formulário de "Registrar um valor novo", com uma data posterior. O **Histórico** é uma tabela só, com uma seção por tipo (Valor pago, Valor cobrado) e, em cada uma, do valor mais novo para o mais antigo: a vigência ("02/06/2026 a 31/01/2027" ou "a partir de 01/02/2027"), a situação (Badge **Em vigor** ou **Programado**; o encerrado fica sem Badge e com o valor em `text-muted-foreground`) e o valor por hora em mono, à direita. Em "Em vigor hoje", um reajuste já registrado para depois aparece embaixo do valor: "Passa para R$ 78,40 em 01/01/2027".
- `/projetos/[id]` (da #16) — embaixo do valor em vigor de Pago/h ou Cobrado/h, o reajuste programado em letra menor ("R$ 78,40 em 01/01/2027").

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-19.1 | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=padrao` | Juliana Toledo tem valor pago de R$ 84,50 desde 02/06/2026. Preencha Valor pago por hora 90,00 e A partir de 01/02/2027 e clique em Registrar valor. No Histórico, Valor pago mostra R$ 84,50 de 02/06/2026 a 31/01/2027 e R$ 90,00 a partir de 01/02/2027 (Programado). Um histórico com reajuste já vencido: `/projetos/p-loja-serra-azul/pessoas/m-juliana-toledo?estado=padrao` |
| AC-19.2 | `/projetos/p-portal-pedidos/pessoas/m-rafael-okamoto?estado=padrao` | Rafael Okamoto já tem valor pago a partir de 01/01/2027. Preencha Valor pago por hora 80,15 e A partir de 01/01/2027 e clique em Registrar valor: o campo mostra "Já existe valor pago vigente a partir de 01/01/2027. Escolha outra data." e nada é registrado |

### Estados
| Estado | URL |
|---|---|
| Padrão (um tipo com reajuste programado) | `/projetos/p-portal-pedidos/pessoas/m-rafael-okamoto?estado=padrao` |
| Histórico com reajuste já vencido | `/projetos/p-loja-serra-azul/pessoas/m-juliana-toledo?estado=padrao` |
| Vazio | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=vazio`: o Histórico diz "Nenhum valor registrado para Juliana Toledo em Portal de pedidos…" |
| Carregando | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=carregando` |
| Erro | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=erro` |

### Componentes do DS
Os da #18. O Histórico usa `Table` com um `TableBody` por tipo, como as seções por cliente de `/projetos` (#15), e `Badge` para a situação. Novos: nenhum.

### Mocks
Os da #18 (`src/lib/mocks/valores-hora.ts` e `src/components/projetos/valores.ts`). Da #19: o reajuste programado do Rafael Okamoto no Portal de pedidos (01/01/2027) e o reajuste de março de 2026 da Juliana Toledo na Loja virtual. `historico()` calcula o fim de cada período como a véspera do valor seguinte do mesmo tipo, e `registrarValores()` recusa o mesmo tipo com a mesma data de início. O /fsf:dev troca por dados reais e apaga a simulação.

### Decisões para a spec técnica
- Conflito (AC-19.2) é **o mesmo tipo com a mesma data de início**. Uma data posterior a um valor existente não é conflito: encerra o anterior na véspera (AC-19.1). O fim de um período não é guardado, é calculado do valor seguinte, então "dois valores vigentes na mesma data" nunca acontece.
- Uma data **anterior** ao primeiro valor, ou entre dois valores, também é aceita e entra no histórico no lugar certo. Isso muda o valor de horas já apontadas nesse período: a spec decide se avisa ou se barra a data de um mês já fechado (#24).
- A mensagem do conflito diz o tipo e a data e pede outra data. Ela não oferece trocar o valor: corrigir um valor registrado está em aberto (veja a #18).
- O reajuste futuro aparece como **Programado** no histórico e como "Passa para … em …" no valor em vigor, para o gestor conferir antes de a data chegar.

### Autocrítica visual
A mesma rodada da #18 (veja lá): o histórico entrou nas capturas de padrão, vazio, pessoa inativa e projeto interno e nos roteiros de reajuste e conflito, em desktop e celular.
- Preciso — no celular, o período quebrava em três linhas → não quebra por dentro, e a situação vai para baixo dele.
- G1–G17 — não aparecem.

## Técnica

### Visão geral
O reajuste é um valor novo com data nova na tabela `valor_hora`, a mesma da #18 (esta spec a define no mínimo que a #19 precisa; a #18 usa a mesma tabela e o mesmo domínio). O fim de cada período não é guardado: é calculado como a véspera do valor seguinte do mesmo tipo, então nunca há dois valores vigentes no mesmo dia. A story acrescenta ao registro o conflito de data (mesmo tipo, mesma pessoa, mesmo projeto, mesma data de início) e liga ao banco o Histórico e o reajuste programado ("Passa para … em …") de `/projetos/[id]/pessoas/[pessoaId]` e de `/projetos/[id]`. Registrar é um único comando SQL, tudo ou nada, só para gestor.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `valor_hora` (nova) | `id` | text | PK |
| | `projeto_id` | text | not null, FK para `projeto.id` (sem cascade) |
| | `pessoa_id` | text | not null, FK para `user.id` (sem cascade) |
| | `tipo` | text | not null, check `tipo in ('pago', 'cobrado')` |
| | `centavos` | integer | not null, check `centavos > 0` |
| | `a_partir_de` | date | not null (dia civil, sem fuso: é o primeiro dia em que o valor vale) |
| | `created_at` | timestamptz | not null, default now (UTC) |
| | (restrições) | | **único `(projeto_id, pessoa_id, tipo, a_partir_de)`** (`valor_hora_vigencia_unique`): barra o conflito do AC-19.2 até em corrida; índice `valor_hora_pessoa_idx` em `(pessoa_id, projeto_id)` para a leitura por pessoa. Sem FK para `alocacao`: remover e realocar a pessoa não apaga o histórico de valores (veja a #16) |
| `projeto`, `user`, `alocacao` (existentes) | — | — | Sem mudança. |

Migração só aditiva (tabela nova). Nenhuma coluna de "fim": o período encerrado é derivado.

### Regras de negócio
- `registrarValoresHora(db, { projetoId, pessoaId, pago, cobrado, data, porId })` em `src/lib/domain/valores-hora.ts` — lê os textos com `lerReais` e `lerData` (da #18) e grava com um único `INSERT … SELECT … FROM (VALUES …)` com uma linha por tipo informado (`pagoCentavos` e/ou `cobradoCentavos`; `null` não grava), só se quem pede é gestor ativo, a pessoa está alocada no projeto e ativa, o projeto não está arquivado e o projeto tem cliente quando há `cobradoCentavos`, **e** `NOT EXISTS` de valor do mesmo tipo com a mesma `a_partir_de` para a pessoa no projeto. Uma data posterior, anterior ou entre dois valores não é conflito: o período anterior passa a terminar na véspera (AC-19.1). Se uma corrida bater no índice único, o erro `23505` é capturado e vira `conflito` (o comando falha inteiro: tudo ou nada). Sem linha gravada, uma leitura diz o motivo, nesta ordem: `sem-permissao`, `nao-alocada`, `pessoa-inativa`, `projeto-arquivado`, `projeto-interno` (cobrado em projeto interno) e `conflito` com os tipos em conflito nos `campos`. Devolve `{ ok: true, registrados: { tipo, centavos }[], aPartirDe }` ou `{ ok: false, erro, campos, aPartirDe? }` (AC-19.1, AC-19.2)
- `obterValorHoraDaPessoa(db, { projetoId, pessoaId, porId })` em `src/lib/domain/valores-hora.ts` — para o gestor ativo: todos os valores da pessoa no projeto (`id`, `tipo`, `centavos`, `aPartirDe` como `aaaa-mm-dd`, do mais antigo para o mais novo) mais o contexto da tela (projeto, cliente ou `null` no interno, pessoa com `ativo`, `alocadaEm`, `arquivado`). `null` se quem pede não é gestor ativo, o projeto não existe ou a pessoa não está alocada: a página responde 404 (AC-19.1)
- `listarValoresDoProjeto(db, { projetoId, porId })` em `src/lib/domain/valores-hora.ts` — para o gestor ativo, os valores de todas as pessoas do projeto, para a tabela de `/projetos/[id]` calcular o valor em vigor e o reajuste programado; `null` para quem não é gestor (AC-19.1)
- `historico(valores, tipo, dia)` em `src/lib/domain/valores-hora.ts` (pura) — do mais novo para o mais antigo; cada período termina na véspera do valor seguinte do mesmo tipo (`ate`, `null` sem seguinte) e a situação é `programado` (começa depois de `dia`), `em-vigor` ou `encerrado` (AC-19.1)
- `valorEmVigor(valores, tipo, dia)` em `src/lib/domain/valores-hora.ts` (pura) — o valor de data mais recente que já começou até `dia`, ou `null` (AC-19.1)
- `valorProgramado(valores, tipo, dia)` em `src/lib/domain/valores-hora.ts` (pura) — o próximo valor com `a_partir_de` depois de `dia`, para "Passa para … em …" (AC-19.1)
- `lerReais(texto)` em `src/lib/domain/valores-hora.ts` (pura) — "84,50", "84,5", "84", "1.287,40" e "R$ 84,50" viram centavos; vazio, formato inválido e zero são motivos distintos (a mensagem do zero é da #18) (AC-19.1)
- `lerData(texto)` em `src/lib/domain/valores-hora.ts` (pura) — `dd/mm/aaaa` ou 8 dígitos viram `aaaa-mm-dd`; `null` para data inexistente (31/02) (AC-19.1, AC-19.2)

### Contratos
- **Leitura de `/projetos/[id]/pessoas/[pessoaId]`:** `obterValorHoraDaPessoa(db, …)` → `page.tsx` (dentro de `<Suspense>`, `connection()` e `obterPessoaAtual()` antes de ler; padrão "Página real com simulação") → `TelaValorHora`, que calcula Em vigor, Programado e Histórico (`hoje` = `hojeIso()`) com `valorEmVigor`, `valorProgramado` e `historico` de `src/components/projetos/valores.ts`: esse módulo só filtra por pessoa e chama as funções puras do domínio, e as props vêm de `src/lib/types/valor-hora.ts`. `null` chama `notFound()`.
- **Leitura de `/projetos/[id]`:** `listarValoresDoProjeto(db, …)` → `TelaProjeto`, só para o gestor (para a profissional a leitura nem é chamada, e o domínio devolve `null` a quem não é gestor ativo); a linha de Pago/h e Cobrado/h mostra o reajuste programado em letra menor.
- **Server action** `registrarValorHora(anterior, formData)` em `src/app/(app)/projetos/[id]/pessoas/[pessoaId]/actions.ts` (campos `projetoId`, `pessoaId` ocultos, `pago`, `cobrado`, `data`) → `ResultadoRegistrarValor` (`{ ok: true, aviso }` ou `{ ok: false, motivo, erro, campos }`, padrão "Erro por campo da action") com `useActionState`; lê a sessão antes de tudo, passa os textos para `registrarValoresHora` (que lê com `lerReais` e `lerData`) e no sucesso faz `revalidatePath` da página da pessoa e de `/projetos/<id>`. Os textos vêm de `src/lib/textos-valor-hora.ts`, e cada texto de `campos` (`pago`, `cobrado`, `data`, `geral`) aparece junto do campo. Erros:
  - `sem-permissao`: "Só gestores podem definir o valor hora."
  - `validacao`, data inválida (campo `data`): "Informe a data no formato dd/mm/aaaa, como 01/02/2027." Valor zero, em branco, formato inválido ou acima do limite são da #18.
  - `conflito` (AC-19.2): "Já existe valor vigente nessa data. Escolha outra data." e, no campo de cada tipo em conflito, "Já existe valor pago vigente a partir de 01/02/2027. Escolha outra data." (ou "valor cobrado")
  - `nao-alocada`: "Essa pessoa não está mais neste projeto."
  - `pessoa-inativa`: "Essa pessoa está inativa: os valores ficam só para consulta."
  - `projeto-arquivado`: "Este projeto está arquivado: os valores ficam só para consulta."
  - `projeto-interno`: "Projeto interno não tem valor cobrado."
  - `servico`: "Não foi possível registrar agora. Nada foi alterado; tente de novo."
  - Sucesso (`aviso`, de `avisoDoRegistro`): "Registrado: valor pago de R$ 90,00 a partir de 01/02/2027. As horas de antes dessa data não mudam." (AC-19.1)

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `VALORES_HORA_SIMULADOS` (`src/lib/mocks/valores-hora.ts`) | Dados de `obterValorHoraDaPessoa` e `listarValoresDoProjeto`; o mock fica só para `?estado=` (modo protótipo, nunca em produção) |
| `valorEmVigor`, `valorProgramado`, `historico`, `lerReais`, `lerData` (`src/components/projetos/valores.ts`) | As funções puras de mesmo nome do domínio (`src/lib/domain/valores-hora.ts`); o `valores.ts` só filtra por pessoa e chama o domínio, e guarda o que a simulação ainda usa (`registrarValoresSimulado` em memória). `avisoDoRegistro` e as mensagens ficam em `src/lib/textos-valor-hora.ts`, usadas pela action e pela simulação |
| `registrarValores` em memória de `TelaValorHora` | A action `registrarValorHora`; a simulação (`?estado=` + `prototipoSemLoginPermitido()`) segue em memória com `registrarValoresSimulado` |
| `notFound()` em produção na página da pessoa | Sai: a página é real; fica o `notFound()` de `null` (sem permissão, projeto ou alocação inexistente) |
| `tela-valor-hora.tsx` com a regra de conflito embutida | A regra do conflito é só do domínio (o índice único e o `NOT EXISTS`); a tela só mostra a mensagem que a action devolve |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Pessoa alocada sem nenhum valor: o Histórico diz "Nenhum valor registrado para {pessoa} em {projeto}…" e o botão é Definir valor hora (texto do Design) |
| Carregando | `ValorHoraCarregando` no fallback do `<Suspense>` da página |
| Erro | Falha de leitura cai em `src/app/(app)/error.tsx` (`AvisoErroDaPagina`); falha da action vira a mensagem `servico` junto do formulário. Sem permissão, projeto ou alocação: 404 do Next |

### Plano de testes
| AC | Teste de aceite (`e2e/19-reajustar-valor-hora.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-19.1 | `AC-19.1 — Registra reajuste`: na página de valor hora de Larissa no Portal, preenche Valor pago por hora 90,00 e A partir de 01/02/2027, clica em Registrar valor, confere o `role=status` "Registrado: valor pago de R$ 90,00 a partir de 01/02/2027" e, na tabela do Histórico, a linha do R$ 80,00 com "01/12/2026 a 31/01/2027" e a do R$ 90,00 com "a partir de 01/02/2027" | Entrar como gestor do reset (`LIDA_GESTOR_*`), cadastrar o projeto Portal em `/projetos` pela UI, alocar Larissa (`LIDA_PROFISSIONAL_*`), abrir o nome dela e definir o valor pago de 80,00 a partir de 01/12/2026 pelo formulário (da #18). As datas são fixas: não depende do relógio | `registrarValoresHora` (grava um tipo ou os dois; data posterior encerra o anterior na véspera; data anterior e entre dois valores aceitas; `sem-permissao`, `nao-alocada`, `pessoa-inativa`, `projeto-arquivado`, `projeto-interno`), `obterValorHoraDaPessoa` (ordem, `null` para não gestor/sem alocação), `listarValoresDoProjeto` (`null` para não gestor), `historico` (véspera, situações), `valorEmVigor`, `valorProgramado`, `lerReais`, `lerData` em `src/lib/domain/valores-hora.test.ts` |
| AC-19.2 | `AC-19.2 — Mesma data em conflito`: registra o valor pago de 80,00 a partir de 01/02/2027 e tenta de novo o mesmo tipo e data; confere o `role=alert` "Já existe valor pago vigente a partir de 01/02/2027" e que o Histórico continua com uma linha só desse valor | Como no AC-19.1, registrando pela UI o primeiro valor com a data do cenário | `registrarValoresHora` (`conflito` por tipo; com os dois tipos e só um em conflito nada é gravado; a mesma data em tipo diferente não conflita; outra pessoa e outro projeto com a mesma data não conflitam; o índice único barra a corrida com `23505`) |

### Decisões e riscos
- **Dependência da #18:** a página, o formulário e a tabela de pessoas nascem na #18; a #19 só acrescenta o conflito, o reajuste programado e o Histórico. A tabela `valor_hora` e `registrarValoresHora` são as mesmas nas duas specs. Se a #19 for desenvolvida primeiro, o dev cria a tabela, o registro e a página com a parte mínima do formulário; a #18 então só acrescenta a validação do valor zero. O teste da #19 usa o formulário como "Dado" (um valor pago inicial registrado pela UI).
- Período de fim calculado, nunca guardado — o Design decide e a spec mantém: com `a_partir_de` único por tipo, nunca há dois vigentes na mesma data. Alternativa de guardar `ate`: exigiria atualizar a linha anterior no mesmo comando, sem ganho.
- Data de vigência em `date`, sem fuso (escolha do Mr. Whiz) — é um dia civil escolhido pela gestora, e "hoje" é calculado em `America/Sao_Paulo` por `hojeIso()`; alternativa: `timestamptz` à meia-noite de São Paulo, que arrisca virar o dia em UTC.
- Data anterior ao primeiro valor ou entre dois valores é aceita e entra no lugar certo do histórico (escolha do Mr. Whiz) — o Design deixa em aberto se avisa ou barra mês fechado; como o fechamento (#24) ainda não existe, nada tem a barrar agora. **Risco para a #24:** o reajuste retroativo muda o valor de horas já apontadas; a spec da #24 decide se `registrarValoresHora` passa a recusar data dentro de mês fechado, e este é o único ponto a mudar. Alternativa: barrar toda data anterior a hoje, o que impediria registrar o primeiro valor da #18 de 01/12/2026.
- Registrar é um único `INSERT … SELECT … WHERE NOT EXISTS` (sem transação, Neon HTTP); o `23505` da corrida falha o comando inteiro, então os dois tipos nunca ficam pela metade. Não há `ON CONFLICT DO NOTHING`, que gravaria um tipo e pularia o outro.
- Corrigir ou excluir um valor errado continua fora desta story (item em aberto da #18): a mensagem do conflito não oferece trocar o valor, e a decisão fica para a spec da #18 ou uma story nova.
- A barreira é o servidor: `registrarValoresHora` e as leituras recusam quem não é gestor ativo pelo `WHERE EXISTS`/`null`, não só a tela escondida (a regra de acesso da #18). O profissional recebe 404 na página.
- Funções puras (`lerReais`, `lerData`, `historico`, `valorEmVigor`, `valorProgramado`) ficam em `src/lib/domain/valores-hora.ts` para a tela e a action usarem a mesma regra; a tela só usa as puras, por `src/components/projetos/valores.ts`.
- Sem "Ajuste de teste para a spec técnica" no Design: nenhum teste de aceite existente muda.
- Padrão novo em `docs/arquitetura.md`: vigência por data de início com fim calculado.

### Notas de implementação
- A #18 foi mergeada antes desta story e, como a spec técnica dela decidiu, entregou a página inteira: a tabela `valor_hora` (com a migração `0007_elite_power_man`, já aplicada), o registro com o conflito de data, o histórico, o reajuste programado nas duas páginas e a action `registrarValorHora`. A #19 usa esse código como está: a tabela, a migração e as telas que este PR tinha criado antes saíram na resolução dos conflitos com a `main`, para não haver duas migrações da mesma tabela.
- Por isso os nomes das regras acima são os da #18: `obterValorHoraDaPessoa` (era `obterValoresDaPessoa`), `listarValoresDoProjeto` (era `valoresDasPessoasDoProjeto`, e devolve `null` em vez de lista vazia para quem não é gestor), `historico` (era `montarHistorico`); `registrarValoresHora` recebe os textos e valida, e o erro de cobrado em projeto interno é `projeto-interno` (era `sem-cobranca`). As mensagens da action são as de `src/lib/textos-valor-hora.ts`, com o erro por campo (padrão "Erro por campo da action" de `docs/arquitetura.md`).
- O que é só da #19 neste PR: os testes de aceite `e2e/19-reajustar-valor-hora.spec.ts` e, em `src/lib/domain/valores-hora.test.ts`, os testes de data posterior que encerra o anterior na véspera, de data anterior e entre dois valores aceitas, e de mesma data sem conflito em outro tipo, outra pessoa ou outro projeto.

### Alterações depois da aprovação

- 2026-12-19, pedido feito no painel da fábrica no PR #68 ("arruma os conflitos"): a Técnica passa a citar as funções que a #18 entregou na `main` (`obterValorHoraDaPessoa`, `listarValoresDoProjeto`, `historico`, `registrarValoresHora` com textos e erro `projeto-interno`) em vez dos nomes que este PR tinha criado — para resolver o conflito com a #18 sem duplicar a tabela e o domínio. Mudam junto o formato do retorno (`gravados` → `registrados`; os tipos em conflito vão em `campos`, não em `tipos`), o resultado da action (`ResultadoRegistrarValor` com `aviso` e `campos`) e as mensagens, que passam a ser as de `src/lib/textos-valor-hora.ts` ("Só gestores podem definir o valor hora.", uma mensagem para `pessoa-inativa`, outra para `projeto-arquivado` e uma para `projeto-interno`). Seções: Técnica (Regras de negócio, Contratos, Troca dos mocks, Plano de testes, Decisões e riscos). ACs: nenhum.
