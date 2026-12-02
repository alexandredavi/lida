---
issue: 19
epic: 6
slug: reajustar-valor-hora
status: backlog
---

# #19 — Reajustar valor a partir de uma data

> Épico: #6 Valor hora por profissional e projeto · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** registrar um novo valor hora a partir de uma data, **para** que reajustes não mudem os meses passados.

### Contexto

CAP-3: um novo valor vale a partir da sua data; não pode haver dois valores do mesmo tipo vigentes na mesma data para o mesmo profissional e projeto.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-19.1 — Registra reajuste

```gherkin
Cenário: Registra reajuste
  Dado que Ana tem valor pago de R$ 80,00 no Portal desde 01/12/2026
  Quando registro valor pago de R$ 90,00 a partir de 01/02/2027
  Então o histórico mostra R$ 80,00 de 01/12/2026 a 31/01/2027
  E mostra R$ 90,00 a partir de 01/02/2027
```

#### AC-19.2 — Mesma data em conflito

```gherkin
Cenário: Mesma data em conflito
  Dado que Ana tem valor pago no Portal a partir de 01/02/2027
  Quando tento registrar outro valor pago para Ana no Portal a partir de 01/02/2027
  Então vejo a mensagem de que já existe valor pago vigente nessa data
```

### Fora de escopo

- Reajuste em lote para vários profissionais

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
