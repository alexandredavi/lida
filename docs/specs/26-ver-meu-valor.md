---
issue: 26
epic: 8
slug: ver-meu-valor
status: backlog
---

# #26 — Ver o meu valor do mês

> Épico: #8 Fechamento de pagamento · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** ver as minhas horas e o meu total a receber no mês, **para** saber quanto vou receber sem perguntar ao financeiro.

### Contexto

CAP-5: o profissional vê o próprio total do período, aberto ou fechado, e nunca valores de outras pessoas.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-26.1 — Vê o próprio total

```gherkin
Cenário: Vê o próprio total
  Dado que sou Ana e apontei 10h no Portal em dezembro de 2026 a R$ 80,00
  Quando abro o meu resumo de dezembro de 2026
  Então vejo 10h e o total a receber de R$ 800,00
```

#### AC-26.2 — Não vê valores de outros

```gherkin
Cenário: Não vê valores de outros
  Dado que sou Ana
  Quando abro o meu resumo do mês
  Então não vejo horas nem valores de outras pessoas
```

#### AC-26.3 — Mês sem horas

```gherkin
Cenário: Mês sem horas
  Dado que sou Ana e não apontei horas em janeiro de 2027
  Quando abro o meu resumo de janeiro de 2027
  Então vejo a mensagem de que não há horas nesse mês
```

### Fora de escopo

- Ver valor cobrado do cliente
- Comprovante de pagamento

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
