---
issue: 21
epic: 7
slug: timer-iniciar-parar
status: backlog
---

# #21 — Iniciar e parar o timer

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** iniciar e parar um timer num projeto, **para** registrar as horas enquanto trabalho, sem fazer conta depois.

### Contexto

CAP-4: só um timer rodando por profissional por vez. Ao parar, o timer vira um apontamento com a duração medida.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-21.1 — Inicia o timer

```gherkin
Cenário: Inicia o timer
  Dado que estou alocada no projeto Portal
  Quando inicio o timer no Portal
  Então vejo o tempo correndo a partir de 00:00:00
```

#### AC-21.2 — Para o timer e gera apontamento

```gherkin
Cenário: Para o timer e gera apontamento
  Dado que o timer está rodando no Portal há 45 minutos
  Quando paro o timer e informo a descrição Ajuste no layout
  Então um apontamento de 0h45 aparece na minha lista de hoje
```

#### AC-21.3 — Só um timer por vez

```gherkin
Cenário: Só um timer por vez
  Dado que o timer está rodando no Portal
  Quando tento iniciar um timer em outro projeto
  Então vejo o aviso de que já há um timer rodando no Portal
  E o timer do Portal continua rodando
```

#### AC-21.4 — Timer continua após recarregar

```gherkin
Cenário: Timer continua após recarregar
  Dado que o timer está rodando no Portal
  Quando recarrego a página
  Então o timer continua mostrando o tempo desde o início
```

### Fora de escopo

- Pausar e retomar o mesmo timer
- Lembrete de timer esquecido ligado

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
