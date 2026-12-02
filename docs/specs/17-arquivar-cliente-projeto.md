---
issue: 17
epic: 5
slug: arquivar-cliente-projeto
status: backlog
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

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
