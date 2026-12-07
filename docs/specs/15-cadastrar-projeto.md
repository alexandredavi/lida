---
issue: 15
epic: 5
slug: cadastrar-projeto
status: design
---

# #15 — Cadastrar projeto de um cliente

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** cadastrar projetos dentro de um cliente, **para** que as horas sejam apontadas no projeto certo.

### Contexto

CAP-2: todo projeto pertence a exatamente um cliente.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-15.1 — Cadastra projeto no cliente

```gherkin
Cenário: Cadastra projeto no cliente
  Dado que o cliente Acme existe
  Quando cadastro o projeto Portal no cliente Acme
  Então Portal aparece na lista de projetos de Acme
```

#### AC-15.2 — Projeto exige cliente

```gherkin
Cenário: Projeto exige cliente
  Dado que estou cadastrando um projeto
  Quando tento salvar sem escolher o cliente
  Então vejo a mensagem de que o cliente é obrigatório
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
- `/projetos` — título com a contagem ("10 projetos em 5 clientes"), o cadastro (**Cliente**, um `Select` que começa sem cliente escolhido; **Nome do projeto**; botão **Cadastrar projeto**, a ação principal da tela) e um livro-caixa só com os projetos agrupados por cliente: o cabeçalho das colunas aparece uma vez e cada cliente abre uma seção com o nome (link para a página dele) e a contagem. No fim, "Ainda sem projetos:" lista os clientes sem projeto, com link. Depois de cadastrar, o cliente continua escolhido, para cadastrar outro projeto dele em seguida.
- `/clientes/[id]` — a página de um cliente: o link Clientes acima do título, o nome do cliente, "Cliente desde dd/mm/aaaa · N projetos", e a seção Projetos com o cadastro (só **Nome do projeto**: o cliente é a própria página) e a tabela de projetos dele. Sem projetos, a seção diz "<cliente> ainda não tem projetos" e o botão vira **Cadastrar o primeiro projeto**.

As telas abrem sem login no preview e no app local, pelo modo protótipo (seção "Login e modo protótipo" de `docs/arquitetura.md`), com Bruno Carvalho (gestor) no cabeçalho. Em produção, as duas chamam `notFound()` até o /fsf:dev, como a `/clientes` da #14. Na simulação, os links entre as telas levam o `?estado=padrao` junto.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-15.1 | `/clientes/c-serra-azul?estado=padrao` | Escreva "Cardápio digital" em Nome do projeto e clique em Cadastrar projeto: aparece "Projeto Cardápio digital cadastrado." e o projeto entra na lista da Cervejaria Serra Azul, em ordem alfabética, com a data de hoje |
| AC-15.1 | `/projetos?estado=padrao` | Escolha um cliente em Cliente (ex.: Clínica Dermatológica Amaral), escreva o nome e clique em Cadastrar projeto: aparece "Projeto Cardápio digital cadastrado em Clínica Dermatológica Amaral." e o projeto entra na seção desse cliente; a contagem do topo e a da seção sobem |
| AC-15.2 | `/projetos?estado=padrao` | Escreva um nome (ex.: Portal do franqueado), não escolha cliente e clique em Cadastrar projeto: o campo Cliente fica marcado e aparece "Escolha o cliente do projeto. Todo projeto pertence a um cliente." Nada entra na lista. Com o nome vazio também, aparece "Informe o nome do projeto." |
| AC-15.3 | `/clientes/c-rota-sul?estado=padrao` | A Transportadora Rota Sul ainda não tem projetos: a tela diz "Transportadora Rota Sul ainda não tem projetos" e oferece Cadastrar o primeiro projeto. Cadastrar um nome mostra a lista com ele. O mesmo vale para qualquer cliente com `?estado=vazio` (ex.: `/clientes/c-amaral?estado=vazio`) |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/projetos?estado=padrao` |
| Vazio (há clientes, nenhum projeto) | `/projetos?estado=vazio` |
| Sem clientes (não dá para cadastrar projeto: o botão leva a Clientes) | `/projetos?estado=sem-clientes` |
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
`src/lib/mocks/projetos.ts` — dez projetos do Estúdio Paineira em cinco clientes, cadastrados entre 2025 e 2026; a Transportadora Rota Sul fica sem projetos (AC-15.3). Os clientes são os de `src/lib/mocks/clientes.ts` e o tipo `Cliente` de `src/lib/types/cliente.ts`, da #14; o tipo novo é `Projeto`, em `src/lib/types/projeto.ts` (com `clienteId`). O cadastro é em memória nas telas. O /fsf:dev troca por dados reais.

### Para a spec técnica e o /fsf:dev
| Hoje (protótipo) | Depois do /fsf:dev |
|---|---|
| `src/app/(app)/projetos/page.tsx` e `src/app/(app)/clientes/[id]/page.tsx` chamam `notFound()` em produção | Páginas reais: sem `?estado=` leem o banco (padrão "Página real com simulação" de `docs/arquitetura.md`); o `notFound()` sai, menos o do cliente que não existe |
| Cabeçalho sem Projetos; os nomes da lista de `/clientes` não são links | Link Projetos em `src/components/app-shell.tsx` e o nome do cliente na lista de `/clientes` vira link para `/clientes/[id]`. **Ficou fora deste protótipo de propósito**: o PR de dev da #14 (Mr. Whiz, `feat/14-cadastrar-cliente`) muda `app-shell.tsx`, `src/app/(app)/clientes/page.tsx` e a tela de clientes, e mexer neles aqui daria conflito. O /fsf:dev da #15 faz isso sobre a #14 já mergeada |
| `PROJETOS_SIMULADOS` e o cadastro em memória de `TelaProjetos` e `TelaCliente` | Server action de cadastro; com `?estado=`, as telas seguem com a prop `simulacao`, sem tocar no banco |
| A regra "cliente obrigatório" está só no formulário | Vale também na action e no banco (`projeto.cliente_id` not null, referência a `cliente.id`) |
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
- Não capturado: a lista aberta do `Select` (o roteiro abre e escolhe pelo teclado, e a escolha aparece nas capturas de cadastro, mas a foto não pegou a lista aberta).
- G1, G2, G3, G5, G6, G7, G9, G10, G11, G12, G13, G14, G17 — não aparecem.

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
