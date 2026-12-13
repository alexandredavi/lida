---
issue: 17
epic: 5
slug: arquivar-cliente-projeto
status: dev
---

# #17 — Arquivar cliente ou projeto

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** arquivar clientes e projetos encerrados, **para** que as listas mostrem só o que está em andamento sem perder o histórico.

### Contexto

CAP-2: arquivados somem das escolhas de apontamento, mas continuam nos relatórios de períodos passados. Arquivar um cliente arquiva os projetos dele.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-17.1 — Arquiva projeto

```gherkin
Cenário: Arquiva projeto
  Dado que o projeto Portal está ativo
  Quando arquivo o projeto Portal
  Então Portal some da lista de projetos ativos
  E Portal aparece no filtro de arquivados
```

#### AC-17.2 — Arquivar cliente arquiva os projetos

```gherkin
Cenário: Arquivar cliente arquiva os projetos
  Dado que o cliente Acme tem o projeto Portal ativo
  Quando arquivo o cliente Acme
  Então Acme e Portal aparecem como arquivados
```

#### AC-17.3 — Desarquiva

```gherkin
Cenário: Desarquiva
  Dado que o projeto Portal está arquivado
  Quando desarquivo o projeto Portal
  Então Portal volta para a lista de projetos ativos
```

### Fora de escopo

- Excluir cliente ou projeto definitivamente

## Design

