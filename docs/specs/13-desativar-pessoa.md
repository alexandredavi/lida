---
issue: 13
epic: 4
slug: desativar-pessoa
status: design
---

# #13 — Desativar e reativar uma pessoa

> Épico: #4 Time e acesso · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** desativar quem saiu do time e reativar quando precisar, **para** que só quem trabalha hoje acesse o Lida, sem perder o histórico.

### Contexto

CAP-1: pessoa desativada não entra e não aparece para novos apontamentos, mas o histórico é mantido.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-13.1 — Pessoa desativada não entra

```gherkin
Cenário: Pessoa desativada não entra
  Dado que Ana está ativa no time
  Quando desativo Ana
  Então Ana aparece como inativa na lista do time
  E ao tentar entrar Ana vê a mensagem de que o acesso foi desativado
```

#### AC-13.2 — Reativa uma pessoa

```gherkin
Cenário: Reativa uma pessoa
  Dado que Ana está inativa
  Quando reativo Ana
  Então Ana consegue entrar no Lida de novo
```

#### AC-13.3 — Gestor não se desativa

```gherkin
Cenário: Gestor não se desativa
  Dado que sou o único gestor ativo
  Quando abro as opções da minha própria pessoa no time
  Então não vejo a opção de desativar
```

### Fora de escopo

- Excluir a pessoa definitivamente

## Design

### Rotas
- `/time?estado=padrao`: o Time da #11 com uma coluna de ações. Cada linha de pessoa, menos a sua e as de convite pendente, tem um menu ("Ações de <nome>") com **Desativar acesso** para quem está ativo e **Reativar acesso** para quem está inativo. Desativar pede confirmação num `Dialog`; reativar é direto. Depois de cada ação, uma linha de status diz o que aconteceu. Quem está inativo fica na mesma lista, com o nome em cinza, o selo **Inativo** e a data ("desde 14/10"), e o resumo do topo conta "· 1 inativa". Simulação em memória, sem tocar no banco. Sem `?estado=`, a página segue real, intacta.
- `/entrar?estado=desativado`: a tela de entrar como fica depois de Ana, desativada, tentar entrar: o aviso "Acesso desativado", com o e-mail dela no campo. O `?estado=` é lido no navegador, e a página continua estática. Um `Suspense` em volta do formulário quebrou o AC-10.1 e o AC-12.3: o campo era trocado enquanto o teste digitava.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-13.1 | `/time?estado=padrao` → `/entrar?estado=desativado` | No menu de Ana Beatriz Lopes (⋯), clique em Desativar acesso e confirme no diálogo. Ana passa a Inativo, com a data de hoje, e o topo conta "2 inativas". Em `/entrar?estado=desativado` aparece o que Ana vê ao tentar entrar: "Acesso desativado". |
| AC-13.2 | `/time?estado=inativa` | Ana já começa inativa. No menu dela, clique em Reativar acesso: ela volta a Ativo e a linha de status diz "Já dá para entrar com a mesma senha". |
| AC-13.3 | `/time?estado=padrao` | A linha "Bruno Carvalho (você)", o único gestor, não tem menu de ações: não há como desativar o próprio acesso. |

**Sem login no protótipo.** Fora da produção (no preview da Vercel e no app local), uma tela interna aberta com `?estado=` abre sem sessão. O cabeçalho mostra a pessoa simulada (Bruno Carvalho, gestor). Funciona assim:
- o `src/proxy.ts` deixa a requisição passar e a marca com um cabeçalho interno, apagando qualquer cópia que tenha vindo do navegador;
- o `src/app/(app)/layout.tsx` usa a pessoa de `src/lib/prototipo.ts`, sem ler a sessão nem o banco.

O que continua igual:
- sem `?estado=`, e sempre em produção (`VERCEL_ENV=production`), o login é obrigatório;
- server actions chamadas da simulação, como Enviar convite, continuam exigindo sessão.

Isto vale para todas as stories daqui em diante e não é apagado pelo /fsf:dev.

