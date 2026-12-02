---
issue: 10
epic: 4
slug: entrar-no-lida
status: backlog
---

# #10 — Entrar no Lida

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** entrar no Lida com o meu e-mail e a minha senha, **para** que só pessoas autorizadas vejam os dados da empresa.

### Contexto

Porta de entrada do esqueleto que anda. O Lida tem login próprio (PRD, requisitos não funcionais), feito com uma solução de autenticação pronta. O primeiro gestor já existe, criado na instalação do sistema; não há cadastro aberto.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-10.1 — Entra com credenciais válidas

```gherkin
Cenário: Entra com credenciais válidas
  Dado que sou o gestor Bruno com conta ativa no Lida
  Quando entro com o meu e-mail e a minha senha
  Então vejo a página inicial do Lida
  E vejo o meu nome no topo da página
```

#### AC-10.2 — Credenciais inválidas não entram

```gherkin
Cenário: Credenciais inválidas não entram
  Dado que estou na tela de entrada
  Quando informo uma senha errada
  Então vejo a mensagem de que e-mail ou senha estão incorretos
  E continuo na tela de entrada
```

#### AC-10.3 — Página interna exige entrada

```gherkin
Cenário: Página interna exige entrada
  Dado que não entrei no Lida
  Quando abro o endereço de uma página interna
  Então sou levado para a tela de entrada
```

#### AC-10.4 — Sai do Lida

```gherkin
Cenário: Sai do Lida
  Dado que entrei no Lida
  Quando escolho sair
  Então volto para a tela de entrada
  E ao voltar para a página anterior continuo na tela de entrada
```

### Fora de escopo

- Recuperar senha esquecida
- Entrar com conta Google ou Microsoft
- Convidar outras pessoas

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
