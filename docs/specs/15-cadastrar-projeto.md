---
issue: 15
epic: 5
slug: cadastrar-projeto
status: dev
---

# #15 — Cadastrar projeto de um cliente

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** cadastrar projetos dentro de um cliente, **para** que as horas sejam apontadas no projeto certo.

### Contexto

CAP-2: um projeto pertence a um cliente ou, sem cliente, é um projeto interno. O projeto interno entra no fechamento do mês (pagamento ao profissional) e fica fora da cobrança por cliente.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-15.1 — Cadastra projeto no cliente

```gherkin
Cenário: Cadastra projeto no cliente
  Dado que o cliente Acme existe
  Quando cadastro o projeto Portal no cliente Acme
  Então Portal aparece na lista de projetos de Acme
```

#### AC-15.2 — Projeto sem cliente é interno

```gherkin
Cenário: Salvar sem cliente cria um projeto interno
  Dado que estou cadastrando um projeto
  Quando salvo o projeto Treinamento sem escolher o cliente
  Então Treinamento aparece na lista de projetos internos
```

#### AC-15.3 — Cliente sem projetos

```gherkin
Cenário: Cliente sem projetos
  Dado que o cliente Acme não tem projetos
  Quando abro o cliente Acme
  Então vejo a mensagem de que Acme ainda não tem projetos
```

### Fora de escopo

- Orçamento ou limite de horas do projeto
- Mover projeto de cliente

## Design

### Rotas
- `/projetos` — título com a contagem ("12 projetos: 10 em 5 clientes e 2 internos"), o cadastro (**Cliente**, um `Select` que começa sem cliente escolhido, o que vale como projeto interno, e tem a opção "Sem cliente (projeto interno)" para voltar a ele; **Nome do projeto**; botão **Cadastrar projeto**, a ação principal da tela) e um livro-caixa só com os projetos agrupados por cliente: o cabeçalho das colunas aparece uma vez e cada cliente abre uma seção com o nome (link para a página dele) e a contagem. Depois dos clientes, a seção "Projetos internos" reúne os projetos sem cliente. No fim, "Ainda sem projetos:" lista os clientes sem projeto, com link. Depois de cadastrar, o cliente continua escolhido, para cadastrar outro projeto dele em seguida. Sem clientes cadastrados, o formulário continua lá, só com projeto interno, e um aviso leva a Clientes.
- `/clientes/[id]` — a página de um cliente: o link Clientes acima do título, o nome do cliente, "Cliente desde dd/mm/aaaa · N projetos", e a seção Projetos com o cadastro (só **Nome do projeto**: o cliente é a própria página) e a tabela de projetos dele. Sem projetos, a seção diz "<cliente> ainda não tem projetos" e o botão vira **Cadastrar o primeiro projeto**.