Com login (o seu usuário no preview), o cabeçalho mostra você, e a lista mostra o time do mock com Bruno Carvalho como "você".

### Estados
| Estado | URL |
|---|---|
| Padrão (Ana ativa) | `/time?estado=padrao` |
| Ana inativa | `/time?estado=inativa` |
| Carregando | `/time?estado=carregando` |
| Erro | `/time?estado=erro`: a ação falha. Desativar mostra no diálogo "Não foi possível desativar agora", com "Tentar de novo"; reativar mostra o aviso em vermelho acima da lista. A falha ao carregar a página é o `error.tsx` real da #11. |
| Acesso desativado | `/entrar?estado=desativado` |
| Vazio | Não se aplica: o Time sempre tem pelo menos o gestor que está vendo a tela. O "time só com você" é o estado real da #11 (AC-11.4). |

### Componentes do DS
`DropdownMenu` (as ações de cada linha, como o README do DS manda para ações secundárias de uma linha), `Dialog` (a confirmação de desativar), `Button` (`ghost` no gatilho do menu, `destructive` na confirmação, `outline` no Cancelar), `Badge` (`secondary` para Inativo), `Alert` (destrutivo na falha), `Table`, `Skeleton`. Reaproveita a `TelaTime` da #11 com uma prop `simulacao`.
Novos: nenhum.

### Mocks
`src/lib/mocks/time.ts` simula o time do Estúdio Paineira: Bruno Carvalho (gestor, você), Ana Beatriz Lopes, Renata Okabe e Laís Fontoura ativas, o convite pendente de Tiago Ramos e Caio Mendes inativo desde 14/10. Também tem uma variação com Ana inativa desde 28/11. O `SituacaoMembro` ganhou `"inativo"` e o `Membro` ganhou `desativadoEm`, em `src/lib/types/time.ts`.

O /fsf:dev troca o mock por dados reais e apaga quatro coisas:
- o mock em `src/lib/mocks/time.ts`;
- o `?estado=` de `src/app/(app)/time/page.tsx`;
- a prop `simulacao` da `TelaTime`, que vira server actions de desativar e reativar;
- a leitura de `?estado=desativado` no `form-entrar.tsx`.

O `listarTime` passa a devolver também as pessoas inativas, com a data da desativação. A action `entrar` passa a devolver um motivo `desativado`.

**Para a spec técnica decidir:** hoje a action `entrar` responde "E-mail ou senha incorretos" para quem está inativo, para não revelar quem tem conta (#10). O AC-13.1 pede a mensagem de acesso desativado. A proposta do protótipo é mostrar "Acesso desativado" só depois de a senha conferir. Assim, quem não sabe a senha continua sem descobrir se a conta existe.

### Autocrítica visual
O `/entrar` foi capturado pelo `capturas.mjs` (`.fsf/capturas/13-rodada-1`). As rodadas 1 e 2 do `/time` foram conferidas no navegador do app, com login do gestor de teste. Com o modo protótipo sem login, a rodada 3 (`.fsf/capturas/13-rodada-3`) passou pelo `capturas.mjs`: todos os estados e o roteiro de desativar, reativar e da falha, em desktop e celular, sem erro no console. Ela também confirma que o `/time` sem `?estado=` continua levando para a tela de entrar.
- **Preciso, no celular:** o e-mail quebrava no meio da palavra (`break-all`, que já vinha da #11). Com a coluna nova de ações, ficou pior → agora quebra antes do `@` e só quebra o domínio se ele não couber.
- **Sereno:** a linha de status vazia abria um espaço acima da tabela → some quando está vazia (`empty:hidden`).
- **Direto:** uma ação principal por tela continua sendo Enviar convite. Desativar e reativar ficam no menu da linha, e a confirmação destrutiva só aparece no diálogo.
- **G3, sugestão de revisão do DS:** o fundo do `Dialog` do shadcn tem `backdrop-blur`. Ficou como está, porque é o componente do DS aprovado e o protótipo não diverge dele.
- G1, G2, G4 a G17 não aparecem: sem card novo, sem KPI e com textos que dizem o fato e o próximo passo.

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
