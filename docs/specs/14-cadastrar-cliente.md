---
issue: 14
epic: 5
slug: cadastrar-cliente
status: design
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

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
