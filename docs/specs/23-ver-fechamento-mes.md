---
issue: 23
epic: 8
slug: ver-fechamento-mes
status: backlog
---

# #23 — Ver quanto pagar no mês

> Épico: #8 Fechamento de pagamento · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** ver, para cada profissional, as horas por projeto, o valor pago aplicado e o total a pagar no mês, **para** pagar a equipe sem montar planilha.

### Contexto

CAP-5: total a pagar = soma de horas × valor pago vigente na data de cada apontamento, incluindo horas não faturáveis. Apontamentos sem valor vigente aparecem como pendência, nunca calculados com zero.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-23.1 — Calcula o total a pagar

```gherkin
Cenário: Calcula o total a pagar
  Dado que Ana apontou 10h no Portal em dezembro de 2026
  E o valor pago de Ana no Portal é R$ 80,00 desde 01/12/2026
  Quando abro o fechamento de dezembro de 2026
  Então vejo Ana com 10h no Portal a R$ 80,00
  E vejo o total a pagar de Ana de R$ 800,00
```

#### AC-23.2 — Horas não faturáveis entram no pagamento

```gherkin
Cenário: Horas não faturáveis entram no pagamento
  Dado que Ana apontou 2h não faturáveis no Portal em dezembro de 2026
  Quando abro o fechamento de dezembro de 2026
  Então as 2h não faturáveis entram no total a pagar de Ana
```

#### AC-23.3 — Pendência sem valor

```gherkin
Cenário: Pendência sem valor
  Dado que Bia apontou horas no Portal sem valor pago vigente
  Quando abro o fechamento do mês
  Então vejo as horas de Bia no Portal destacadas como pendência sem valor
  E o total de Bia não inclui essas horas
```

#### AC-23.4 — Mês sem apontamentos

```gherkin
Cenário: Mês sem apontamentos
  Dado que ninguém apontou horas em janeiro de 2027
  Quando abro o fechamento de janeiro de 2027
  Então vejo a mensagem de que não há horas apontadas nesse mês
```

### Fora de escopo

- Fechar o período
- Exportar o fechamento

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
