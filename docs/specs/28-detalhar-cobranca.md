---
issue: 28
epic: 9
slug: detalhar-cobranca
status: backlog
---

# #28 — Detalhar os apontamentos da cobrança

> Épico: #9 Cobrança por cliente · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** ver cada apontamento faturável da cobrança com data, profissional, duração e descrição, **para** comprovar ao cliente as horas cobradas.

### Contexto

CAP-6: a cobrança serve de comprovação para o cliente; o detalhe mostra a descrição de cada apontamento, sem o valor pago.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-28.1 — Lista os apontamentos

```gherkin
Cenário: Lista os apontamentos
  Dado que abri a cobrança da Acme de dezembro de 2026
  Quando abro o detalhe do projeto Portal
  Então vejo cada apontamento faturável com data, profissional, duração e descrição
  E a soma das durações é igual às horas do Portal na cobrança
```

#### AC-28.2 — Detalhe sem não faturáveis

```gherkin
Cenário: Detalhe sem não faturáveis
  Dado que Ana apontou 2h não faturáveis no Portal em dezembro de 2026
  Quando abro o detalhe do Portal na cobrança da Acme
  Então esse apontamento não aparece no detalhe
```

### Fora de escopo

- Exportar o detalhe em PDF ou planilha

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
