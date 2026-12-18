---
issue: 18
epic: 6
slug: definir-valor-hora
status: dev
---

# #18 — Definir valor pago e cobrado

> Épico: #6 Valor hora por profissional e projeto · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** definir o valor hora pago e o valor hora cobrado de um profissional num projeto, **para** que o Lida calcule pagamento e cobrança sem planilha.

### Contexto

CAP-3: valores em reais com centavos, cada um com data de início. Só gestores veem e definem valores.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-18.1 — Define os dois valores

```gherkin
Cenário: Define os dois valores
  Dado que Ana está alocada no projeto Portal
  Quando defino para Ana no Portal o valor pago de R$ 80,00 e o valor cobrado de R$ 150,00 a partir de 01/12/2026
  Então vejo os dois valores vigentes desde 01/12/2026
```

#### AC-18.2 — Valor inválido

```gherkin
Cenário: Valor inválido
  Dado que estou definindo o valor hora de Ana no Portal
  Quando informo o valor pago de R$ 0,00
  Então vejo a mensagem de que o valor precisa ser maior que zero
```

#### AC-18.3 — Sem valor definido

```gherkin
Cenário: Sem valor definido
  Dado que Ana está alocada no Portal sem valores definidos
  Quando abro as pessoas do projeto Portal
  Então vejo Ana marcada como sem valor hora
```

#### AC-18.4 — Profissional não vê valores

```gherkin
Cenário: Profissional não vê valores
  Dado que entrei como profissional
  Quando abro o projeto Portal
  Então não vejo valores hora de ninguém
```

### Fora de escopo

- Valor padrão por profissional ou por projeto
- Valor por tipo de atividade

## Design

