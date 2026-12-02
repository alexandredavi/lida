---
issue: 24
epic: 8
slug: fechar-mes
status: backlog
---

# #24 — Fechar o mês

> Épico: #8 Fechamento de pagamento · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** fechar o mês depois de conferir, **para** que os valores pagos não mudem depois.

### Contexto

CAP-5: pendências impedem o fechamento. Um período fechado congela os valores calculados e bloqueia alterações de apontamentos pelos profissionais.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-24.1 — Fecha mês sem pendências

```gherkin
Cenário: Fecha mês sem pendências
  Dado que o fechamento de dezembro de 2026 não tem pendências
  Quando fecho dezembro de 2026
  Então dezembro de 2026 aparece como fechado com a data do fechamento
```

#### AC-24.2 — Pendência impede o fechamento

```gherkin
Cenário: Pendência impede o fechamento
  Dado que o fechamento de dezembro de 2026 tem uma pendência sem valor
  Quando tento fechar dezembro de 2026
  Então vejo a mensagem de que é preciso resolver as pendências antes
  E dezembro de 2026 continua aberto
```

#### AC-24.3 — Mês fechado bloqueia apontamentos

```gherkin
Cenário: Mês fechado bloqueia apontamentos
  Dado que dezembro de 2026 está fechado
  Quando a profissional Ana tenta editar um apontamento de dezembro de 2026
  Então Ana vê a mensagem de que o mês está fechado
  E o apontamento não muda
```

#### AC-24.4 — Reajuste não altera mês fechado

```gherkin
Cenário: Reajuste não altera mês fechado
  Dado que dezembro de 2026 está fechado com o total de Ana em R$ 800,00
  Quando registro um valor pago novo para Ana a partir de 01/12/2026
  Então o fechamento de dezembro de 2026 continua com o total de Ana em R$ 800,00
```

### Fora de escopo

- Reabrir o mês
- Registrar a data do pagamento efetivo

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
