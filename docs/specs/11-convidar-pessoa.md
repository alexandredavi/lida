---
issue: 11
epic: 4
slug: convidar-pessoa
status: design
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

### Rotas

- `/time` — nova, no menu do app (Início · Time). A lista do time (nome, e-mail, papel e situação: Ativo ou Convite pendente, com a data do envio) e, só para gestor, o formulário "Convidar pessoa" (nome, e-mail e papel). A ação principal é "Enviar convite".

### Como ver cada critério

| AC | Onde | Como |
|---|---|---|
| AC-11.1 | `/time?estado=padrao` | Preencha Nome (Ana Beatriz Lopes), E-mail `ana@empresa.com` e deixe Papel em Profissional. Clique em Enviar convite: Ana entra na lista com o selo "Convite pendente" e "enviado em 02/12", e o formulário mostra "Convite enviado para ana@empresa.com." (o e-mail é simulado) |
| AC-11.2 | `/time?estado=padrao` | Convide `caio.mendes@estudiopaineira.com.br` (já ativo): o campo E-mail fica em erro com "… já está no time. Nenhum convite foi enviado." e a lista não muda. Com `rafael.tavares.sa@gmail.com` (convite pendente), a mensagem é "… já tem um convite pendente. Nenhum convite novo foi enviado." |
| AC-11.3 | `/time?como=profissional` | A tela aparece como Larissa Nogueira (profissional): só a lista, sem o formulário, e a linha "Para chamar alguém para o time, fale com um gestor." |
| AC-11.4 | `/time?estado=vazio` | A lista tem só Bruno Carvalho (você); o formulário vira "Convide a primeira pessoa" e, abaixo da lista, "Por enquanto, o time é só você. Convide a primeira pessoa…" |

### Estados

| Estado | URL |
|---|---|
| Padrão (gestor, time com 4 ativos e 1 convite pendente) | `/time?estado=padrao` |
| Vazio (só o gestor) | `/time?estado=vazio` |
| Carregando | `/time?estado=carregando` |
| Erro | `/time?estado=erro` |
| Visão do profissional | `/time?como=profissional` (combina com `estado`) |

Sem `?estado=` nem `?como=`, a tela segue a sessão simulada da story #10 (entrar como o gestor inicial) e começa com o time do mock.

### Componentes do DS

`Table` (lista do time), `Badge` outline (Convite pendente), `Card` (o formulário de convite é uma unidade), `Input`, `Label`, `Select` (papel, com uma linha que explica o que cada papel faz), `Button` (uma ação principal: Enviar convite), `Skeleton`, `Alert` destructive. Novos: nenhum.

O `AppShell` ganhou o item "Time" na navegação, o parâmetro `?como=profissional` e o hook `usePessoaAtual()`, que entrega à página quem está usando o Lida (é por ele que o formulário some para o profissional).

### Mocks

`src/lib/mocks/time.ts` — o time do Estúdio Paineira (2 gestores, 2 profissionais ativos e 1 convite pendente), o time só com o gestor, a profissional da revisão (`PROFISSIONAL_PROTOTIPO`) e `convidarMock`, que normaliza o e-mail (minúsculas, sem espaços), recusa e-mail já ativo ou com convite pendente e devolve o convite novo com a data de hoje. Nada é gravado nem enviado: a lista vive no estado da página. Tipos em `src/lib/types/time.ts`. O /fsf:dev troca pela tabela de pessoas e convites, pelo envio real do e-mail e pela checagem do papel no servidor (o formulário escondido não basta para AC-11.3).

Decisões para a spec técnica:

- O convite pede o **nome**, além do e-mail e do papel: a story #12 só cria a senha, então o nome que aparece na lista (AC-11.1, "Ana aparece") precisa vir do convite.
- E-mail com **convite pendente** também é recusado, com mensagem própria: reenviar convite está fora do escopo desta story.
- O texto "O link vale 7 dias" vem do contexto da story #12.
- A sessão desta tela ainda é a simulada da #10 (`sessionStorage`). Quando o /fsf:dev da #10 trocar a sessão, `usePessoaAtual()` passa a ler a pessoa real e `?como=profissional` some junto com os outros mocks.

### Autocrítica visual

Capturas em desktop e celular (Chrome), em duas rodadas, incluindo os roteiros de convite enviado e de e-mail já no time.

- Preciso — no celular, a coluna Papel espremia a coluna Pessoa e os e-mails quebravam a cada poucas letras → a coluna Papel some abaixo de `sm` e o papel aparece sob o nome. E-mails longos ainda quebram em duas linhas no celular, sem cortar.
- Direto — uma ação principal por tela (Enviar convite, o único botão em primária); no celular o formulário vem antes da lista, no desktop fica à direita.
- G4 — Card só no formulário de convite; a lista é uma tabela, não uma grade de cards por pessoa.
- G7 — o cabeçalho conta "4 pessoas ativas · 1 convite pendente" em texto, sem cards de KPI.
- G1, G2, G3, G5, G6, G12, G13, G15, G16, G17 — não aparecem. Os nomes e e-mails do mock são variados e plausíveis (domínio do estúdio e um freelancer com Gmail).

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
