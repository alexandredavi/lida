---
issue: 16
epic: 5
slug: alocar-profissionais
status: dev
---

# #16 — Alocar profissionais no projeto

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** escolher quais profissionais atuam em cada projeto, **para** que cada pessoa só aponte horas onde trabalha.

### Contexto

CAP-2: profissional só aponta horas nos projetos em que está alocado. Só pessoas ativas podem ser alocadas.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-16.1 — Aloca profissional

```gherkin
Cenário: Aloca profissional
  Dado que Ana é profissional ativa e o projeto Portal existe
  Quando aloco Ana no projeto Portal
  Então Ana aparece entre as pessoas do projeto Portal
```

#### AC-16.2 — Remove alocação

```gherkin
Cenário: Remove alocação
  Dado que Ana está alocada no projeto Portal
  Quando removo Ana do projeto Portal
  Então Ana não aparece mais entre as pessoas do projeto Portal
```

#### AC-16.3 — Pessoa inativa não é alocada

```gherkin
Cenário: Pessoa inativa não é alocada
  Dado que Ana está inativa
  Quando escolho quem alocar no projeto Portal
  Então Ana não aparece entre as opções
```

### Fora de escopo

- Definir valor hora na alocação (CAP-3)
- Alocação com data de início e fim

## Design

### Rotas
- `/projetos/[id]` — nova: a página de um projeto. Caminho (Projetos / cliente), nome, cliente ou "Projeto interno", data de cadastro e a seção **Pessoas no projeto**: o formulário de alocar (ação principal **Alocar no projeto**) e a tabela de quem está alocado (pessoa, papel, alocada em, **Remover**). "Arquivar projeto" (#17) fica em `outline` no cabeçalho.
- `/projetos` e `/clientes/[id]` — na simulação, o nome do projeto passa a ser um link para `/projetos/[id]`. Sem `?estado=`, as duas telas seguem como estão (a página do projeto ainda não existe com dados reais).

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-16.1 | `/projetos/p-portal-pedidos?estado=padrao` | Em Pessoa, escolha Ana Paula Ferreira e clique em Alocar no projeto. Ela entra na tabela e a frase "Ana Paula Ferreira agora está em Portal de pedidos e já pode apontar horas aqui." aparece |
| AC-16.2 | `/projetos/p-portal-pedidos?estado=padrao` | Clique em Remover na linha de Caio Mendes. Ele sai da tabela e a frase "Caio Mendes saiu de Portal de pedidos." aparece |
| AC-16.3 | `/projetos/p-prontuario?estado=padrao` | Abra Pessoa: só aparecem pessoas ativas e ainda fora do projeto (Bruno Carvalho, Caio Mendes, Juliana Toledo, Letícia Prado, Rafael Okamoto). Otávio Nunes (inativo) e Fernanda Siqueira (convite pendente) não aparecem. A frase abaixo do campo explica a regra |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/projetos/p-portal-pedidos?estado=padrao` |
| Vazio | `/projetos/p-portal-pedidos?estado=vazio` |
| Carregando | `/projetos/p-portal-pedidos?estado=carregando` |
| Erro | `/projetos/p-portal-pedidos?estado=erro` |
| Projeto arquivado (#17) | `/projetos/p-rotulos-inverno?estado=padrao` |

Sem ninguém para alocar (todas as pessoas ativas já estão no projeto): o campo fica desabilitado e a frase diz "Todas as pessoas ativas do time já estão neste projeto." Aparece depois de alocar as quatro pessoas livres no Portal de pedidos.

### Componentes do DS
`Select`, `Label`, `Button` (padrão para Alocar, `ghost` para Remover, `outline` para Arquivar), `Table`, `Badge` (Inativo, Arquivado), `Alert` (projeto arquivado), `Skeleton`. Novos: nenhum.

### Mocks
`src/lib/mocks/alocacoes.ts`: o time do Estúdio Paineira (`TIME_SIMULADO`: sete ativos, um inativo e um convite pendente) e as alocações por projeto (`ALOCACOES_SIMULADAS`). As regras em memória (`pessoasParaAlocar`) estão em `src/components/projetos/simulacao.ts`. O /fsf:dev troca tudo por dados reais e apaga a simulação.

### Decisões para a spec técnica
- Só pessoas com situação **ativo** entram nas opções. Convite pendente fica de fora, porque a pessoa ainda não entra no Lida para apontar.
- Uma pessoa já alocada que depois foi desativada (#13) **continua** na tabela do projeto, com o Badge Inativo, e pode ser removida. Ela só não volta às opções. Exemplo: Otávio Nunes no Prontuário integrado.
- Gestor também pode ser alocado (aponta horas como qualquer pessoa).
- Projeto arquivado (#17): a seção de pessoas fica só para leitura (sem alocar nem remover).
- Remover não pede confirmação: é reversível (aloca de novo) e as horas já apontadas continuam no histórico.

### Autocrítica visual
Capturas de `/projetos/[id]` (padrão, vazio, carregando, erro, arquivado e arquivado com o cliente) e dos roteiros alocar, remover e abrir as opções, em desktop e celular, em duas rodadas.
- Direto — no roteiro de alocar, a lista de opções vinha na ordem do time (Bruno primeiro) → passou a ser alfabética, como as outras listas do Lida.
- AC-16.3 — a lista aberta do `Select` fecha quando a captura de página inteira é tirada; a prova é o passo `ver "Letícia Prado"` do roteiro (só existe nas opções) e o código de `pessoasParaAlocar`.
- G4 — o aviso de projeto arquivado é um `Alert` (mensagem que pede atenção, como diz o DS), não um card de enfeite.
- G1, G2, G3, G5, G6, G7, G8, G9, G12, G13, G14, G15, G16, G17 — não aparecem. Uma ação principal por estado: Alocar (ativo) ou Desarquivar (arquivado).

## Técnica

### Visão geral
Nasce a tabela `alocacao`, a ligação entre `projeto` (#15) e a pessoa (`user`, #10): é ela que as próximas stories consultam para saber onde cada pessoa pode apontar horas (#20, #21) e onde o valor hora é definido (#18). A página `/projetos/[id]`, que era só protótipo, passa a ler o banco: mostra o projeto, quem está alocado e, para o gestor, o formulário de alocar e o botão Remover. Alocar e remover são server actions que chamam funções de domínio de um único comando SQL. O nome do projeto em `/projetos` e em `/clientes/[id]` vira link para a página. As ações de arquivar (#17) continuam só na simulação até a #17.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `alocacao` (nova) | `projeto_id` | text | not null, FK para `projeto.id` (sem cascade: não há exclusão de projeto no MVP) |
| | `pessoa_id` | text | not null, FK para `user.id` (sem cascade) |
| | `created_at` | timestamptz | not null, default now (UTC; é a "alocada em", exibida em `America/Sao_Paulo`) |
| | (restrições) | | **PK composta `(projeto_id, pessoa_id)`**: a mesma pessoa não entra duas vezes no projeto; índice `alocacao_pessoa_id_idx` em `pessoa_id` para "em que projetos a pessoa atua" (#20, #21) |
| `projeto`, `user` (existentes) | — | — | Sem mudança. |

Remover a alocação apaga a linha: as horas já apontadas (#20) guardam o próprio `projeto_id` e `pessoa_id` e não dependem da linha. Migração só aditiva (tabela nova).

### Regras de negócio
- `alocarPessoa(db, { projetoId, pessoaId, porId, agora })` em `src/lib/domain/alocacoes.ts` — um único `INSERT … SELECT … WHERE EXISTS (gestor ativo) AND EXISTS (projeto) AND EXISTS (pessoa com ativo = true) ON CONFLICT (projeto_id, pessoa_id) DO NOTHING RETURNING`. Sem linha devolvida, uma leitura diz o motivo, nesta ordem: `sem-permissao` (quem pede não é gestor ativo), `projeto-inexistente`, `pessoa-inativa` (a pessoa não existe ou está inativa; convite pendente não é pessoa, então não chega aqui) ou `ja-alocada`. Devolve `{ ok: true, pessoaNome, projetoNome }` ou `{ ok: false, erro }` com os nomes para a mensagem. Gestor também pode ser alocado (AC-16.1, AC-16.3)
- `removerAlocacao(db, { projetoId, pessoaId, porId })` em `src/lib/domain/alocacoes.ts` — um único `DELETE … WHERE projeto_id e pessoa_id AND EXISTS (gestor ativo) RETURNING`. Sem linha apagada, uma leitura diz `sem-permissao` ou `nao-alocada`. Funciona também para pessoa já desativada (#13), que continua na tabela até ser removida. Devolve `{ ok: true, pessoaNome, projetoNome }` ou `{ ok: false, erro }` (AC-16.2)
- `obterProjetoComPessoas(db, projetoId)` em `src/lib/domain/alocacoes.ts` — o projeto (`id`, `nome`, `createdAt`, `clienteId`, `clienteNome` nulos no interno) e as pessoas alocadas (`id`, `nome`, `papel`, `ativo`, `alocadaEm`) em ordem alfabética de nome (pt-BR), ou `null` se o id não existe. Inclui quem foi desativado depois, com `ativo: false` (AC-16.1, AC-16.2)
- `listarPessoasParaAlocar(db, projetoId)` em `src/lib/domain/alocacoes.ts` — as opções do formulário: pessoas com `ativo = true` que ainda não estão no projeto, em ordem alfabética de nome (pt-BR). Pessoa inativa não entra; convite pendente não aparece porque ainda não é `user` (AC-16.3)

### Contratos
- **Leitura de `/projetos/[id]`:** `obterProjetoComPessoas(db, id)` (e, só para o gestor, `listarPessoasParaAlocar(db, id)`) → `src/app/(app)/projetos/[id]/page.tsx` (dentro de `<Suspense>`, `connection()` antes, confere `obterPessoaAtual()` antes de ler, padrão "Página real com simulação") → `TelaProjeto`, com `podeAlocar` (papel gestor) e `simulado` falso; `null` chama `notFound()`. Com `?estado=padrao|vazio|carregando|erro` e `prototipoSemLoginPermitido()`, segue a simulação sem tocar no banco; em produção `?estado=` é ignorado.
- **Server action** `alocarPessoa(anterior, formData)` em `src/app/(app)/projetos/[id]/actions.ts` (campos `projetoId` oculto e `pessoaId` do `Select`) → `ResultadoAcao<MotivoAlocar, { pessoaNome: string; projetoNome: string }>` (usada com `useActionState`; no sucesso, `revalidatePath("/projetos/<id>")`). Confere a sessão antes de tudo · motivos e erros:
  - `sem-permissao`: "Só gestores podem alocar pessoas nos projetos."
  - `validacao`: "Escolha a pessoa que vai atuar no projeto." (campo vazio)
  - `projeto-inexistente`: "Esse projeto não existe mais."
  - `pessoa-inativa`: "Essa pessoa não está ativa e não pode ser alocada."
  - `ja-alocada`: "Essa pessoa já está neste projeto."
  - `servico`: "Não foi possível alocar agora. Nada foi alterado; tente de novo."
  - Sucesso: "{pessoa} agora está em {projeto} e já pode apontar horas aqui." (AC-16.1)
- **Server action** `removerAlocacao(anterior, formData)` no mesmo arquivo (campos ocultos `projetoId` e `pessoaId`, um formulário por linha da tabela) → `ResultadoAcao<MotivoRemover, { pessoaNome: string; projetoNome: string }>`; no sucesso, `revalidatePath("/projetos/<id>")` · motivos e erros:
  - `sem-permissao`: "Só gestores podem remover pessoas dos projetos."
  - `nao-alocada`: "Essa pessoa já não está neste projeto."
  - `servico`: "Não foi possível remover agora. Nada foi alterado; tente de novo."
  - Sucesso: "{pessoa} saiu de {projeto}. As horas já apontadas continuam no histórico." (AC-16.2)

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `TIME_SIMULADO` e `ALOCACOES_SIMULADAS` (`src/lib/mocks/alocacoes.ts`) | Dados de `obterProjetoComPessoas` e `listarPessoasParaAlocar`; os mocks ficam só para `?estado=` (modo protótipo, nunca em produção) |
| `pessoasParaAlocar` e o alocar/remover em memória de `TelaProjeto` | As actions `alocarPessoa` e `removerAlocacao`; a regra das opções passa a ser `listarPessoasParaAlocar`. `pessoasParaAlocar` fica só na simulação |
| `notFound()` em produção em `/projetos/[id]` | Sai: a página é real; fica só o `notFound()` do projeto que não existe |
| Props `projeto`, `cliente`, `time`, `alocacoes` de `TelaProjeto` | `projeto`, `pessoas` e `opcoes` (tipos em `src/lib/types/alocacao.ts`, sem tipo do schema), `podeAlocar` e `simulado`; a simulação monta as mesmas props a partir dos mocks |
| "Arquivar projeto" e o aviso de arquivado | Só aparecem com `simulado`; a #17 liga ao banco e deixa a seção de pessoas só leitura num projeto arquivado |
| Nome do projeto em `/projetos` e `/clientes/[id]` (link só na simulação) | Link para `/projetos/[id]` também com dados reais |
| Formulário e Remover sempre visíveis | Só com `podeAlocar`; o profissional vê a tabela, sem formulário nem Remover |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Projeto sem ninguém: "Ninguém está alocado em {projeto} ainda. Aloque quem vai apontar horas aqui." e o botão Alocar a primeira pessoa (só gestor). Sem opções (todas as pessoas ativas já estão no projeto): campo desabilitado e "Todas as pessoas ativas do time já estão neste projeto." |
| Carregando | `ProjetoCarregando` no fallback do `<Suspense>` |
| Erro | Falha de leitura cai em `src/app/(app)/error.tsx`; falha da action vira a mensagem `servico` junto do formulário ou da linha. Projeto que não existe: 404 do Next |

### Plano de testes
| AC | Teste de aceite (`e2e/16-alocar-profissionais.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-16.1 | `AC-16.1 — Aloca profissional`: gestor abre a página do projeto Portal, escolhe Larissa em Pessoa, clica em Alocar no projeto e confere o `role=status` "Larissa Nogueira agora está em Portal" e uma linha "Larissa Nogueira" na tabela "Pessoas em Portal" | Entrar como gestor do reset (`LIDA_GESTOR_*`), cadastrar o projeto Portal em `/projetos` pela UI e abri-lo pelo link; Larissa (`LIDA_PROFISSIONAL_*`) já vem ativa do reset | `alocarPessoa` (aloca; gestor também; `sem-permissao`, `projeto-inexistente`, `pessoa-inativa`, `ja-alocada`), `obterProjetoComPessoas` (ordem alfabética, `null` para id inexistente) em `src/lib/domain/alocacoes.test.ts` |
| AC-16.2 | `AC-16.2 — Remove alocação`: clica em Remover na linha de Larissa e confere o `role=status` "Larissa Nogueira saiu de Portal" e que a tabela de pessoas não tem mais a linha dela | Como no AC-16.1, alocando Larissa pela UI antes | `removerAlocacao` (remove; pessoa inativa também; `sem-permissao`, `nao-alocada`), `obterProjetoComPessoas` (depois de remover) |
| AC-16.3 | `AC-16.3 — Pessoa inativa não é alocada`: abre o Select de Pessoa e confere que a lista (`role=listbox`) não contém Larissa | Entrar como gestor, desativar Larissa em `/time` pela UI (como o teste da #13) e cadastrar o projeto Portal pela UI | `listarPessoasParaAlocar` (só ativos, fora quem já está no projeto, ordem alfabética), `obterProjetoComPessoas` (inativa já alocada segue na lista, com `ativo: false`) |

### Decisões e riscos
- Alocação é uma linha por `(projeto, pessoa)` com PK composta, e remover apaga a linha (escolha do Mr. Whiz) — o Design diz que remover é reversível e que as horas já apontadas continuam no histórico, e esta story não tem data de início e fim (fora de escopo); alternativa: marcar `removida_em` e manter o histórico da alocação, o que complicaria as consultas de #20 e #21 sem ganho nesta story. **Risco para a #18:** o valor hora é guardado em tabela própria por `(projeto_id, pessoa_id)`, sem FK para `alocacao`, para não se perder ao remover e realocar.
- Só `user.ativo = true` entra nas opções; convite pendente nem existe como `user` (decisão do Design, AC-16.3). Quem já está alocado e foi desativado continua na tabela, com o Badge Inativo, e pode ser removido; a regra é aplicada também na action (`pessoa-inativa`), não só na lista.
- Gestor também pode ser alocado, como diz o Design; a lista de opções inclui gestores ativos.
- Alocar e remover são só do gestor, e o profissional vê a tabela sem os controles (escolha do Mr. Whiz) — igual às telas das #14 e #15, e o profissional precisa saber onde atua; alternativa: página só do gestor (`notFound()` para o profissional).
- Projeto arquivado (#17) fica só leitura: esta spec não tem a coluna de arquivo, então a trava em `alocarPessoa`/`removerAlocacao` e a tela somente leitura são da #17 (a spec dela as inclui). Até lá o botão Arquivar e o aviso só existem na simulação (escolha do Mr. Whiz); alternativa: criar `projeto.arquivado_em` aqui, o que misturaria as duas stories.
- Sem transações: alocar é um único `INSERT … SELECT … ON CONFLICT` e remover é um único `DELETE … RETURNING`; a leitura de motivo só roda quando nada mudou. Duas alocações simultâneas da mesma pessoa criam uma linha só.
- A action recusa quem não é gestor ativo pelo `WHERE EXISTS` do próprio comando e pela checagem de papel da sessão; esconder o botão não é a barreira.
- Teste de aceite usa o projeto cadastrado pela UI (interno ou de cliente) e a profissional Larissa do reset; nada de acesso direto ao banco. A lista aberta do `Select` é conferida pelo `role=listbox`; como o gestor Bruno também é opção, a lista nunca fica vazia e `not.toContainText` de Larissa é uma prova real.
- Sem "Ajuste de teste para a spec técnica" no Design: nenhum teste de aceite existente muda; o link no nome do projeto em `/projetos` e `/clientes/[id]` não altera as asserções do `e2e/15-cadastrar-projeto.spec.ts`, que olham a linha pelo texto.
- Um padrão novo em `docs/arquitetura.md`: ligação N:N por chave composta, com ações por linha.

### Notas de implementação
- `listarPessoasParaAlocar` devolve também o `papel` de cada opção (`{ id, nome, papel }`): a simulação de `TelaProjeto` precisa dele para mover a pessoa entre as opções e a tabela.
- `TelaProjeto` mostra uma única frase `role=status` com o resultado da última ação (alocar, remover ou, na simulação, arquivar). O `removerAlocacao` usa um só `useActionState` na tela, com um formulário de campos ocultos por linha: a linha some após o `revalidatePath`, e a frase precisa sobreviver a ela.
- A prop `cliente` de `TelaProjeto` é `Pick<Cliente, "id" | "nome" | "arquivadoEm">`, porque o domínio não devolve a data de cadastro do cliente.
