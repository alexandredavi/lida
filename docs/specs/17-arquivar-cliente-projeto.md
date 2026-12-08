---
issue: 17
epic: 5
slug: arquivar-cliente-projeto
status: design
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

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
