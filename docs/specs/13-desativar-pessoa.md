---
issue: 13
epic: 4
slug: desativar-pessoa
status: backlog
---

# #13 — Desativar e reativar uma pessoa

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** desativar quem saiu do time e reativar quando precisar, **para** que só quem trabalha hoje acesse o Lida, sem perder o histórico.

### Contexto

CAP-1: pessoa desativada não entra e não aparece para novos apontamentos, mas o histórico é mantido.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-13.1 — Pessoa desativada não entra

```gherkin
Cenário: Pessoa desativada não entra
  Dado que Ana está ativa no time
  Quando desativo Ana
  Então Ana aparece como inativa na lista do time
  E ao tentar entrar Ana vê a mensagem de que o acesso foi desativado
```

#### AC-13.2 — Reativa uma pessoa

```gherkin
Cenário: Reativa uma pessoa
  Dado que Ana está inativa
  Quando reativo Ana
  Então Ana consegue entrar no Lida de novo
```

#### AC-13.3 — Gestor não se desativa

```gherkin
Cenário: Gestor não se desativa
  Dado que sou o único gestor ativo
  Quando abro as opções da minha própria pessoa no time
  Então não vejo a opção de desativar
```

### Fora de escopo

- Excluir a pessoa definitivamente

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