### Rotas
- `/projetos` — abas **Ativos** e **Arquivados**, com a contagem de cada uma (`&filtro=arquivados` abre direto na segunda). Na aba Ativos, cada linha tem o menu "…" com **Arquivar projeto**. Na aba Arquivados: projeto, cliente (ou "Projeto interno"), data e **Desarquivar**. Projeto arquivado junto com o cliente leva a **Ver cliente**, porque só volta com ele.
- `/clientes` — as mesmas abas. O menu da linha tem **Arquivar cliente**, que abre a confirmação dizendo quais projetos ativos vão junto. A aba Arquivados mostra o cliente, os projetos arquivados com ele, a data e **Desarquivar**.
- `/clientes/[id]` — cliente ativo: **Arquivar cliente** em `outline` no cabeçalho e, abaixo da tabela, a linha "Arquivados: …" com os projetos arquivados sozinhos. Cliente arquivado: Badge Arquivado, um `Alert` com a data e **Desarquivar cliente** (a ação principal), e a tabela dos projetos arquivados com ele.
- `/projetos/[id]` (nova, da #16) — **Arquivar projeto** em `outline`. Arquivado: Badge, `Alert` com a data e **Desarquivar projeto**; se foi arquivado com o cliente, o `Alert` leva ao cliente.
- Arquivados também saem das escolhas: o campo Cliente do cadastro de projeto (`/projetos`) só lista clientes ativos.
- Sem `?estado=`, as telas reais de `/projetos`, `/clientes` e `/clientes/[id]` seguem como estão: as abas, os menus e os links só existem na simulação até o /fsf:dev.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-17.1 | `/projetos?estado=padrao` | No menu "…" de Portal de pedidos, clique em Arquivar projeto. Ele some de Ativos e aparece na aba Arquivados, com a data de hoje. Também dá para arquivar pela página `/projetos/p-portal-pedidos?estado=padrao` |
| AC-17.2 | `/clientes?estado=padrao` | No menu "…" de Cervejaria Serra Azul, clique em Arquivar cliente e confirme em "Arquivar cliente e 2 projetos". Na aba Arquivados, a Serra Azul aparece com "Arquivado com Loja virtual e Portal de pedidos". Já arquivados: `/clientes?estado=padrao&filtro=arquivados` (Academia Corpo em Movimento) e `/projetos?estado=padrao&filtro=arquivados` (os projetos dela, "arquivado com o cliente") |
| AC-17.3 | `/projetos?estado=padrao&filtro=arquivados` | Clique em Desarquivar na linha de Rótulos da linha de inverno. Ele volta para a aba Ativos, dentro da Cervejaria Serra Azul. Também em `/projetos/p-rotulos-inverno?estado=padrao` (Desarquivar projeto) |

### Estados
| Estado | URL |
|---|---|
| Projetos, padrão | `/projetos?estado=padrao` |
| Projetos, filtro de arquivados | `/projetos?estado=padrao&filtro=arquivados` |
| Clientes, padrão | `/clientes?estado=padrao` |
| Clientes, filtro de arquivados | `/clientes?estado=padrao&filtro=arquivados` |
| Cliente ativo com projeto arquivado | `/clientes/c-serra-azul?estado=padrao` |
| Cliente arquivado | `/clientes/c-corpo-movimento?estado=padrao` |
| Projeto arquivado | `/projetos/p-rotulos-inverno?estado=padrao` |
| Projeto arquivado com o cliente | `/projetos/p-app-treinos?estado=padrao` |
| Vazio | `/projetos?estado=vazio` e `/clientes?estado=vazio` (sem nada cadastrado, as abas não aparecem). Aba de arquivados vazia: em `/clientes?estado=padrao&filtro=arquivados`, desarquive a Academia Corpo em Movimento e aparece "Nenhum cliente arquivado…" |
| Carregando | `/projetos?estado=carregando` e `/clientes?estado=carregando` |
| Erro | `/projetos?estado=erro` e `/clientes?estado=erro` |

### Componentes do DS
`Tabs` (Ativos/Arquivados), `DropdownMenu` (ações da linha), `Dialog` (confirmar arquivar cliente), `Alert` (cliente ou projeto arquivado), `Badge` (Arquivado), `Button`, `Table`, `Skeleton`. Novos: nenhum. As peças compartilhadas (`MenuDaLinha`, `ConfirmarArquivarCliente`) estão em `src/components/projetos/arquivo.tsx`.

### Mocks
`src/lib/mocks/clientes.ts` ganhou a Academia Corpo em Movimento, arquivada em 30/06/2026. `src/lib/mocks/projetos.ts` ganhou os dois projetos dela (arquivados com o cliente) e marcou Rótulos da linha de inverno como arquivado sozinho em 14/11/2026. Os tipos `Cliente` e `Projeto` ganharam `arquivadoEm` e `arquivadoComCliente`. As regras em memória (`arquivarProjeto`, `desarquivarProjeto`, `arquivarCliente`, `desarquivarCliente`) estão em `src/components/projetos/simulacao.ts`. O /fsf:dev troca tudo por dados reais e apaga a simulação.

### Decisões para a spec técnica
- Arquivar cliente arquiva **os projetos ativos** dele e marca que foram junto. Os que já estavam arquivados ficam como estavam.
- Desarquivar cliente traz de volta só os projetos arquivados **com ele**. Rótulos da linha de inverno, arquivado antes e sozinho, continua arquivado.
- Projeto arquivado com o cliente não desarquiva sozinho: a tela leva ao cliente.
- Arquivar projeto não pede confirmação (é reversível e só tira o projeto das escolhas). Arquivar cliente pede, porque leva os projetos junto.
- Arquivar não mexe nas alocações (#16): ao desarquivar, as mesmas pessoas voltam a apontar.

### Autocrítica visual
Capturas de `/projetos`, `/clientes`, `/clientes/[id]` e `/projetos/[id]` em cada estado acima e dos roteiros arquivar projeto, confirmar e arquivar cliente e desarquivar projeto, em desktop e celular, em duas rodadas.
- Preciso — no celular, a coluna "Arquivado em" espremia o nome do cliente em quatro linhas → a coluna some abaixo de `sm` e a data vai para baixo do nome ("em 30/06/2026").
- Preciso — em `/projetos`, a contagem "2 projetos" de cada cliente ficava fora do alinhamento das datas por causa da coluna do menu → a contagem foi alinhada com a coluna das datas.
- G3 — o fundo do `Dialog` tem `backdrop-blur-xs`, que vem do componente do DS (é o mesmo do desativar pessoa, na #13). Fica como sugestão de revisão do DS, sem mudar o componente aqui.
- G1, G2, G4, G5, G6, G7, G8, G9, G12, G13, G14, G15, G16, G17 — não aparecem. Os nomes do AC (Acme, Portal) viraram mocks do nicho (Cervejaria Serra Azul, Portal de pedidos).

## Técnica

### Visão geral
Cliente e projeto ganham a marca de arquivado (`arquivado_em`), e o projeto ganha a marca de que foi arquivado junto com o cliente. O gestor arquiva e desarquiva por quatro server actions, cada uma chamando uma função de domínio de um único comando SQL (arquivar cliente leva os projetos ativos dele na mesma instrução). As listas `/projetos` e `/clientes` ganham as abas Ativos e Arquivados, e `/clientes/[id]` mostra o aviso de arquivado. Arquivado sai das escolhas (o campo Cliente do cadastro de projeto, e a recusa de cadastrar projeto em cliente arquivado), mas nada é apagado, então o histórico e os relatórios de meses passados seguem ligados ao cliente e ao projeto.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `cliente` (existente) | `arquivado_em` | timestamptz | **nulável**, sem default; `null` = ativo (UTC; exibido em `America/Sao_Paulo`) |
| `projeto` (existente) | `arquivado_em` | timestamptz | **nulável**, sem default; `null` = ativo |
| | `arquivado_com_cliente` | boolean | not null, **default false**; `true` só quando o projeto foi arquivado por `arquivarCliente`; check `arquivado_com_cliente = false or arquivado_em is not null` |

Sem índice novo: as listas são pequenas e já filtram por `cliente_id` (primeira coluna do índice único). A unicidade de nome (`nome_chave`) segue valendo para arquivados: um nome arquivado continua ocupado, para o desarquivar nunca esbarrar em outro com o mesmo nome. Migração só aditiva (colunas nulas ou com default).

### Regras de negócio
- `arquivarProjeto(db, { projetoId, porId, agora })` em `src/lib/domain/arquivo.ts` — um único `UPDATE projeto SET arquivado_em = agora, arquivado_com_cliente = false WHERE id = … AND arquivado_em IS NULL AND EXISTS (gestor ativo) RETURNING id`; sem linha devolvida, uma leitura diz o motivo: `sem-permissao`, `projeto-inexistente`, ou já estava arquivado (devolve `{ ok: true }` sem mexer: repetir não muda a data). Não mexe nas alocações (#16) (AC-17.1)
- `desarquivarProjeto(db, { projetoId, porId })` em `src/lib/domain/arquivo.ts` — um único `UPDATE projeto SET arquivado_em = NULL, arquivado_com_cliente = false WHERE id = … AND arquivado_em IS NOT NULL AND EXISTS (gestor ativo) AND (cliente_id IS NULL OR EXISTS (cliente do projeto com arquivado_em IS NULL)) RETURNING id`; sem linha, a leitura diz `sem-permissao`, `projeto-inexistente`, `cliente-arquivado` (o projeto de cliente arquivado só volta com o cliente, seja ele arquivado sozinho ou junto) ou já estava ativo (`{ ok: true }`) (AC-17.3)
- `arquivarCliente(db, { clienteId, porId, agora })` em `src/lib/domain/arquivo.ts` — um único comando SQL com CTE: `WITH c AS (UPDATE cliente SET arquivado_em = agora WHERE id = … AND arquivado_em IS NULL AND EXISTS (gestor ativo) RETURNING id), p AS (UPDATE projeto SET arquivado_em = agora, arquivado_com_cliente = true WHERE cliente_id IN (SELECT id FROM c) AND arquivado_em IS NULL RETURNING id) SELECT (SELECT count(*) FROM c), (SELECT count(*) FROM p)`. Só os projetos **ativos** vão junto e levam a marca; os já arquivados sozinhos ficam como estavam. Devolve `{ ok: true, projetosArquivados }`; sem cliente arquivado, a leitura diz `sem-permissao`, `cliente-inexistente` ou já estava arquivado (`{ ok: true, projetosArquivados: 0 }`) (AC-17.2)
- `desarquivarCliente(db, { clienteId, porId })` em `src/lib/domain/arquivo.ts` — mesmo desenho: CTE que limpa `arquivado_em` do cliente e, dos projetos dele, **só os com `arquivado_com_cliente = true`** (zera a marca junto); o arquivado sozinho continua arquivado. Devolve `{ ok: true, projetosDesarquivados }` ou `sem-permissao`, `cliente-inexistente`, já ativo (`{ ok: true, projetosDesarquivados: 0 }`) (AC-17.2, AC-17.3)
- `cadastrarProjeto(db, …)` em `src/lib/domain/projetos.ts` (existente) — o `WHERE` do `INSERT` passa a exigir que o cliente informado esteja ativo (`arquivado_em IS NULL`); a leitura de motivo ganha `cliente-arquivado` (depois de `cliente-inexistente`). Arquivado sai das escolhas (AC-17.2)
- `listarClientes(db)` em `src/lib/domain/clientes.ts`, `listarClientesComProjetos(db)` e `obterClienteComProjetos(db, clienteId)` em `src/lib/domain/projetos.ts` (existentes) — passam a devolver `arquivadoEm` (cliente e projeto, `Date | null`) e `arquivadoComCliente` (projeto) de **todos** os registros; quem separa em Ativos e Arquivados é a tela, que já faz isso na simulação (AC-17.1, AC-17.2, AC-17.3)

### Contratos
- **Leitura:** `listarClientes` → `src/app/(app)/clientes/page.tsx`; `listarClientesComProjetos` → `src/app/(app)/projetos/page.tsx`; `obterClienteComProjetos` → `src/app/(app)/clientes/[id]/page.tsx`. As páginas convertem `arquivadoEm` com `dataCompleta` para o tipo `Cliente`/`Projeto` de `src/lib/types`, e `?filtro=arquivados` abre direto na aba (`lerFiltro`). Com `?estado=` e modo protótipo permitido, a simulação segue como hoje.
- **Quem vê:** só o gestor vê as abas, os menus e os botões de arquivar. O profissional vê só os ativos, sem abas (escolha do Mr. Whiz).
- **Server actions** (todas conferem a sessão antes de tudo e devolvem `ResultadoAcao`; chamadas por `onClick` com `useTransition`, não por formulário):
  - `arquivarProjeto(projetoId)` e `desarquivarProjeto(projetoId)` em `src/app/(app)/projetos/actions.ts` → `{ ok: true, nome }`; no sucesso, `revalidatePath("/projetos")`, `revalidatePath("/clientes")` e `revalidatePath("/clientes/<clienteId>")` · motivos e erros:
    - `sem-permissao`: "Só gestores podem arquivar projetos." / "Só gestores podem desarquivar projetos."
    - `inexistente`: "Esse projeto não existe mais."
    - `cliente-arquivado` (só ao desarquivar): "Esse projeto foi arquivado com o cliente. Desarquive o cliente para trazê-lo de volta."
    - `servico`: "Não foi possível arquivar agora. Nada foi alterado; tente de novo." / "Não foi possível desarquivar agora. Nada foi alterado; tente de novo."
  - `arquivarCliente(clienteId)` e `desarquivarCliente(clienteId)` em `src/app/(app)/clientes/actions.ts` → `{ ok: true, nome, projetos }` (quantos projetos foram junto) com `revalidatePath` das mesmas rotas · motivos e erros: `sem-permissao` ("Só gestores podem arquivar clientes." / "…desarquivar clientes."), `inexistente` ("Esse cliente não existe mais."), `servico` (mesmo texto, com "cliente").
  - `cadastrarProjeto` (existente) ganha o motivo `cliente-arquivado`: "Esse cliente está arquivado. Desarquive o cliente ou escolha outro."

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `arquivarProjeto`, `desarquivarProjeto`, `arquivarCliente`, `desarquivarCliente` em `src/components/projetos/simulacao.ts` | As quatro actions acima, que chamam as funções de `src/lib/domain/arquivo.ts`; com `?estado=` (modo protótipo, nunca em produção) as telas seguem com as regras em memória, atrás da prop `simulado`, como em `TelaClientes`. O `/fsf:dev` só apaga o que sobrar sem uso |
| Academia Corpo em Movimento e os projetos arquivados em `src/lib/mocks/*` | Ficam só para `?estado=` |
| Telas `/projetos`, `/clientes` e `/clientes/[id]` com as abas e menus só na simulação | Reais: sem `?estado=` leem o banco e mostram as abas, os menus e os botões ao gestor |
| `/projetos/[id]` com Arquivar e Desarquivar (da #16) | **Fica na #16**: a página real do projeto nasce lá. A #17 não cria a rota; arquiva projeto pelo menu da linha em `/projetos` e `/clientes/[id]`. A #16 liga Arquivar/Desarquivar da página às mesmas actions e deixa a seção de pessoas só para leitura quando arquivado |
| Campo Cliente do cadastro de projeto lista todos | Só clientes ativos (filtro na tela, a partir de `arquivadoEm`) |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem nenhum cliente/projeto, as abas não aparecem (o vazio da #14/#15). Com cadastro e nenhum arquivado, a aba Arquivados diz "Nenhum cliente arquivado…" / "Nenhum projeto arquivado…" |
| Carregando | `ClientesCarregando`, `ProjetosCarregando` e `ClienteCarregando` no fallback do `<Suspense>`, como hoje |
| Erro | Falha de leitura cai em `src/app/(app)/error.tsx`; falha da action vira a mensagem `servico` no `Alert` da tela, sem mudar a lista |

### Plano de testes
| AC | Teste de aceite (`e2e/17-arquivar-cliente-projeto.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-17.1 | `AC-17.1 — Arquiva projeto`: em `/projetos`, abre o menu "Ações de Portal", escolhe Arquivar projeto; confere que a linha "Portal" não está mais na aba Ativos (`toHaveCount(0)`) e que aparece na aba Arquivados | Entrar como gestor (`LIDA_GESTOR_*`), cadastrar o cliente Acme em `/clientes` e o projeto Portal na página dele, pela UI | `arquivarProjeto` (arquiva, repetir é ok e não muda a data, `sem-permissao`, `projeto-inexistente`, não mexe nas alocações/outros projetos), `listarClientesComProjetos` (devolve `arquivadoEm`) em `src/lib/domain/arquivo.test.ts` e `projetos.test.ts` |
| AC-17.2 | `AC-17.2 — Arquivar cliente arquiva os projetos`: em `/clientes`, abre o menu de Acme, escolhe Arquivar cliente, confirma no `Dialog` e confere na aba Arquivados as linhas Acme e, em `/projetos` (aba Arquivados), Portal | Entrar como gestor, cadastrar Acme e o projeto Portal pela UI | `arquivarCliente` (leva só os ativos, marca `arquivadoComCliente`, não mexe nos arquivados sozinhos, contagem, `sem-permissao`, `cliente-inexistente`), `desarquivarCliente` (traz só os arquivados com ele), `cadastrarProjeto` (`cliente-arquivado`), `listarClientes`, `obterClienteComProjetos` |
| AC-17.3 | `AC-17.3 — Desarquiva`: em `/projetos?filtro=arquivados`, abre o menu de Portal, escolhe Desarquivar; confere que Portal volta para a aba Ativos | Entrar como gestor, cadastrar Acme e Portal e arquivar o projeto Portal pela UI (menu da linha) | `desarquivarProjeto` (volta, `cliente-arquivado` com o cliente arquivado, já ativo é ok, `sem-permissao`, `projeto-inexistente`; interno sem cliente volta) |

### Decisões e riscos
- Coluna `arquivado_em` nulável em vez de um booleano ou tabela à parte — guarda a data que a tela mostra e é aditiva; alternativa: `arquivado boolean` + data separada, sem ganho.
- `arquivado_com_cliente` no projeto (escolha do Mr. Whiz) — é como o desarquivar do cliente sabe quais projetos trazer de volta sem reativar um arquivado antes e sozinho (decisão do Design); alternativa: comparar as datas (`arquivado_em` igual à do cliente), que quebra se dois arquivamentos caírem no mesmo instante.
- Projeto de cliente arquivado só volta com o cliente, para qualquer origem do arquivamento (`cliente-arquivado`) (escolha do Mr. Whiz) — evita projeto ativo dentro de cliente arquivado, o que furaria "arquivado some das escolhas"; alternativa: permitir e desarquivar o cliente junto.
- Arquivar e desarquivar são idempotentes (`ok` sem mexer) (escolha do Mr. Whiz) — dois cliques ou duas abas não dão erro nem trocam a data; alternativa: erro `ja-arquivado`.
- Arquivado continua ocupando o nome (índices únicos inalterados) (escolha do Mr. Whiz) — garante que o desarquivar nunca colide; custo: não dá para recadastrar "Portal" enquanto o antigo estiver arquivado; alternativa: índice único parcial só nos ativos, com checagem ao desarquivar.
- Só o gestor vê abas, menus e botões; o profissional vê só os ativos (escolha do Mr. Whiz) — o PRD só dá o arquivo ao gestor financeiro; a barreira real é o `WHERE EXISTS (gestor ativo)` de cada comando, não a tela.
- Sem transações: arquivar/desarquivar cliente é um único comando SQL com CTE (cliente e projetos juntos ou nada).
- Arquivar não toca nas alocações (#16) nem em apontamentos (#20): ao desarquivar, as mesmas pessoas voltam a apontar. As stories de apontamento e de relatório devem filtrar `arquivado_em IS NULL` só nas **escolhas** (timer, lançamento, alocação) e **não** nos relatórios de períodos passados (#23–#28), que juntam por `projeto_id`/`cliente_id` sem esse filtro.
- A página `/projetos/[id]` fica com a #16 (a spec dela ainda está pendente); a #17 entrega o arquivo pelas listas e pela página do cliente. Se a #16 sair antes do dev da #17, o dev liga os botões da página do projeto às mesmas actions.
- Sem "Ajuste de teste para a spec técnica" no Design: nenhum teste de aceite existente muda. Os e2e das #14 e #15 seguem verdes porque cliente e projeto novos nascem ativos e a aba Ativos é a padrão.
- Um padrão novo em `docs/arquitetura.md`: arquivar em vez de excluir.

### Notas de implementação
- A página `/projetos/[id]` já existia (a #16 saiu antes): o dev ligou Arquivar projeto e Desarquivar projeto da página às mesmas actions, e `obterProjetoComPessoas` passou a devolver `arquivadoEm` e `clienteArquivadoEm`. Arquivado, a seção de pessoas fica só para leitura.
- `/clientes` lê `listarClientesComProjetos` (em vez de `listarClientes`): a confirmação de arquivar precisa dos projetos ativos do cliente e a aba Arquivados mostra "Arquivado com …". `listarClientes` segue no domínio, com `arquivadoEm`.
- As funções de arquivo sempre fazem uma leitura depois do comando SQL (em vez de só quando o `RETURNING` vem vazio): devolvem o nome para a mensagem e o `clienteId` para o `revalidatePath`. O resultado é o mesmo da Técnica.
- Menu da linha em `/clientes/[id]`: não foi criado (o protótipo aprovado não o tem). Projeto arquiva pelo menu de `/projetos` ou pelo botão da página do projeto.
- Profissional não recebe arquivados: as páginas filtram no servidor e cliente ou projeto arquivado dá 404 para ele.
