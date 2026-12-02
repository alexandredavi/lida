---
issue: 27
epic: 9
slug: ver-cobranca-cliente
status: backlog
---

# #27 — Ver a cobrança de um cliente

> Épico: #9 Cobrança por cliente · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** ver as horas faturáveis e o valor a cobrar de um cliente no mês, por projeto e por profissional, **para** faturar o cliente sem planilha.

### Contexto

CAP-6: valor a cobrar = soma de horas faturáveis × valor cobrado vigente na data. Não faturáveis ficam fora. O valor pago aos profissionais nunca aparece aqui.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-27.1 — Calcula o valor a cobrar

```gherkin
Cenário: Calcula o valor a cobrar
  Dado que Ana apontou 10h faturáveis no Portal da Acme em dezembro de 2026
  E o valor cobrado de Ana no Portal é R$ 150,00
  Quando abro a cobrança da Acme de dezembro de 2026
  Então vejo o Portal com Ana em 10h e R$ 1.500,00
  E vejo o total a cobrar da Acme de R$ 1.500,00
```

#### AC-27.2 — Não faturável fica fora

```gherkin
Cenário: Não faturável fica fora
  Dado que Ana também apontou 2h não faturáveis no Portal em dezembro de 2026
  Quando abro a cobrança da Acme de dezembro de 2026
  Então as 2h não faturáveis não aparecem na cobrança
```

#### AC-27.3 — Valor pago não aparece

```gherkin
Cenário: Valor pago não aparece
  Dado que abri a cobrança da Acme
  Quando vejo os valores
  Então não vejo o valor pago aos profissionais
```

#### AC-27.4 — Cliente sem horas no mês

```gherkin
Cenário: Cliente sem horas no mês
  Dado que ninguém apontou horas para a Acme em janeiro de 2027
  Quando abro a cobrança da Acme de janeiro de 2027
  Então vejo a mensagem de que não há horas faturáveis nesse mês
```

### Fora de escopo

- Detalhe por apontamento
- Exportar a cobrança

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
