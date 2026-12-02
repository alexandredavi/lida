---
issue: 16
epic: 5
slug: alocar-profissionais
status: backlog
---

# #16 — Alocar profissionais no projeto

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** escolher quais profissionais atuam em cada projeto, **para** que cada pessoa só aponte horas onde trabalha.

### Contexto

CAP-2: profissional só aponta horas nos projetos em que está alocado. Só pessoas ativas podem ser alocadas.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-16.1 — Aloca profissional

```gherkin
Cenário: Aloca profissional
  Dado que Ana é profissional ativa e o projeto Portal existe
  Quando aloco Ana no projeto Portal
  Então Ana aparece entre as pessoas do projeto Portal
```

#### AC-16.2 — Remove alocação

```gherkin
Cenário: Remove alocação
  Dado que Ana está alocada no projeto Portal
  Quando removo Ana do projeto Portal
  Então Ana não aparece mais entre as pessoas do projeto Portal
```

#### AC-16.3 — Pessoa inativa não é alocada

```gherkin
Cenário: Pessoa inativa não é alocada
  Dado que Ana está inativa
  Quando escolho quem alocar no projeto Portal
  Então Ana não aparece entre as opções
```

### Fora de escopo

- Definir valor hora na alocação (CAP-3)
- Alocação com data de início e fim

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
