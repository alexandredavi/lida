---
issue: 12
epic: 4
slug: aceitar-convite
status: design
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

### Rotas
- `/convite/[token]`: a página que o link do e-mail da #11 abre (`${base}/convite/${token}`). Fica fora do grupo `(app)`, sem o shell, porque quem abre ainda não tem conta. Mostra quem convidou, com qual papel e até quando o convite vale, e pede a senha duas vezes. No protótipo, qualquer token abre o mesmo convite do mock.
- `/time?estado=aceito`: o Time visto por quem acabou de aceitar. É uma simulação em cima da tela real da #11, sem tocar no banco.
- `src/proxy.ts`: `convite/` entrou nas exceções do matcher. Sem isso, quem não tem sessão era mandado para `/entrar` antes de ver o convite.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-12.1 | `/convite/qualquer-token` → `/time?estado=aceito` | Digite a mesma senha, com 8 caracteres ou mais, nos dois campos e clique em Criar senha e entrar. O protótipo leva ao Time simulado, com Renata Okabe como Ativo e "(você)". No preview, o `/time` exige sessão: entre antes como gestor. Até o /fsf:dev, o cabeçalho do shell continua mostrando quem está logado. |
| AC-12.2 | `/convite/qualquer-token?estado=expirado` e `?estado=usado` | Aparece "Este convite não vale mais", o motivo (passou dos 7 dias ou já foi usado) e a orientação "Peça um novo convite ao gestor da sua equipe", com o atalho "Já tenho conta: entrar". |
| AC-12.3 | `/convite/qualquer-token` | Digite uma senha com menos de 8 caracteres e clique em Criar senha e entrar. Aparece "A senha precisa ter pelo menos 8 caracteres." no campo Senha e a tela não sai do lugar. Senhas diferentes nos dois campos mostram "As duas senhas não são iguais. Digite de novo." |

### Estados
| Estado | URL |
|---|---|
| Padrão (convite válido) | `/convite/k7Qm2Rv9` |
| Convite expirado | `/convite/k7Qm2Rv9?estado=expirado` |
| Convite já usado | `/convite/k7Qm2Rv9?estado=usado` |
| Carregando | `/convite/k7Qm2Rv9?estado=carregando` (o servidor conferindo o link) |
| Erro | `/convite/k7Qm2Rv9?estado=erro` (o banco não respondeu: o convite continua valendo, com "Tentar de novo") |
| Vazio | Não se aplica: a página mostra um convite ou diz que ele não vale. Um token que não existe cai na tela de "não vale mais", igual ao expirado, para não revelar se um link já existiu. |
| Depois do aceite | `/time?estado=aceito` (simulação, exige estar logado) |

### Componentes do DS
`Button` (a ação principal "Criar senha e entrar"; `secondary` no atalho para entrar), `Input`, `Label`, `Alert` (destrutivo no erro de serviço), `Skeleton`. Reaproveita a `TelaTime` da #11 na simulação.
Novos: `src/components/acesso/moldura-acesso.tsx`, a moldura de duas colunas que já existia dentro de `tela-entrar.tsx` e foi extraída para servir também ao convite. É o mesmo layout, sem mudança visual no `/entrar`; os testes AC-10.1 a AC-10.4 passam.

### Mocks
`src/lib/mocks/convite.ts` simula três coisas: o convite aberto (Renata Okabe, profissional, convidada por Bruno Carvalho, válido até 11/12), a pessoa que aceitou e o time depois do aceite, com Renata ativa, Laís ativa e um convite pendente de Tiago. Os tipos ficam em `src/lib/types/convite.ts`.
O /fsf:dev troca o mock por dados reais e apaga quatro coisas:
- o mock em `src/lib/mocks/convite.ts`;
- o `?estado=` de `/convite/[token]`;
- a simulação `estado === "aceito"` em `src/app/(app)/time/page.tsx`;
- o `router.push` do `form-aceitar-convite.tsx`. No lugar dele entra uma server action que confere o token, cria a conta, entra e vai para `/inicio`.

### Autocrítica visual
Capturas em `.fsf/capturas/rodada-1` e `rodada-2`, desktop e celular, com roteiro para senha fraca e senhas diferentes.
- **Preciso:** o e-mail do convite quebrava no meio da palavra (`break-all`) → foi para uma linha própria e quebra só se não couber.
- **Direto:** na tela de convite inválido, o atalho "Já tenho conta: entrar" em `outline` parecia texto solto no fundo claro → virou `secondary`.
- **Carregando:** o `Skeleton` na faixa lateral sumia no fundo `muted` → a faixa mostra o texto padrão do Lida enquanto o convite carrega.
- G1 a G17 não aparecem: nenhum card de enfeite, uma ação principal por tela e os textos dizem o fato e o próximo passo.
- **Sem captura:** o `/time?estado=aceito` exige sessão, e a captura sobe o app sem login. A tela é a `TelaTime` da #11, já revisada; só os dados são do mock.

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
