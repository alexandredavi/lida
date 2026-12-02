---
issue: 10
epic: 4
slug: entrar-no-lida
status: design
---

# #10 — Entrar no Lida

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** entrar no Lida com o meu e-mail e a minha senha, **para** que só pessoas autorizadas vejam os dados da empresa.

### Contexto

Porta de entrada do esqueleto que anda. O Lida tem login próprio (PRD, requisitos não funcionais), feito com uma solução de autenticação pronta. O primeiro gestor já existe, criado na instalação do sistema; não há cadastro aberto.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-10.1 — Entra com credenciais válidas

```gherkin
Cenário: Entra com credenciais válidas
  Dado que sou o gestor Bruno com conta ativa no Lida
  Quando entro com o meu e-mail e a minha senha
  Então vejo a página inicial do Lida
  E vejo o meu nome no topo da página
```

#### AC-10.2 — Credenciais inválidas não entram

```gherkin
Cenário: Credenciais inválidas não entram
  Dado que estou na tela de entrada
  Quando informo uma senha errada
  Então vejo a mensagem de que e-mail ou senha estão incorretos
  E continuo na tela de entrada
```

#### AC-10.3 — Página interna exige entrada

```gherkin
Cenário: Página interna exige entrada
  Dado que não entrei no Lida
  Quando abro o endereço de uma página interna
  Então sou levado para a tela de entrada
```

#### AC-10.4 — Sai do Lida

```gherkin
Cenário: Sai do Lida
  Dado que entrei no Lida
  Quando escolho sair
  Então volto para a tela de entrada
  E ao voltar para a página anterior continuo na tela de entrada
```

### Fora de escopo

- Recuperar senha esquecida
- Entrar com conta Google ou Microsoft
- Convidar outras pessoas

## Design

### Rotas
- `/entrar` — tela de entrada: à esquerda o nome Lida e a nota de que o acesso é só por convite; à direita o formulário de e-mail e senha, com a ação principal Entrar.
- `/inicio` — página inicial, dentro do shell do app (cabeçalho com Lida, navegação, nome e papel da pessoa e o botão Sair). Mostra os três passos para fechar o primeiro mês, já que ainda não há dados.
- `/` — redireciona para `/inicio`.

Credenciais de teste do protótipo (mock, não são de ninguém): `bruno.carvalho@estudiopaineira.com.br` / `paineira-2026`. A sessão é simulada no `sessionStorage` da aba.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-10.1 | `/entrar` → `/inicio` | Entre com as credenciais de teste: abre o Início com "Bruno Carvalho · Gestor" no topo |
| AC-10.2 | `/entrar` | Entre com o e-mail de teste e outra senha: aparece "E-mail ou senha incorretos", a senha é limpa e a tela continua em `/entrar` |
| AC-10.3 | `/inicio` | Abra `/inicio` numa aba nova, sem ter entrado: a tela vai para `/entrar` |
| AC-10.4 | `/inicio` | Depois de entrar, clique em Sair: volta para `/entrar`. O Voltar do navegador continua em `/entrar`, porque Sair substitui o histórico e o shell volta a checar a sessão |

### Estados
| Estado | URL |
|---|---|
| Entrar, padrão | `/entrar` |
| Entrar, carregando | `/entrar?estado=carregando` (campos e botão desabilitados, "Entrando…") |
| Entrar, erro de serviço | `/entrar?estado=erro` (o Lida não respondeu, com Tentar de novo) |
| Entrar, vazio | Não se aplica: é um formulário, não uma lista |
| Início, padrão | `/inicio?estado=padrao` (ou `/inicio` depois de entrar) |
| Início, carregando | `/inicio?estado=carregando` |
| Início, erro | `/inicio?estado=erro` |
| Início, vazio | Não se aplica à parte: o padrão já é o estado de empresa sem dados (os três primeiros passos) |

Com `?estado=`, o shell mostra a tela como o gestor inicial sem exigir entrada, para a revisão no preview. Sem `?estado=`, a checagem de sessão vale.

### Componentes do DS
`Button`, `Input`, `Label`, `Alert`, `Separator`, `Skeleton`. Novos: `src/components/app-shell.tsx` (shell do app, pedido pela fábrica), `src/components/acesso/` (tela e formulário de entrada, sessão simulada) e `src/components/inicio/tela-inicio.tsx`. Nenhum componente novo do shadcn.

### Mocks
`src/lib/mocks/acesso.ts` — o gestor inicial (Bruno Carvalho), a senha de teste, `autenticarMock` e a data de referência do Início. `src/components/acesso/sessao.ts` — sessão simulada no `sessionStorage`. O /fsf:dev troca os dois pela solução de autenticação pronta (PRD, requisitos não funcionais) e por uma sessão de verdade, checada no servidor.

### Autocrítica visual
Duas rodadas de captura (desktop e celular) de todas as rotas e estados, mais um roteiro para cada AC (`.fsf/capturas/rodada-1` e `rodada-2`); os quatro roteiros confirmaram o texto esperado.

- G9 — `/entrar` no celular — a grade de duas linhas esticava o painel do nome até a metade da tela e empurrava o formulário para baixo → no celular virou coluna, com o painel na altura do conteúdo.
- Hierarquia — `/inicio?estado=erro` — o link Tentar de novo dentro do `AlertDescription` herdava o sublinhado do alerta e perdia o contorno → saiu de dentro do alerta e virou um botão `outline` abaixo dele. Corrigido depois da rodada 2 e conferido só no build e no código, sem nova captura (limite de duas rodadas).
- G8 — `/inicio` — a tela não tem botão de ação principal: o primeiro passo, Convidar o time, aparece marcado como "Próximo passo" e vira botão quando a story #11 existir. Mantido de propósito, para não ter botão que não leva a lugar nenhum.
- G6, G7 — `/inicio` — sem hero de boas-vindas e sem cartões de KPI: os primeiros passos são uma lista numerada (números em mono, como o DS pede), separada por linhas.
- G14, G17 — mensagens dizem o que houve e o que fazer ("E-mail ou senha incorretos. Confira os dois campos e tente de novo."), sem "Ops!" nem "Bem-vindo de volta!".
- G1–G5, G10–G13, G15, G16 — não aparecem.

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
