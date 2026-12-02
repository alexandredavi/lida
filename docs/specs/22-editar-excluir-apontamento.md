---
issue: 22
epic: 7
slug: editar-excluir-apontamento
status: backlog
---

# #22 — Editar e excluir apontamento

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** corrigir ou excluir um apontamento meu, **para** que o fechamento use as horas certas.

### Contexto

CAP-4: o profissional só altera os próprios apontamentos e só em período aberto (o bloqueio por período fechado é coberto na story de fechar o mês).

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-22.1 — Edita duração

```gherkin
Cenário: Edita duração
  Dado que tenho um apontamento de 2h30 no Portal em 02/12/2026
  Quando altero a duração para 3h00
  Então o apontamento aparece com 3h00
```

#### AC-22.2 — Exclui com confirmação

```gherkin
Cenário: Exclui com confirmação
  Dado que tenho um apontamento no Portal em 02/12/2026
  Quando excluo o apontamento e confirmo
  Então o apontamento some da minha lista
```

#### AC-22.3 — Não altera apontamento de outra pessoa

```gherkin
Cenário: Não altera apontamento de outra pessoa
  Dado que entrei como a profissional Ana
  Quando vejo a lista de apontamentos
  Então vejo só os meus apontamentos
```

### Fora de escopo

- Gestor editar apontamento de outra pessoa
- Histórico de alterações

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