As telas abrem sem login no preview e no app local, pelo modo protótipo (seção "Login e modo protótipo" de `docs/arquitetura.md`), com Bruno Carvalho (gestor) no cabeçalho. Em produção, as duas chamam `notFound()` até o /fsf:dev, como a `/clientes` da #14. Na simulação, os links entre as telas levam o `?estado=padrao` junto.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-15.1 | `/clientes/c-serra-azul?estado=padrao` | Escreva "Cardápio digital" em Nome do projeto e clique em Cadastrar projeto: aparece "Projeto Cardápio digital cadastrado." e o projeto entra na lista da Cervejaria Serra Azul, em ordem alfabética, com a data de hoje |
| AC-15.1 | `/projetos?estado=padrao` | Escolha um cliente em Cliente (ex.: Clínica Dermatológica Amaral), escreva o nome e clique em Cadastrar projeto: aparece "Projeto Cardápio digital cadastrado em Clínica Dermatológica Amaral." e o projeto entra na seção desse cliente; a contagem do topo e a da seção sobem |
| AC-15.2 | `/projetos?estado=padrao` | Escreva um nome (ex.: Treinamento), não escolha cliente e clique em Cadastrar projeto: aparece "Projeto Treinamento cadastrado como projeto interno." e o projeto entra na seção "Projetos internos", com a contagem do topo e a da seção subindo. Com o nome vazio, aparece "Informe o nome do projeto." e nada entra na lista |
| AC-15.3 | `/clientes/c-rota-sul?estado=padrao` | A Transportadora Rota Sul ainda não tem projetos: a tela diz "Transportadora Rota Sul ainda não tem projetos" e oferece Cadastrar o primeiro projeto. Cadastrar um nome mostra a lista com ele. O mesmo vale para qualquer cliente com `?estado=vazio` (ex.: `/clientes/c-amaral?estado=vazio`) |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/projetos?estado=padrao` |
| Vazio (há clientes, nenhum projeto) | `/projetos?estado=vazio` |
| Sem clientes (só dá para cadastrar projeto interno; um aviso leva a Clientes) | `/projetos?estado=sem-clientes` |
| Carregando | `/projetos?estado=carregando` |
| Erro | `/projetos?estado=erro` |
| Cliente: padrão | `/clientes/c-serra-azul?estado=padrao` |
| Cliente: sem projetos (mock) | `/clientes/c-rota-sul?estado=padrao` |
| Cliente: vazio | `/clientes/c-amaral?estado=vazio` |
| Cliente: carregando | `/clientes/c-serra-azul?estado=carregando` |
| Cliente: erro | `/clientes/c-serra-azul?estado=erro` |

Os ids dos clientes simulados são os de `src/lib/mocks/clientes.ts` (`c-serra-azul`, `c-amaral`, `c-saber-mais`, `c-casa-nativa`, `c-visao-clara`, `c-rota-sul`). Um id que não existe dá a página 404 do Next.

### Componentes do DS
`Select`, `Input`, `Label`, `Button`, `Table` (um `TableBody` por cliente em `/projetos`), `Skeleton` e `Alert` (no aviso de erro, por `src/components/aviso-erro-da-pagina.tsx`, sem lançar erro). Novos: nenhum do shadcn. Telas novas em `src/components/projetos/` (`tela-projetos.tsx`, `tela-cliente.tsx` e `comum.tsx`, com a tabela de projetos do cliente e as regras do cadastro em memória).

### Mocks
`src/lib/mocks/projetos.ts` — dez projetos do Estúdio Paineira em cinco clientes e dois projetos internos, cadastrados entre 2025 e 2026; a Transportadora Rota Sul fica sem projetos (AC-15.3). Os clientes são os de `src/lib/mocks/clientes.ts` e o tipo `Cliente` de `src/lib/types/cliente.ts`, da #14; o tipo novo é `Projeto`, em `src/lib/types/projeto.ts` (com `clienteId`, `null` no projeto interno). O cadastro é em memória nas telas. O /fsf:dev troca por dados reais.

### Para a spec técnica e o /fsf:dev
| Hoje (protótipo) | Depois do /fsf:dev |
|---|---|
| `src/app/(app)/projetos/page.tsx` e `src/app/(app)/clientes/[id]/page.tsx` chamam `notFound()` em produção | Páginas reais: sem `?estado=` leem o banco (padrão "Página real com simulação" de `docs/arquitetura.md`); o `notFound()` sai, menos o do cliente que não existe |
| Cabeçalho sem Projetos; os nomes da lista de `/clientes` não são links | Link Projetos em `src/components/app-shell.tsx` e o nome do cliente na lista de `/clientes` vira link para `/clientes/[id]`. **Ficou fora deste protótipo de propósito**: o PR de dev da #14 (Mr. Whiz, `feat/14-cadastrar-cliente`) muda `app-shell.tsx`, `src/app/(app)/clientes/page.tsx` e a tela de clientes, e mexer neles aqui daria conflito. O /fsf:dev da #15 faz isso sobre a #14 já mergeada |
| `PROJETOS_SIMULADOS` e o cadastro em memória de `TelaProjetos` e `TelaCliente` | Server action de cadastro; com `?estado=`, as telas seguem com a prop `simulacao`, sem tocar no banco |
| Sem cliente escolhido, o formulário cria projeto interno (`clienteId: null`) | Vale também na action e no banco (`projeto.cliente_id` nulo = interno; quando preenchido, referência a `cliente.id`) |
| Nome do projeto: só não pode ser vazio | A Técnica decide se dois projetos do mesmo cliente podem ter o mesmo nome (a #14 barra cliente repetido) e o limite de tamanho; a story não fala disso |
| Quem vê as telas | O protótipo mostra o gestor. A Técnica decide o que o profissional vê (a #14 deixou o profissional ver a lista de clientes sem o formulário) |
| Ordem da lista | Projetos em ordem alfabética dentro do cliente; clientes em ordem alfabética |

### Autocrítica visual
Capturas das duas rotas em todos os estados e em seis roteiros (cadastrar na página do cliente, primeiro projeto, cadastrar em `/projetos`, sem cliente, primeiro projeto em `/projetos`, Select aberto), em desktop e celular, em duas rodadas.
- Sereno — `/projetos` — o cabeçalho "Projeto · Cadastrado em" se repetia em cada cliente (cinco tabelas iguais empilhadas) → virou um livro-caixa só, com o cabeçalho uma vez e uma linha de seção por cliente.
- Celular — `/projetos` — a contagem "2 projetos" caía para a linha de baixo quando o nome do cliente era longo → agora o nome quebra por dentro e a contagem fica sempre à direita.
- G4 — nenhum card: os formulários ficam em linha acima da lista, como em `/clientes`.
- G8 — Cadastrar projeto é o único botão padrão de cada tela; no vazio, vira Cadastrar o primeiro projeto; sem clientes, a ação principal é Ir para Clientes.
- G15/G16 — projetos plausíveis de um estúdio (loja virtual, rótulos, prontuário, provador virtual) e datas espalhadas; o "Acme" e o "Portal" dos ACs não aparecem como exemplo.
- Preciso — datas de cadastro em `font-mono tabular-nums`, alinhadas à direita na mesma coluna em todos os clientes.
- Pedido no PR #55 (projeto interno): a tela de `/projetos` ganhou a seção "Projetos internos" e a opção "Sem cliente (projeto interno)"; as capturas não foram refeitas nesta rodada (o Mr. Whiz não roda o navegador aqui), então a conferência visual fica para o review.
- Não capturado: a lista aberta do `Select` (o roteiro abre e escolhe pelo teclado, e a escolha aparece nas capturas de cadastro, mas a foto não pegou a lista aberta).
- G1, G2, G3, G5, G6, G7, G9, G10, G11, G12, G13, G14, G17 — não aparecem.

## Técnica

### Visão geral
Nasce a tabela `projeto`, filha de `cliente` (#14) e base das alocações (#16), dos valores hora (#18) e dos apontamentos (#20). O gestor cadastra projetos em `/projetos` (escolhendo o cliente, ou deixando sem cliente para um projeto interno) e na página do cliente `/clientes/[id]` (o cliente é a própria página), por uma server action que chama uma função de domínio de um único comando SQL. As duas páginas deixam de ser só protótipo: sem `?estado=` leem o banco, em produção também. O cabeçalho ganha o link Projetos e o nome do cliente em `/clientes` vira link para `/clientes/[id]`, o que o protótipo deixou para o dev.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `projeto` (nova) | `id` | text | PK (UUID gerado no domínio) |
| | `cliente_id` | text | **nulável**, FK para `cliente.id` (sem cascade: cliente com projeto não some); `null` é projeto interno, sem cliente |
| | `nome` | text | not null; o nome como foi digitado, com espaços colapsados e sem as pontas; 1 a 120 caracteres |
| | `nome_chave` | text | not null; `nome` sem acentos, em minúsculas, espaços colapsados; check `nome_chave <> ''`; **único junto com `cliente_id`** (`projeto_cliente_nome_chave_unique`), com `NULLS NOT DISTINCT`: os projetos internos (`cliente_id` nulo) também não repetem o nome entre si |
| | `created_at` | timestamptz | not null, default now (UTC; exibido em `America/Sao_Paulo`) |
| `cliente` (existente) | — | — | Sem mudança. |

O índice único `(cliente_id, nome_chave)` também serve a leitura dos projetos de um cliente (`cliente_id` é a primeira coluna). `NULLS NOT DISTINCT` (Postgres 15+, vale no PGlite e no Neon) é o que faz o `ON CONFLICT (cliente_id, nome_chave)` barrar nome repetido também no projeto interno; em Drizzle, `unique(...).on(...).nullsNotDistinct()`. Migração só aditiva (tabela nova).

### Regras de negócio
- `normalizarNomeProjeto(nome)` em `src/lib/domain/projetos.ts` (pura) — tira as pontas e colapsa espaços internos; a tela e a action usam o mesmo texto (AC-15.1)
- `chaveNomeProjeto(nome)` em `src/lib/domain/projetos.ts` (pura) — remove acentos, passa para minúsculas (pt-BR) e colapsa espaços; vale só dentro do mesmo cliente (AC-15.1)
- `cadastrarProjeto(db, { clienteId, nome, porId, agora })` em `src/lib/domain/projetos.ts` — `clienteId` é `string | null`; `null` cria um **projeto interno** (AC-15.2). Um único `INSERT … SELECT … WHERE EXISTS (gestor ativo) AND (clienteId é null OR EXISTS (cliente com esse id)) ON CONFLICT (cliente_id, nome_chave) DO NOTHING RETURNING`; sem linha devolvida, uma leitura diz o motivo, nesta ordem: `sem-permissao` (quem pede não é gestor ativo), `cliente-inexistente` (id informado que não existe) ou `nome-repetido`, com o `nome` do projeto existente e o `clienteNome` (`null` no interno) para a mensagem. Devolve `{ ok: true, projeto }` (com `clienteId` e `clienteNome` nulos no interno) ou `{ ok: false, erro }`. A unicidade e a FK valem no banco (AC-15.1, AC-15.2)
- `listarClientesComProjetos(db)` em `src/lib/domain/projetos.ts` — devolve `{ clientes, internos }`: todos os clientes por `nome_chave, id`, cada um com seus projetos por `nome_chave, id` (`id`, `nome`, `createdAt`), cliente sem projeto com lista vazia; e `internos`, os projetos sem cliente na mesma ordem. Alimenta `/projetos` (AC-15.1, AC-15.2, AC-15.3)
- `obterClienteComProjetos(db, clienteId)` em `src/lib/domain/projetos.ts` — o cliente (`id`, `nome`, `createdAt`) com os projetos dele em ordem alfabética, ou `null` se o id não existe (a página vira 404); projetos `[]` quando não há nenhum (AC-15.1, AC-15.3)

### Contratos
- **Leitura de `/projetos`:** `listarClientesComProjetos(db)` → `src/app/(app)/projetos/page.tsx` (dentro de `<Suspense>`, `connection()` antes, confere `obterPessoaAtual()` antes de ler) → `TelaProjetos`, com os grupos por cliente, os projetos internos (`cadastradoEm` por `dataCompleta`), `podeCadastrar` (papel gestor) e `simulado` falso. Com `?estado=padrao|vazio|sem-clientes|carregando|erro` e `prototipoSemLoginPermitido()`, segue a simulação sem tocar no banco; em produção `?estado=` é ignorado.
- **Leitura de `/clientes/[id]`:** `obterClienteComProjetos(db, id)` → `src/app/(app)/clientes/[id]/page.tsx` (mesmo desenho) → `TelaCliente`; `null` chama `notFound()`. Com `?estado=` conhecido e modo protótipo permitido, a simulação segue como hoje (id de cliente simulado que não existe dá 404).
- **Server action** `cadastrarProjeto(anterior, formData)` em `src/app/(app)/projetos/actions.ts` (campos `clienteId` e `nome`; `clienteId` vazio, ou a opção "Sem cliente (projeto interno)" do `Select`, cria projeto interno; na página do cliente, `clienteId` vai em campo oculto) → `ResultadoAcao<MotivoCadastrarProjeto, { nome: string; clienteNome: string | null }>` (usada com `useActionState`; no sucesso, `revalidatePath("/projetos")` e `revalidatePath("/clientes/<id>")`). Confere a sessão antes de tudo; valida o nome antes do cliente · motivos e erros:
  - `sem-permissao`: "Só gestores podem cadastrar projetos."
  - `validacao`: "Informe o nome do projeto." (vazio) · "O nome do projeto pode ter até 120 caracteres."
  - `cliente-inexistente`: "Esse cliente não existe mais. Escolha outro cliente ou deixe sem cliente para um projeto interno." (id informado que não existe; a tela marca o campo Cliente)
  - `nome-repetido`: "Já existe um projeto chamado {nome do existente} em {cliente}. Use outro nome." · no interno: "Já existe um projeto interno chamado {nome do existente}. Use outro nome."
  - `servico`: "Não foi possível cadastrar agora. Nada foi alterado; tente de novo."
  - Sucesso: "Projeto {nome} cadastrado." na página do cliente; "Projeto {nome} cadastrado em {cliente}." em `/projetos`, que mantém o cliente escolhido (AC-15.1); "Projeto {nome} cadastrado como projeto interno." sem cliente (AC-15.2)

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `PROJETOS_SIMULADOS` e o cadastro em memória de `TelaProjetos` e `TelaCliente` | Dados de `listarClientesComProjetos` / `obterClienteComProjetos` e a action `cadastrarProjeto`; o mock e o cadastro em memória ficam só para `?estado=` (modo protótipo, nunca em produção), com a prop `simulado` como em `TelaClientes` |
| `notFound()` em produção nas duas páginas | Sai: as páginas são reais; fica só o `notFound()` do cliente que não existe |
| Regra de nome vazio e "sem cliente = projeto interno" só no formulário | Também na action e no domínio (`cliente_id` nulo no banco = interno; FK quando preenchido) |
| Cabeçalho sem Projetos; nomes de `/clientes` sem link | Link Projetos em `src/components/app-shell.tsx` (todos os papéis); nome do cliente em `TelaClientes` vira link para `/clientes/[id]` |
| Formulários sempre visíveis | Só com `podeCadastrar`; o profissional vê as listas, e sem projetos vê a mensagem sem o botão |
| `ordenarPorNome` e `limparNome` em `comum.tsx` | A ordem vem do banco e a limpeza do nome é `normalizarNomeProjeto`; a simulação pode importar as funções puras do domínio. `contarProjetos` fica (texto de tela) |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | `/projetos` sem projetos (há clientes): o vazio do protótipo; sem clientes, o formulário segue só com projeto interno e um aviso leva a Clientes. `/clientes/[id]` sem projetos: "<cliente> ainda não tem projetos" e Cadastrar o primeiro projeto (só gestor). O formulário fica no mesmo lugar da árvore ao passar de vazio para lista, para a frase de sucesso sobreviver ao primeiro cadastro |
| Carregando | `ProjetosCarregando` e `ClienteCarregando` no fallback do `<Suspense>` |
| Erro | Falha de leitura cai em `src/app/(app)/error.tsx`; falha da action vira a mensagem `servico` no formulário |

### Plano de testes
| AC | Teste de aceite (`e2e/15-cadastrar-projeto.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-15.1 | `AC-15.1 — Cadastra projeto no cliente`: gestor abre a página do cliente Acme (link em `/clientes`), cadastra Portal e confere o `role=status` "Projeto Portal cadastrado." e uma linha "Portal" na tabela de projetos | Entrar como gestor do reset (`LIDA_GESTOR_*`) e cadastrar o cliente Acme em `/clientes` pela UI | `cadastrarProjeto`, `listarClientesComProjetos`, `obterClienteComProjetos`, `normalizarNomeProjeto`, `chaveNomeProjeto` em `src/lib/domain/projetos.test.ts` |
| AC-15.2 | `AC-15.2 — Projeto sem cliente é interno`: em `/projetos`, escreve Treinamento, não escolhe cliente, salva e confere o `role=status` "Projeto Treinamento cadastrado como projeto interno." e uma linha "Treinamento" na tabela "Projetos internos" | Entrar como gestor do reset (`LIDA_GESTOR_*`); não precisa de cliente | `cadastrarProjeto` (`clienteId` nulo cria interno; id inexistente → `cliente-inexistente`; nome repetido só no mesmo cliente e também entre internos; `sem-permissao`), `listarClientesComProjetos` (`internos`) |
| AC-15.3 | `AC-15.3 — Cliente sem projetos`: abre o cliente Acme pelo link em `/clientes` e confere "Acme ainda não tem projetos" e o botão "Cadastrar o primeiro projeto" | Entrar como gestor e cadastrar o cliente Acme pela UI | `obterClienteComProjetos` (projetos `[]` e `null` para id inexistente), `listarClientesComProjetos` (cliente sem projeto) |

