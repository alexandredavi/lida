---
issue: 20
epic: 7
slug: lancar-horas
status: backlog
---

# #20 — Lançar horas manualmente

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** lançar a data, a duração e a descrição do que fiz num projeto, **para** que as minhas horas entrem no fechamento do mês.

### Contexto

CAP-4: todo apontamento tem profissional, projeto, data, duração e descrição. Só projetos em que a pessoa está alocada e ativos aparecem. Apontamento não faturável entra no pagamento e fica fora da cobrança.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-20.1 — Lança horas num projeto

```gherkin
Cenário: Lança horas num projeto
  Dado que estou alocada no projeto Portal
  Quando lanço 2h30 em 02/12/2026 no Portal com a descrição Reunião de kickoff
  Então o apontamento aparece na minha lista de 02/12/2026 com 2h30
```

#### AC-20.2 — Marca como não faturável

```gherkin
Cenário: Marca como não faturável
  Dado que estou lançando horas no Portal
  Quando marco o apontamento como não faturável e salvo
  Então o apontamento aparece com a marca de não faturável
```

#### AC-20.3 — Campos obrigatórios

```gherkin
Cenário: Campos obrigatórios
  Dado que estou lançando horas
  Quando tento salvar sem descrição ou com duração zero
  Então vejo o que falta preencher
  E o apontamento não é salvo
```

#### AC-20.4 — Sem projetos alocados

```gherkin
Cenário: Sem projetos alocados
  Dado que não estou alocada em nenhum projeto ativo
  Quando abro a tela de apontar horas
  Então vejo a mensagem de que preciso ser alocada num projeto pelo gestor
```

### Fora de escopo

- Timer
- Editar ou excluir apontamento
- Apontar por outra pessoa

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
