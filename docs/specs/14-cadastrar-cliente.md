---
issue: 14
epic: 5
slug: cadastrar-cliente
status: dev
---

# #14 — Cadastrar cliente

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** cadastrar os clientes da empresa, **para** organizar projetos e cobranças por cliente.

### Contexto

CAP-2: cliente é a raiz de projetos e da cobrança (CAP-6). Só gestores cadastram.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-14.1 — Cadastra um cliente

```gherkin
Cenário: Cadastra um cliente
  Dado que sou gestor
  Quando cadastro o cliente Acme
  Então Acme aparece na lista de clientes
```

#### AC-14.2 — Nome repetido

```gherkin
Cenário: Nome repetido
  Dado que o cliente Acme já existe
  Quando tento cadastrar outro cliente chamado Acme
  Então vejo a mensagem de que já existe um cliente com esse nome
```

#### AC-14.3 — Nenhum cliente

```gherkin
Cenário: Nenhum cliente
  Dado que não há clientes cadastrados
  Quando abro a lista de clientes
  Então vejo a mensagem de que ainda não há clientes
  E vejo a opção de cadastrar o primeiro
```

### Fora de escopo

- Dados fiscais do cliente (CNPJ, endereço)
- Arquivar cliente

## Design

### Rotas
- `/clientes` — título com a contagem de clientes, o campo **Nome do cliente** com o botão **Cadastrar cliente** (a ação principal da tela) e a lista de clientes em ordem alfabética, com a data de cadastro. Sem clientes, a tela explica para que serve o cliente e o botão vira **Cadastrar o primeiro cliente**.

