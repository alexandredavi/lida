---
issue: 11
epic: 4
slug: convidar-pessoa
status: backlog
---

# #11 — Convidar uma pessoa

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** convidar uma pessoa por e-mail, escolhendo se ela é gestor ou profissional, **para** que a equipe use o Lida sem cadastro aberto.

### Contexto

CAP-1: só entra quem foi convidado por um gestor. O convite define o papel. Só gestores convidam.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-11.1 — Convida um profissional

```gherkin
Cenário: Convida um profissional
  Dado que sou gestor
  Quando convido ana@empresa.com como profissional
  Então Ana aparece na lista do time com o status Convite pendente
  E um e-mail de convite é enviado para ana@empresa.com
```

#### AC-11.2 — E-mail já cadastrado

```gherkin
Cenário: E-mail já cadastrado
  Dado que ana@empresa.com já faz parte do time
  Quando convido ana@empresa.com de novo
  Então vejo a mensagem de que esse e-mail já está no time
  E nenhum convite novo é enviado
```

#### AC-11.3 — Profissional não convida

```gherkin
Cenário: Profissional não convida
  Dado que entrei como profissional
  Quando abro a área do time
  Então não vejo a opção de convidar pessoas
```

#### AC-11.4 — Time só com o gestor

```gherkin
Cenário: Time só com o gestor
  Dado que sou o único membro do time
  Quando abro a área do time
  Então vejo só o meu nome
  E vejo um convite para chamar a primeira pessoa
```

### Fora de escopo

- Reenviar ou cancelar convite
- Alterar o papel depois do convite

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
