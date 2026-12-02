---
issue: 25
epic: 8
slug: reabrir-mes
status: backlog
---

# #25 — Reabrir o mês

> Épico: #8 Fechamento de pagamento · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** reabrir um mês fechado, **para** corrigir um erro encontrado depois do fechamento.

### Contexto

CAP-5: só um gestor reabre. Ao reabrir, os valores voltam a ser calculados e os profissionais podem voltar a editar.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-25.1 — Reabre o mês

```gherkin
Cenário: Reabre o mês
  Dado que dezembro de 2026 está fechado
  Quando reabro dezembro de 2026 e confirmo
  Então dezembro de 2026 aparece como aberto
  E Ana consegue editar apontamentos de dezembro de 2026
```

#### AC-25.2 — Profissional não reabre

```gherkin
Cenário: Profissional não reabre
  Dado que entrei como profissional
  Quando vejo um mês fechado
  Então não vejo a opção de reabrir
```

### Fora de escopo

- Histórico de reaberturas
- Aviso aos profissionais

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
