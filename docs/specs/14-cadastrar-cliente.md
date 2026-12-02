---
issue: 14
epic: 5
slug: cadastrar-cliente
status: backlog
---

# #14 — Cadastrar cliente

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** cadastrar os clientes da empresa, **para** organizar projetos e cobranças por cliente.

### Contexto

CAP-2: cliente é a raiz de projetos e da cobrança (CAP-6). Só gestores cadastram.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-14.1 — Cadastra um cliente

```gherkin
Cenário: Cadastra um cliente
  Dado que sou gestor
  Quando cadastro o cliente Acme
  Então Acme aparece na lista de clientes
```

#### AC-14.2 — Nome repetido

```gherkin
Cenário: Nome repetido
  Dado que o cliente Acme já existe
  Quando tento cadastrar outro cliente chamado Acme
  Então vejo a mensagem de que já existe um cliente com esse nome
```

#### AC-14.3 — Nenhum cliente

```gherkin
Cenário: Nenhum cliente
  Dado que não há clientes cadastrados
  Quando abro a lista de clientes
  Então vejo a mensagem de que ainda não há clientes
  E vejo a opção de cadastrar o primeiro
```

### Fora de escopo

- Dados fiscais do cliente (CNPJ, endereço)
- Arquivar cliente

## Design

<!-- Preenchido por /fsf:prototipo: telas, estados (vazio, carregando, erro), componentes do DS usados, link do preview. -->

_Pendente._

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