### Rotas
- `/projetos/[id]` (da #16) — para o gestor, a tabela "Pessoas em …" ganha as colunas **Pago/h** e **Cobrado/h** com o valor em vigor hoje (só Pago/h em projeto interno, que não cobra de ninguém) e, embaixo do valor, um reajuste já registrado para depois ("R$ 78,40 em 01/01/2027", da #19). Quem está alocado sem valor em vigor ganha o Badge **Sem valor hora** (ou **Sem valor pago** / **Sem valor cobrado** quando falta um só) e "—" na coluna, e a linha de resumo diz quantos estão assim. O nome da pessoa leva à página de valor hora. No celular, as colunas de valor e a data de alocação saem e os valores vão para baixo do nome. A profissional vê a tabela como hoje, sem valor nenhum (AC-18.4).
- `/projetos/[id]/pessoas/[pessoaId]` (nova) — o valor hora de uma pessoa num projeto, só para o gestor. Três blocos separados por `Separator`: **Em vigor hoje** (os dois valores em `font-mono text-2xl`, com a data de início; sem valor, o Badge e o que isso causa no fechamento), o formulário **Definir o valor hora** / **Registrar um valor novo** (Valor pago por hora, Valor cobrado por hora e A partir de, com a ação principal **Definir valor hora** / **Registrar valor**) e o **Histórico** (#19). Projeto interno: só o valor pago. Projeto arquivado (#17) ou pessoa inativa (#13): só consulta, sem o formulário.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-18.1 | `/projetos/p-portal-pedidos/pessoas/m-caio-mendes?estado=padrao` | Caio Mendes ainda não tem valor no Portal de pedidos. Preencha Valor pago por hora 80,00, Valor cobrado por hora 150,00 e A partir de 01/12/2026 e clique em Definir valor hora. "Em vigor hoje" passa a mostrar R$ 80,00 e R$ 150,00 desde 01/12/2026, e os dois entram no Histórico |
| AC-18.2 | `/projetos/p-portal-pedidos/pessoas/m-caio-mendes?estado=padrao` | Preencha Valor pago por hora 0,00 e clique em Definir valor hora: o campo mostra "O valor pago precisa ser maior que zero." e nada é registrado |
| AC-18.3 | `/projetos/p-portal-pedidos?estado=padrao` | Na tabela de pessoas, Caio Mendes aparece com o Badge Sem valor hora e "—" em Pago/h e Cobrado/h; o resumo diz "1 sem valor hora" |
| AC-18.4 | `/projetos/p-portal-pedidos?estado=padrao&como=profissional` | A tela aparece como Juliana Toledo (profissional): a tabela de pessoas sem Pago/h, Cobrado/h, os Badges de valor e o link do nome. A página de valor hora com `&como=profissional` dá 404 |

### Estados
| Estado | URL |
|---|---|
| Projeto, visão do gestor | `/projetos/p-portal-pedidos?estado=padrao` |
| Projeto, visão da profissional | `/projetos/p-portal-pedidos?estado=padrao&como=profissional` |
| Projeto interno (só Pago/h) | `/projetos/p-interno-treinamento?estado=padrao` |
| Valor hora, padrão | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=padrao` |
| Valor hora, pessoa sem valor | `/projetos/p-portal-pedidos/pessoas/m-caio-mendes?estado=padrao` |
| Valor hora, projeto interno | `/projetos/p-interno-treinamento/pessoas/m-ana-ferreira?estado=padrao` |
| Valor hora, pessoa inativa (só consulta) | `/projetos/p-prontuario/pessoas/m-otavio-nunes?estado=padrao` |
| Vazio | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=vazio` (a pessoa sem nenhum valor). O vazio da página do projeto segue o da #16 |
| Carregando | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=carregando` |
| Erro | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=erro` |

### Componentes do DS
`Table` (pessoas e histórico), `Badge` (Sem valor hora, Em vigor, Programado, Inativo), `Input` e `Label` (valores e data), `Button`, `Separator`, `Skeleton`, `Alert` (erro, pelo `AvisoErroDaPagina`). Novos: nenhum. A data é um `Input` de texto com `dd/mm/aaaa` (o DS não tem seletor de data, e o campo nativo muda de formato conforme o navegador).

### Mocks
`src/lib/mocks/valores-hora.ts` — os valores pago e cobrado das pessoas alocadas nos projetos do Estúdio Paineira, em centavos e com data de início. No Portal de pedidos: Caio Mendes sem valor (AC-18.1 a 18.3), Juliana Toledo com os dois valores e Rafael Okamoto com um reajuste do valor pago programado para 01/01/2027 (#19). Tipos em `src/lib/types/valor-hora.ts`. As regras em memória (`valorEmVigor`, `valorProgramado`, `historico`, `lerReais`, `lerData`, `registrarValores`) estão em `src/components/projetos/valores.ts`. A página nova só existe fora da produção (`notFound()` em produção). O /fsf:dev troca tudo por dados reais e apaga a simulação.

`src/lib/formato.ts` ganhou `reais()`, `hojeIso()` e `dataDoIso()`, que ficam para os dados reais. O modo protótipo ganhou `?como=profissional` (`src/lib/prototipo.ts`, `src/proxy.ts` e o layout do grupo `(app)`; regra 7 de "Login e modo protótipo" em `docs/arquitetura.md`): a simulação mostra a tela como a profissional Juliana Toledo, para ver o AC-18.4 sem login.

### Decisões para a spec técnica
- Valor em centavos (inteiro), nunca em ponto flutuante. O campo aceita "84,50", "84,5", "84", "1.287,40" e "R$ 84,50".
- Uma página por pessoa no projeto, e não um `Dialog`: o DS reserva o `Dialog` para confirmar ação irreversível, e o histórico (#19) precisa de espaço.
- Um envio registra um ou os dois valores com a mesma data. É tudo ou nada: com erro em qualquer campo (valor zero, formato, data, conflito da #19), nenhum valor é registrado.
- Projeto interno não tem valor cobrado: nem coluna, nem campo, nem pendência.
- "Sem valor hora" é não ter valor **em vigor hoje** de algum tipo exigido. Uma pessoa com só um reajuste futuro também fica marcada. O Badge diz qual falta.
- A profissional não vê valor de ninguém, nem o próprio (AC-18.4): sem as colunas na página do projeto e com 404 na página de valor hora. O "meu valor do mês" é da #26. A barreira real é a do servidor, não a tela.
- Projeto arquivado e pessoa inativa: os valores ficam só para consulta.
- A data começa preenchida com hoje e aceita `dd/mm/aaaa` ou só os 8 dígitos. Data que não existe (31/02) é recusada.
- **Fica em aberto:** corrigir um valor registrado errado. Pela regra da #19, a mesma data não aceita outro valor do mesmo tipo, e nenhuma story deste épico edita ou exclui um valor. Sugestão para a spec: permitir excluir um valor que nenhum mês fechado usou (#24), ou registrar isso como story nova.

### Autocrítica visual
Capturas de `/projetos/[id]` (gestor, profissional, projeto interno) e de `/projetos/[id]/pessoas/[pessoaId]` em cada estado acima, mais os roteiros dos ACs (definir os dois valores, valor zero, reajuste, conflito de data), em desktop e celular, em duas rodadas.
- Preciso — no celular, as colunas Pago/h e Cobrado/h empurravam a tabela de pessoas para fora da tela (Cobrado/h e Remover cortados) → abaixo de `sm`, as colunas de valor e a data de alocação somem e os valores vão para baixo do nome, um por linha quando não cabem lado a lado.
- Preciso — no celular, o período do histórico quebrava em três linhas ("05/03/2025 / a / 28/02/2026") → o período não quebra por dentro e a situação (Em vigor, Programado) vai para baixo dele.
- G16 — valores redondos nos mocks (R$ 162,00, R$ 135,00, R$ 68,00) → R$ 163,40, R$ 134,70 e R$ 68,35.
- Direto — "alocada em" no subtítulo da página não serve para todo mundo (Caio, Rafael) → "no projeto desde"; "está inativo" → "Pessoa inativa: os valores de … ficam só para consulta"; o resumo "Abra a pessoa para definir" → "Clique no nome para definir".
- Sereno — o Badge Sem valor hora usa `destructive` (o DS dá esse papel à pendência); é o único elemento em cor de alerta da tabela, e a única ação primária da página de valor hora é o botão do formulário.
- G1–G15 e G17 — não aparecem. Os nomes do AC (Ana, Portal) viraram mocks do nicho (Caio Mendes, Juliana Toledo, Portal de pedidos).

## Técnica

### Visão geral
Nasce a tabela `valor_hora`: cada linha é um valor (pago ou cobrado) de uma pessoa num projeto, com a data a partir da qual vale. As páginas `/projetos/[id]` (colunas Pago/h e Cobrado/h e o Badge de pendência, só para o gestor) e `/projetos/[id]/pessoas/[pessoaId]` (nova: em vigor hoje, formulário e histórico) deixam de ser simulação e leem o banco. Registrar é uma server action que chama uma função de domínio de um único comando SQL, tudo ou nada. Como a tabela, o registro e o histórico são os mesmos da #19, **esta story entrega a página inteira**, inclusive o conflito de data e o histórico com reajuste; a spec da #19 acrescenta só os testes dos seus ACs. O valor nunca é lido fora da função de domínio que confere que quem pede é gestor ativo.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `valor_hora` (nova) | `id` | text | PK (UUID gerado no domínio) |
| | `projeto_id` | text | not null, FK para `projeto.id` (sem cascade) |
| | `pessoa_id` | text | not null, FK para `user.id` (sem cascade) |
| | `tipo` | text | not null, check `tipo in ('pago', 'cobrado')` |
| | `centavos` | integer | not null, check `centavos > 0 and centavos <= 10000000` (R$ 100.000,00 por hora é o teto) |
| | `a_partir_de` | date | not null; dia civil (aaaa-mm-dd, sem fuso: é a data que a pessoa digita, e vale no dia de São Paulo) |
| | `criado_por_id` | text | not null, FK para `user.id` (quem registrou) |
| | `created_at` | timestamptz | not null, default now (UTC) |
| | (restrições) | | **Único `(projeto_id, pessoa_id, tipo, a_partir_de)`** (`valor_hora_vigencia_unique`): dois valores do mesmo tipo não começam no mesmo dia (o conflito da #19). Esse índice também serve a leitura "valores da pessoa no projeto". Índice `valor_hora_projeto_id_idx` em `projeto_id` (a tabela de pessoas do projeto lê todos os valores dele); `valor_hora_pessoa_id_idx` em `pessoa_id` (#26) |
| `alocacao`, `projeto`, `user` (existentes) | — | — | Sem mudança. **Sem FK para `alocacao`**: remover e realocar uma pessoa (#16) não apaga o histórico de valores. Valor só é gravado para quem está alocada **no momento** do registro |

O fim de cada período **não é guardado**: é a véspera do próximo valor do mesmo tipo, calculado na leitura (decisão do Design). Migração só aditiva (tabela nova).

### Regras de negócio
- `lerReais(texto)` em `src/lib/domain/valores-hora.ts` (pura) — "84,50", "84,5", "84", "1.287,40" e "R$ 84,50" viram centavos; vazio, formato inválido, zero e acima de R$ 100.000,00 viram `{ ok: false, motivo: "vazio" | "formato" | "zero" | "limite" }`. Nunca usa ponto flutuante (AC-18.1, AC-18.2)
- `lerData(texto)` em `src/lib/domain/valores-hora.ts` (pura) — `dd/mm/aaaa` ou 8 dígitos viram `aaaa-mm-dd`; dia que não existe (31/02) e ano fora de 2000 a 2100 viram `null` (AC-18.1)
- `valorEmVigor(valores, tipo, dia)`, `valorProgramado(valores, tipo, dia)` e `historico(valores, tipo, dia)` em `src/lib/domain/valores-hora.ts` (pura) — em vigor é o de data mais recente que já começou; programado é o primeiro que ainda não começou; o histórico vai do mais novo ao mais antigo, com o fim de cada período na véspera do seguinte e a situação `encerrado`, `em-vigor` ou `programado`. A tela as usa com `hoje` calculado no servidor (AC-18.1, AC-18.3)
- `registrarValoresHora(db, { projetoId, pessoaId, pago, cobrado, data, porId })` em `src/lib/domain/valores-hora.ts` — valida os textos com `lerReais` e `lerData` (campo vazio = tipo não informado; nenhum informado = erro `geral`; erros de todos os campos voltam juntos) e grava **um ou os dois valores com a mesma data num único `INSERT … SELECT FROM (VALUES …) … WHERE EXISTS (gestor ativo) AND EXISTS (alocação de `pessoaId` em `projetoId`) AND EXISTS (projeto com `arquivado_em` nulo) AND EXISTS (pessoa ativa) AND NOT EXISTS (valor do mesmo tipo na mesma data) AND (cobrado só se `projeto.cliente_id` não é nulo) RETURNING`**. Com uma linha a menos que o pedido, nada é gravado (um comando é atômico) e uma leitura diz o motivo, nesta ordem: `sem-permissao`, `nao-alocada`, `projeto-arquivado`, `pessoa-inativa`, `projeto-interno` (cobrado num projeto sem cliente) e `conflito` (com o tipo e a data). Se duas pessoas registram o mesmo tipo e a mesma data ao mesmo tempo, o índice único barra a segunda: a violação `23505` (no erro ou na `cause`) também vira `conflito`. Devolve `{ ok: true, registrados: { tipo, centavos }[], aPartirDe }` ou `{ ok: false, erro: "validacao" | "sem-permissao" | …, campos }`, com `campos` em códigos por campo (`pago`, `cobrado`, `data`, `geral`) e sem texto de tela (AC-18.1, AC-18.2)
- `listarValoresDoProjeto(db, { projetoId, porId })` em `src/lib/domain/valores-hora.ts` — todos os valores das pessoas do projeto (`pessoaId`, `tipo`, `centavos`, `aPartirDe`), ou `null` se quem pede não é gestor ativo. É a única leitura de valor da página do projeto, e só o gestor a chama (AC-18.3, AC-18.4)
- `obterValorHoraDaPessoa(db, { projetoId, pessoaId, porId })` em `src/lib/domain/valores-hora.ts` — o projeto (nome, cliente, `arquivadoEm`), a pessoa alocada (nome, papel, `ativo`, `alocadaEm`) e os valores dela no projeto, ou `null` se quem pede não é gestor ativo, o projeto não existe ou a pessoa não está alocada (a tela vira 404) (AC-18.1, AC-18.4)

### Contratos
- **Leitura de `/projetos/[id]`:** `obterProjetoComPessoas(db, id)` (#16) e, só se a sessão for de gestor, `listarValoresDoProjeto(db, …)` → `TelaProjeto` com `valores` (a profissional recebe `valores` indefinido: sem colunas, Badges ou link) e `hoje` (`hojeIso()` do servidor). A simulação por `?estado=` e `?como=profissional` segue como está, com os mocks.
- **Leitura de `/projetos/[id]/pessoas/[pessoaId]`:** `obterValorHoraDaPessoa(db, …)` → `TelaValorHora`. Dentro de `<Suspense>`, `connection()` antes, `obterPessoaAtual()` confere a sessão antes de ler (padrão "Página real com simulação"); `null` ou sessão de profissional chama `notFound()`. Sai o `notFound()` em produção. Com `?estado=padrao|vazio|carregando|erro` e `prototipoSemLoginPermitido()`, segue a simulação.
- **Server action** `registrarValorHora(anterior, formData)` em `src/app/(app)/projetos/[id]/pessoas/[pessoaId]/actions.ts` (campos `projetoId` e `pessoaId` ocultos, `pago`, `cobrado`, `data`) → `ResultadoRegistrarValor` (usada com `useActionState`; no sucesso, `revalidatePath("/projetos/<id>")` e `revalidatePath("/projetos/<id>/pessoas/<pessoaId>")`). Confere a sessão antes de tudo. É o `ResultadoAcao` com um `campos` a mais no erro: `{ ok: false, motivo, erro, campos: { pago?, cobrado?, data?, geral? } }`, e cada texto de `campos` aparece junto do campo. Motivos e erros:
  - `sem-permissao`: "Só gestores podem definir o valor hora."
  - `validacao`, por campo: valor pago ou cobrado `zero` "O valor pago precisa ser maior que zero." (ou "cobrado"); `formato` "Informe o valor pago em reais, como 84,50."; `limite` "O valor pago não pode passar de R$ 100.000,00."; data "Informe a data no formato dd/mm/aaaa, como 01/02/2027."; `geral`: "Preencha o valor pago, o valor cobrado ou os dois." (projeto interno: "Preencha o valor pago.")
  - `conflito`: no campo do tipo, "Já existe valor pago vigente a partir de 01/01/2027. Escolha outra data." (ou "cobrado")
  - `nao-alocada`: "Essa pessoa não está mais neste projeto."
  - `projeto-arquivado`: "Este projeto está arquivado: os valores ficam só para consulta."
  - `pessoa-inativa`: "Essa pessoa está inativa: os valores ficam só para consulta."
  - `projeto-interno`: "Projeto interno não tem valor cobrado."
  - `servico`: "Não foi possível registrar agora. Nada foi alterado; tente de novo."
  - Sucesso: `{ ok: true, aviso }` com "Registrado: valor pago de R$ 80,00 e valor cobrado de R$ 150,00 a partir de 01/12/2026. As horas de antes dessa data não mudam." (AC-18.1)

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `VALORES_HORA_SIMULADOS` (`src/lib/mocks/valores-hora.ts`) | Dados de `listarValoresDoProjeto` e `obterValorHoraDaPessoa`; o mock fica só para `?estado=` (modo protótipo, nunca em produção) |
| `registrarValores`, `avisoDoRegistro` e o estado local de `TelaValorHora` (`src/components/projetos/valores.ts`) | A action `registrarValorHora` com `useActionState`; as regras passam a ser `registrarValoresHora`. A simulação mantém uma cópia em memória só para a tela simulada |
| `lerReais`, `lerData`, `valorEmVigor`, `valorProgramado`, `historico`, `diaAnterior` (`valores.ts`) | As funções puras de `src/lib/domain/valores-hora.ts`; `valores.ts` passa a reexportá-las para a simulação, sem duplicar a regra |
| `notFound()` em produção em `/projetos/[id]/pessoas/[pessoaId]` | Sai: a página é real. Ficam o 404 da profissional, do projeto ou da pessoa que não existem ou não estão alocadas |
| Prop `valores` de `TelaProjeto` e `TelaValorHora` (`ValorHora[]` do mock) | O mesmo tipo `ValorHora` de `src/lib/types/valor-hora.ts`, montado dos dados do domínio (sem `id` do banco na tela) |
| `?como=profissional` | Continua só na simulação (regra 7 de "Login e modo protótipo"); com dados reais vale o papel da sessão |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Pessoa sem nenhum valor: Histórico diz "Nenhum valor registrado para {pessoa} em {projeto}. Cada valor novo entra aqui com a data em que começa a valer.", "Em vigor hoje" mostra o Badge **Sem valor hora** e o formulário se chama **Definir o valor hora**. Na página do projeto, a linha leva o Badge **Sem valor hora** (ou **Sem valor pago** / **Sem valor cobrado**) e "—", e o resumo diz quantas estão assim |
| Carregando | `ValorHoraCarregando` e `ProjetoCarregando` no fallback do `<Suspense>` (já existem do protótipo e seguem o formato de `CarregandoLista`) |
| Erro | Falha de leitura cai em `src/app/(app)/error.tsx` (`AvisoDeErro`); falha da action vira o motivo `servico` junto do formulário. Profissional, projeto ou pessoa fora do projeto: 404 do Next |

### Plano de testes
| AC | Teste de aceite (`e2e/18-definir-valor-hora.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-18.1 | `AC-18.1 — Define os dois valores`: o gestor abre a pessoa pelo nome na tabela "Pessoas em Portal", preenche Valor pago por hora 80,00, Valor cobrado por hora 150,00 e A partir de 01/12/2026, clica em Definir valor hora e confere o `role=status` "Registrado: valor pago de R$ 80,00 e valor cobrado de R$ 150,00 a partir de 01/12/2026" e, na tabela "Histórico de valores", as linhas "R$ 80,00" e "R$ 150,00" com "01/12/2026" (o histórico mostra a data de início mesmo que ela ainda não tenha chegado; "Em vigor hoje" depende do dia real e não entra na asserção) | Entrar como gestor, cadastrar o cliente Acme e o projeto Portal nele pela UI, abrir o projeto e alocar Larissa (`LIDA_PROFISSIONAL_*`, ativa do reset) como no `e2e/16` (Larissa faz o papel de "Ana") | `registrarValoresHora` (grava os dois com a mesma data; grava só um; é tudo ou nada com um campo inválido; `sem-permissao`, `nao-alocada`, `projeto-arquivado`, `pessoa-inativa`, `projeto-interno`, `conflito`, e a corrida pelo índice único), `lerReais` (formatos aceitos, `formato`, `limite`), `lerData` (formatos, 31/02, ano fora do intervalo), `valorEmVigor`, `obterValorHoraDaPessoa` (`null` para não gestor, projeto inexistente e pessoa fora do projeto) em `src/lib/domain/valores-hora.test.ts` |
| AC-18.2 | `AC-18.2 — Valor inválido`: preenche Valor pago por hora 0,00, clica em Definir valor hora e confere que o campo mostra "O valor pago precisa ser maior que zero." (`role=alert` do campo) e que "Em vigor hoje" segue com o Badge Sem valor pago | Como no AC-18.1, sem preencher mais nada | `registrarValoresHora` (`zero` em qualquer campo não grava nada), `lerReais` (`zero`) |
| AC-18.3 | `AC-18.3 — Sem valor definido`: abre o projeto Portal e confere que a linha de Larissa na tabela "Pessoas em Portal" contém "Sem valor hora" | Como no AC-18.1, parando depois de alocar Larissa | `valorEmVigor` (nenhum em vigor, só reajuste futuro), `listarValoresDoProjeto` (lista vazia para pessoa sem valor) |
| AC-18.4 | `AC-18.4 — Profissional não vê valores`: num contexto novo do navegador (`browser.newContext({ baseURL })`), Larissa entra, abre o projeto Portal pelo link e confere que a tabela "Pessoas em Portal" não tem "Pago/h", "Cobrado/h", "R$ 80,00" nem "Sem valor hora"; abrir `/projetos/<id>/pessoas/<id da Larissa>` dá 404 | Como no AC-18.1 mais o valor definido pelo gestor (para o `not.toContainText` provar algo); o teste lê o id do projeto e o da pessoa dos links da tela do gestor | `listarValoresDoProjeto` e `obterValorHoraDaPessoa` (`null` para profissional e para gestor inativo) |

### Decisões e riscos
- Tabela própria `valor_hora` por `(projeto_id, pessoa_id, tipo, a_partir_de)`, uma linha por tipo, em vez de colunas pago e cobrado na alocação — um tipo pode ter reajuste sem o outro, o histórico (#19) é só ordenar as linhas, e o valor sobrevive a remover e realocar (risco apontado na spec da #16); alternativa: guardar o par na `alocacao`, que perderia o histórico ao remover.
- `a_partir_de` é `date`, não `timestamptz` — é um dia civil escolhido pela pessoa, e o mesmo dia vale em qualquer fuso; evita a virada de dia na conversão UTC. O "hoje" que decide o valor em vigor é `hojeIso()` em `America/Sao_Paulo`, calculado no servidor; o `page.clock` não o alcança, então a regra de vigência é testada em unidade com dia fixo, e o teste de aceite do AC-18.1 confere o histórico (que não depende do dia real), não o "Em vigor hoje".
- Tudo ou nada é um único `INSERT … SELECT FROM (VALUES …)` com `NOT EXISTS` de conflito, e o índice único como rede de segurança contra a corrida (escolha do Mr. Whiz) — o Neon por HTTP não tem transação; alternativa: um `INSERT … ON CONFLICT DO NOTHING` por tipo, que poderia gravar um e recusar o outro.
- Esta story já implementa o conflito de data, o histórico e o aviso de reajuste (os ACs da #19), porque dependem da mesma tabela, do mesmo comando e da mesma página (escolha do Mr. Whiz); alternativa: entregar um registro sem conflito aqui e acrescentar na #19, o que obrigaria mexer na mesma função duas vezes. Os testes de aceite desses ACs e os de unidade do conflito e do histórico ficam com a #19, e os de unidade citados acima já cobrem o conflito de ponta a ponta.
- **Corrigir um valor registrado errado fica fora desta story** (escolha do Mr. Whiz, a pergunta que o Design deixou em aberto) — nenhuma story do épico edita ou exclui um valor, e excluir exigiria saber se um mês fechado (#24) já o usou; o caminho hoje é registrar um valor novo em outra data. Risco: um valor digitado errado com a data de hoje só se corrige com uma data posterior, e as horas apontadas no meio ficam com o valor errado até existir a correção. Alternativa: permitir excluir um valor que nenhum mês fechado usou, numa story nova do épico, que o gestor deve abrir antes de o piloto ir ao ar com dados reais.
- Data anterior ao primeiro valor, ou entre dois valores, é aceita e entra no histórico no lugar certo (decisão do Design). A trava de um mês já fechado é da #24: a spec dela passa a recusar o registro com data em mês fechado, e a mensagem de sucesso já diz que as horas de antes não mudam. Ano fora de 2000 a 2100 é recusado como erro de formato, e o teto de R$ 100.000,00 por hora impede um erro de digitação de estourar o `integer` (escolha do Mr. Whiz); alternativa: sem limites, com `bigint`.
- Só o gestor ativo lê e grava valores, e a barreira é o servidor: `listarValoresDoProjeto` e `obterValorHoraDaPessoa` devolvem `null` e `registrarValoresHora` recusa a quem não é gestor ativo, pelo `WHERE EXISTS` do próprio comando e pela checagem de papel da sessão. A profissional não recebe o dado nem em props: a página do projeto nem chama a leitura de valores para ela.
- Valor só é gravado para pessoa alocada, ativa, em projeto não arquivado (escolha do Mr. Whiz) — o Design põe esses casos como só consulta; a regra é aplicada também na action, e não só pela tela. Quem foi desativada ou arquivada depois mantém o histórico, visível só ao gestor. Alternativa: permitir registrar valor de pessoa inativa para acertos retroativos, que o Design recusou.
- Projeto interno (sem `cliente_id`) só tem valor pago: o domínio recusa `cobrado` (`projeto-interno`) e a pendência só conta o pago.- A mensagem de erro por campo estende `ResultadoAcao` com `campos` (padrão novo "Erro por campo da action", em `docs/arquitetura.md`); as ações anteriores, com um só `erro`, não mudam.
- Os componentes de estado `src/components/estados/` e `src/components/comum/` ainda não existem neste repositório: a tela segue como as das #14 a #17 (`ProjetoCarregando`, `ValorHoraCarregando`, `AvisoErroDaPagina` e `error.tsx` do grupo `(app)`), sem componente novo. Nada de `src/components/comum` para o Badge de pendência: ele fica em `tela-projeto.tsx` e na página de valor hora, que são só duas telas.
- Sem "Ajuste de teste para a spec técnica" no Design: nenhum teste de aceite existente muda. O link no nome da pessoa na tabela de `/projetos/[id]` não muda as asserções do `e2e/16-alocar-profissionais.spec.ts`, que olham a linha pelo texto e o botão Remover (se o nome virar link, a linha continua com o mesmo texto).
- Preparação dos testes de aceite: Larissa, a profissional do reset, faz o papel da "Ana" do AC, e Acme/Portal são cadastrados pela UI, como nas #15 e #16. Nada acessa o banco direto, e o 404 da profissional é conferido por `page.goto` na URL da página dela, num contexto de navegador separado.
- Um padrão novo em `docs/arquitetura.md`: erro por campo da action. A tabela `valor_hora` segue "Ligação N:N por chave composta" no espírito (consulta pelo par), mas com chave própria, porque a mesma pessoa tem vários valores no tempo; sem linha nova.

### Notas de implementação
- `valorEmVigor`, `valorProgramado` e `historico` no domínio recebem a lista de valores de uma pessoa (sem `pessoaId`), como a Técnica descreve. `src/components/projetos/valores.ts` mantém wrappers que filtram por `pessoaId` para as telas (que recebem os valores de várias pessoas) e a simulação.
- Os textos de tela (erros por campo e o aviso de sucesso) ficam em `src/lib/textos-valor-hora.ts`, usados pela action e pela simulação, para as duas dizerem a mesma coisa. O domínio segue devolvendo só códigos.
- O tudo-ou-nada do `INSERT … SELECT` usa condições globais (conflito dos tipos pedidos e projeto interno com cobrado) em vez de por linha, para nunca gravar um tipo e recusar o outro.
- A simulação do protótipo (`?estado=`) segue com os mocks e uma cópia em memória (`registrarValoresSimulado`); com dados reais a tela usa a action `registrarValorHora`.
