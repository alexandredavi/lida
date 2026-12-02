---
issue: 15
epic: 5
slug: cadastrar-projeto
status: backlog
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

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