### Decisões e riscos
- Nome de projeto único dentro do cliente, pela chave normalizada com índice único `(cliente_id, nome_chave)` e `ON CONFLICT DO NOTHING` (escolha do Mr. Whiz) — o Design deixou aberto; dois projetos com o mesmo nome no mesmo cliente tornam o apontamento e a cobrança ambíguos, e clientes diferentes podem ter projetos de mesmo nome; alternativa: permitir repetição, sem a mensagem `nome-repetido`.
- Limite de 120 caracteres no nome, igual ao do cliente (escolha do Mr. Whiz) — o PRD não define; alternativa: sem limite.
- Profissional vê as duas telas, sem o formulário (escolha do Mr. Whiz) — igual à #14; a #16 e o timer precisam dos projetos visíveis; alternativa: só gestor (`notFound()` para o profissional).
- A action valida o nome antes do cliente (escolha do Mr. Whiz) — com os dois vazios aparece "Informe o nome do projeto.", como o Design descreve; o teste do AC-15.2 preenche o nome; alternativa: cliente primeiro.
- Projeto sem cliente é projeto interno, por pedido da pessoa no PR #55 (leitura 1): `projeto.cliente_id` é nulável e a unicidade de nome usa `NULLS NOT DISTINCT`, para o interno não repetir nome; alternativas: um cliente "Interno" fixo (evitaria a coluna nulável, mas apareceria na lista e na cobrança de clientes) ou dois índices únicos parciais. **Consequência para as próximas stories:** o fechamento do mês (#23, #24) inclui o projeto interno no pagamento ao profissional, e a cobrança por cliente (#27, #28) o deixa de fora, porque não tem cliente; quem junta `projeto` a `cliente` nessas stories usa `LEFT JOIN` onde o interno deve aparecer.
- Sem clientes cadastrados, `/projetos` deixa cadastrar projeto interno (escolha do Mr. Whiz) — a regra nova não exige cliente; o estado `sem-clientes` do protótipo deixou de ser um beco sem saída; alternativa: manter a tela que só leva a Clientes.
- O `Select` começa sem escolha e esse estado vale como projeto interno, com a opção "Sem cliente (projeto interno)" para voltar a ele (escolha do Mr. Whiz) — segue o texto do AC ("salvar sem escolher o cliente"); alternativa: exigir escolher "Interno" explicitamente.
- A FK `projeto.cliente_id` sem `ON DELETE CASCADE` — não há exclusão de cliente no MVP (só arquivar, #17); o banco recusa apagar cliente com projeto.
- A action recusa quem não é gestor ativo pelo `WHERE EXISTS` do próprio comando e pela checagem de papel da sessão; a tela escondendo o botão não é a barreira.
- Sem transações: o cadastro é um único `INSERT … SELECT … ON CONFLICT`; a leitura de motivo só roda quando nada foi gravado.
- Sem "Ajuste de teste para a spec técnica" no Design: nenhum teste de aceite existente muda; o `e2e/14-cadastrar-cliente.spec.ts` continua valendo com o nome do cliente virando link (as asserções olham a linha com o texto).
- A #14 já está mergeada, então o dev da #15 mexe em `app-shell.tsx` e na tela de clientes sem conflito.
- Um padrão novo em `docs/arquitetura.md`: nome único dentro do pai (chave composta), agora com o pai opcional (`NULLS NOT DISTINCT`).

### Notas de implementação

- As telas recebem `projetos: Projeto[]` achatado (com `clienteId`, `null` no interno) e `podeCadastrar`, em vez de `projetosIniciais`/`simulacao`; a prop da simulação passou a se chamar `simulado`, como em `TelaClientes`.
- `ordenarPorNome` ficou em `comum.tsx`, só para a simulação reordenar em memória; `limparNome` e `hoje` saíram (a simulação usa `normalizarNomeProjeto` e `dataCompleta`).
- A frase de sucesso e o erro ficam dentro do próprio formulário (`useActionState`), e o erro `cliente-inexistente` aparece junto do campo Cliente.
- O link do nome do cliente em `/clientes` leva `?estado=padrao` na simulação.

### Alterações depois da aprovação

- 2026-12-07, pedido de @alexandredavi no PR #55 (https://github.com/alexandredavi/lida/pull/55#issuecomment-7491968085): projeto pode não ter cliente (projeto interno); o AC-15.2 vira "salvar sem cliente cria um projeto interno"; o projeto interno entra no fechamento do mês (pagamento ao profissional) e fica fora da cobrança por cliente; o PRD (CAP-2) foi atualizado junto — "leitura 1: projeto pode não ter cliente (projeto interno)". Seções: Produto, Design, Técnica (e `docs/product/prd.md`). ACs: AC-15.2 alterado.