As telas abrem sem login no preview e no app local, pelo modo protótipo (seção "Login e modo protótipo" de `docs/arquitetura.md`), com Bruno Carvalho (gestor) no cabeçalho.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-14.1 | `/clientes?estado=padrao` | Escreva um nome novo (ex.: Padaria Grão de Trigo) e clique em Cadastrar cliente: aparece a frase "Cliente Padaria Grão de Trigo cadastrado." e o cliente entra na lista, na ordem alfabética |
| AC-14.2 | `/clientes?estado=padrao` | Escreva "cervejaria serra azul" (minúsculas, sem importar acento nem espaço a mais) e clique em Cadastrar cliente: o campo fica marcado e aparece "Já existe um cliente chamado Cervejaria Serra Azul. Use outro nome ou confira se é o mesmo cliente." A lista não muda |
| AC-14.3 | `/clientes?estado=vazio` | A tela diz "Ainda não há clientes" e oferece o botão Cadastrar o primeiro cliente. Cadastrar um nome mostra a lista com ele |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/clientes?estado=padrao` |
| Vazio | `/clientes?estado=vazio` |
| Carregando | `/clientes?estado=carregando` |
| Erro | `/clientes?estado=erro` |

### Componentes do DS
`Input`, `Label`, `Button`, `Table`, `Skeleton` e `Alert` (no aviso de erro). Novos: nenhum do shadcn. O aviso de erro do `src/app/(app)/error.tsx` virou o componente `src/components/aviso-erro-da-pagina.tsx`, para o `?estado=erro` mostrar o mesmo aviso sem lançar erro.

### Mocks
`src/lib/mocks/clientes.ts` — seis clientes do Estúdio Paineira, cadastrados entre 2025 e 2026. O cadastro é em memória, em `src/components/clientes/tela-clientes.tsx`, com a regra de nome repetido do protótipo (ignora maiúsculas, acentos e espaços a mais). O /fsf:dev troca por dados reais.

### Para a spec técnica e o /fsf:dev
| Hoje (protótipo) | Depois do /fsf:dev |
|---|---|
| `src/app/(app)/clientes/page.tsx` chama `notFound()` em produção (`prototipoSemLoginPermitido()` falso) | A página é real: sem `?estado=` lê os clientes do banco; o `notFound()` sai. O time já usa o Lida em produção e não pode ver clientes simulados antes disso |
| A navegação do cabeçalho não tem Clientes | O link Clientes entra em `src/components/app-shell.tsx` quando a página for real |
| `CLIENTES_SIMULADOS` e o cadastro em memória de `TelaClientes` | Server action de cadastro e a regra de nome repetido no domínio; com `?estado=`, a tela segue com a prop de simulação, sem tocar no banco |
| Quem vê a tela | Só gestores cadastram (Contexto). O protótipo mostra o gestor; a Técnica decide o que o profissional vê em `/clientes` |

### Autocrítica visual
Capturas de `/clientes` nos quatro estados e nos três roteiros (cadastrar, nome repetido, primeiro cliente), em desktop e celular, numa rodada.
- G4 — o cadastro tem um campo só → ficou um formulário em linha acima da lista, sem card.
- G8 — Cadastrar cliente é o único botão padrão da tela; no vazio, ele vira Cadastrar o primeiro cliente.
- G15/G16 — clientes plausíveis de um estúdio (cervejaria, clínica, ótica, transportadora) e datas espalhadas; o "Acme" dos ACs não aparece no protótipo.
- Preciso — as datas de cadastro ficam em `font-mono tabular-nums`, alinhadas à direita.
- Celular — campo e botão empilham; nada cortado.
- G1, G2, G3, G5, G6, G7, G9, G10, G11, G12, G13, G14, G17 — não aparecem.

## Técnica

### Visão geral
Nasce a tabela `cliente`, raiz dos projetos (#15) e da cobrança (CAP-6). O gestor cadastra pelo formulário de `/clientes` (server action → função de domínio, um único comando SQL); a lista lê do banco em ordem alfabética. Nome repetido é barrado por uma chave normalizada única (sem maiúsculas, acentos e espaços a mais). A página deixa de ser só protótipo: sem `?estado=` é real, em produção também, e o link Clientes entra no cabeçalho.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `cliente` (nova) | `id` | text | PK (UUID gerado no domínio) |
| | `nome` | text | not null; o nome como foi digitado, com espaços colapsados e sem as pontas; 1 a 120 caracteres |
| | `nome_chave` | text | not null, **único** (`cliente_nome_chave_unique`); `nome` sem acentos, em minúsculas, espaços colapsados; check `nome_chave <> ''` |
| | `created_at` | timestamptz | not null, default now (UTC; exibido em `America/Sao_Paulo`) |

Sem relacionamentos nesta story: a #15 cria `projeto.cliente_id` apontando para `cliente.id`. Migração só aditiva (tabela nova).

### Regras de negócio
- `normalizarNomeCliente(nome)` em `src/lib/domain/clientes.ts` (pura) — tira as pontas e colapsa espaços internos; a tela e a action usam o mesmo texto (AC-14.1)
- `chaveNomeCliente(nome)` em `src/lib/domain/clientes.ts` (pura) — remove acentos, passa para minúsculas (pt-BR) e colapsa espaços: "Ótica  Visão Clara" e "otica visao clara" têm a mesma chave (AC-14.2)
- `cadastrarCliente(db, { nome, porId, agora })` em `src/lib/domain/clientes.ts` — um único `INSERT … SELECT … WHERE EXISTS (gestor ativo) ON CONFLICT (nome_chave) DO NOTHING RETURNING`; sem linha devolvida, uma leitura diz o motivo: `sem-permissao` (quem pede não é gestor ativo) ou `nome-repetido`, com o `nome` do cliente existente para a mensagem. Devolve `{ ok: true, cliente }` ou `{ ok: false, erro }`. A unicidade vale no banco, então dois cadastros simultâneos do mesmo nome criam um só (AC-14.1, AC-14.2)
- `listarClientes(db)` em `src/lib/domain/clientes.ts` — todos os clientes por `nome_chave, id` (ordem alfabética sem depender de acento ou caixa), com `id`, `nome` e `createdAt`; lista vazia quando não há nenhum (AC-14.1, AC-14.3)

### Contratos
- **Leitura:** `listarClientes(db)` → `src/app/(app)/clientes/page.tsx` (dentro de `<Suspense>`, `connection()` antes, confere `obterPessoaAtual()` antes de ler) → `TelaClientes`, com `Cliente[]` (`cadastradoEm` por `dataCurta`) e `podeCadastrar` (papel gestor). Com `?estado=padrao|vazio|carregando|erro` e o modo protótipo permitido (`prototipoSemLoginPermitido()`), a página segue com a simulação, sem tocar no banco; em produção `?estado=` é ignorado.
- **Server action** `cadastrarCliente(anterior, formData)` em `src/app/(app)/clientes/actions.ts` → `ResultadoAcao<MotivoCadastrarCliente, { nome: string }>` (usada com `useActionState`; `revalidatePath("/clientes")` no sucesso) · motivos e erros:
  - `sem-permissao`: "Só gestores podem cadastrar clientes."
  - `validacao`: "Informe o nome do cliente." (vazio) · "O nome do cliente pode ter até 120 caracteres."
  - `nome-repetido`: "Já existe um cliente chamado {nome do existente}. Use outro nome ou confira se é o mesmo cliente."
  - `servico`: "Não foi possível cadastrar agora. Nada foi alterado; tente de novo."
  - Sucesso: a tela mostra "Cliente {nome} cadastrado." (AC-14.1)

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `CLIENTES_SIMULADOS` e o cadastro em memória de `TelaClientes` | Lista de `listarClientes` e a action `cadastrarCliente`. O mock e o cadastro em memória ficam só para `?estado=` (modo protótipo, nunca em produção) |
| `notFound()` em produção na página | Sai: a página é real |
| Regra de nome repetido (`mesmoNome`/`normalizar`) na tela | Sai da tela; vale `chaveNomeCliente` do domínio, aplicada pelo banco (a simulação pode importar a função pura) |
| Cabeçalho sem Clientes | Link Clientes em `src/components/app-shell.tsx` (todos os papéis) |
| Formulário sempre visível | Só com `podeCadastrar`; profissional vê a lista e, sem clientes, a mensagem sem o botão |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | `listarClientes` devolve `[]`: "Ainda não há clientes" e o botão Cadastrar o primeiro cliente (só gestor). O formulário fica no mesmo lugar da árvore ao passar de vazio para lista, para a frase "Cliente X cadastrado." sobreviver ao primeiro cadastro |
| Carregando | `ClientesCarregando` no fallback do `<Suspense>` |
| Erro | Falha de leitura cai em `src/app/(app)/error.tsx`; falha da action vira a mensagem `servico` no formulário |

### Plano de testes
| AC | Teste de aceite (`e2e/14-cadastrar-cliente.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-14.1 | `AC-14.1 — Cadastra um cliente`: gestor entra, abre `/clientes`, cadastra Acme e confere a linha "Acme" na tabela e "Cliente Acme cadastrado." no `role=status` | Entrar como o gestor do reset (`LIDA_GESTOR_*`) | `cadastrarCliente`, `listarClientes`, `normalizarNomeCliente` em `src/lib/domain/clientes.test.ts` |
| AC-14.2 | `AC-14.2 — Nome repetido`: cadastra Acme de novo como "  acme " e confere o `role=alert` com "Já existe um cliente chamado Acme" e uma só linha Acme | Cadastrar Acme pela própria UI antes | `cadastrarCliente` (nome repetido com outra caixa, acento e espaços; `sem-permissao`), `chaveNomeCliente` |
| AC-14.3 | `AC-14.3 — Nenhum cliente`: abre `/clientes` e confere "Ainda não há clientes" e o botão "Cadastrar o primeiro cliente" | Nada: o banco zerado do reset não tem clientes | `listarClientes` (lista vazia) |

