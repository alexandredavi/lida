---
issue: 18
epic: 6
slug: definir-valor-hora
status: backlog
---

# #18 — Definir valor pago e cobrado

> Épico: #6 Valor hora por profissional e projeto · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** definir o valor hora pago e o valor hora cobrado de um profissional num projeto, **para** que o Lida calcule pagamento e cobrança sem planilha.

### Contexto

CAP-3: valores em reais com centavos, cada um com data de início. Só gestores veem e definem valores.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-18.1 — Define os dois valores

```gherkin
Cenário: Define os dois valores
  Dado que Ana está alocada no projeto Portal
  Quando defino para Ana no Portal o valor pago de R$ 80,00 e o valor cobrado de R$ 150,00 a partir de 01/12/2026
  Então vejo os dois valores vigentes desde 01/12/2026
```

#### AC-18.2 — Valor inválido

```gherkin
Cenário: Valor inválido
  Dado que estou definindo o valor hora de Ana no Portal
  Quando informo o valor pago de R$ 0,00
  Então vejo a mensagem de que o valor precisa ser maior que zero
```

#### AC-18.3 — Sem valor definido

```gherkin
Cenário: Sem valor definido
  Dado que Ana está alocada no Portal sem valores definidos
  Quando abro as pessoas do projeto Portal
  Então vejo Ana marcada como sem valor hora
```

#### AC-18.4 — Profissional não vê valores

```gherkin
Cenário: Profissional não vê valores
  Dado que entrei como profissional
  Quando abro o projeto Portal
  Então não vejo valores hora de ninguém
```

### Fora de escopo

- Valor padrão por profissional ou por projeto
- Valor por tipo de atividade

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
