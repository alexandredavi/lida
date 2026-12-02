---
issue: 12
epic: 4
slug: aceitar-convite
status: backlog
---

# #12 — Aceitar convite e criar conta

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** aceitar o convite e criar a minha senha, **para** começar a usar o Lida.

### Contexto

CAP-1: o convite leva a uma tela de criação de conta. O convite vale uma vez e expira em 7 dias.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-12.1 — Aceita convite válido

```gherkin
Cenário: Aceita convite válido
  Dado que recebi um convite válido do Lida
  Quando abro o link do convite e crio a minha senha
  Então entro no Lida
  E apareço como ativo na lista do time
```

#### AC-12.2 — Convite expirado ou já usado

```gherkin
Cenário: Convite expirado ou já usado
  Dado que o meu convite expirou
  Quando abro o link do convite
  Então vejo a mensagem de que o convite não vale mais
  E vejo a orientação de pedir um novo convite ao gestor
```

#### AC-12.3 — Senha fraca

```gherkin
Cenário: Senha fraca
  Dado que abri um convite válido
  Quando tento criar uma senha com menos de 8 caracteres
  Então vejo a mensagem com a regra de senha
  E a conta não é criada
```

### Fora de escopo

- Completar perfil com foto ou dados extras

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