### Decisões e riscos
- Unicidade por coluna `nome_chave` com índice único e `ON CONFLICT DO NOTHING`, em vez de ler antes de gravar — sem transações, só o banco garante que dois cadastros simultâneos não duplicam; a chave é calculada no domínio (JS), porque `unaccent` não existe no PGlite.
- Profissional vê a lista de clientes, sem o formulário (escolha do Mr. Whiz) — o Contexto só limita o cadastro a gestores e as próximas stories (projeto, timer) precisam dos clientes visíveis; alternativa: `/clientes` só para gestor (`notFound()` para o profissional) e o link só para gestor.
- Limite de 120 caracteres no nome (escolha do Mr. Whiz) — o PRD não define; evita nome absurdo na cobrança; alternativa: sem limite.
- A action recusa quem não é gestor ativo pelo `WHERE EXISTS` do próprio comando e pela checagem de papel da sessão; a tela escondendo o botão não é a barreira.
- A página real em produção só passa a existir quando este PR entra; o protótipo (`notFound()` em produção) some junto, como o Design pediu.
- Sem "Ajuste de teste para a spec técnica" no Design: nenhum teste de aceite existente muda.
- Dois padrões novos em `docs/arquitetura.md`: chave normalizada única contra duplicidade e página real com simulação por `?estado=`.

### Notas de implementação
- `TelaClientes` ganhou as props `clientes`, `podeCadastrar` e `simulado` (no lugar de `clientesIniciais`); com `simulado` o cadastro é em memória (mesma `chaveNomeCliente` do domínio), sem `simulado` é a server action.
- A frase "Cliente X cadastrado." e o erro ficam dentro do formulário, que não sai do lugar da árvore ao passar de vazio para lista.
- Nova `dataCompleta` em `src/lib/formato.ts` (dd/mm/aaaa) para a data de cadastro.
- `?estado=` só vale para os quatro valores conhecidos; outro valor segue para o caminho real.
