---
issue: 13
epic: 4
slug: desativar-pessoa
status: spec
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

No preview, o `/time` exige sessão: entre antes como gestor. Até o /fsf:dev, o cabeçalho do shell mostra quem está logado, e a lista mostra o time do mock com Bruno Carvalho como "você".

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
O `/entrar` foi capturado pelo `capturas.mjs` (`.fsf/capturas/13-rodada-1`). O `/time` exige sessão, e o script sobe o app sem login. Por isso foi conferido no navegador do app, com o build local, o banco em memória e o gestor de teste do `playwright.config.ts`, em desktop e celular, nas duas rodadas.
- **Preciso, no celular:** o e-mail quebrava no meio da palavra (`break-all`, que já vinha da #11). Com a coluna nova de ações, ficou pior → agora quebra antes do `@` e só quebra o domínio se ele não couber.
- **Sereno:** a linha de status vazia abria um espaço acima da tabela → some quando está vazia (`empty:hidden`).
- **Direto:** uma ação principal por tela continua sendo Enviar convite. Desativar e reativar ficam no menu da linha, e a confirmação destrutiva só aparece no diálogo.
- **G3, sugestão de revisão do DS:** o fundo do `Dialog` do shadcn tem `backdrop-blur`. Ficou como está, porque é o componente do DS aprovado e o protótipo não diverge dele.
- G1, G2, G4 a G17 não aparecem: sem card novo, sem KPI e com textos que dizem o fato e o próximo passo.

## Técnica

### Visão geral

Desativar e reativar passam a gravar no banco: `user.ativo` (da #10) vira `false` ou `true` e uma coluna nova, `desativado_em`, guarda a data da desativação. A lista do time (`listarTime`) passa a incluir as pessoas inativas, com a data. Desativar também apaga as sessões da pessoa, para ela cair na próxima requisição. A action `entrar` passa a dizer "Acesso desativado" para quem está inativo, mas só depois de a senha conferir. Só gestor ativo desativa ou reativa, e ninguém desativa a si mesmo: isso é conferido na action e no próprio comando SQL do domínio. O protótipo (`?estado=`, `simulacao`, mocks) sai.

### Modelo de dados

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `user` (existente) | `desativadoEm` (`desativado_em`) | timestamptz | **nova**, nullable (migração aditiva); preenchida ao desativar, volta a `null` ao reativar. Pessoa ativa nunca tem data |
| | `ativo` | boolean | existente (#10), sem mudança; é o que `buscarPessoaAtiva` e `buscarPessoaAtivaPorEmail` já conferem |
| `session` (existente) | — | — | Sem coluna nova. As linhas da pessoa desativada são apagadas no mesmo comando que a desativa |
| `convite` (existente) | — | — | Sem mudança |

Migração gerada por `npm run db:generate`: só `ALTER TABLE "user" ADD COLUMN "desativado_em" timestamp with time zone`, nullable, logo aditiva. Pessoas que já existem ficam com `null`.

### Regras de negócio

- `desativarPessoa(db, { id, porId, agora })` em `src/lib/domain/time.ts` — em **um único comando SQL** (sem transação): CTE que faz `UPDATE "user" SET ativo = false, desativado_em = agora WHERE id = :id AND ativo = true AND id <> :porId AND EXISTS (gestor ativo com id :porId) RETURNING id` e, no mesmo comando, `DELETE FROM session WHERE user_id IN (select id from a CTE do update)`. Sem linha devolvida, uma leitura diz o motivo: `{ ok: false, erro: "sem-permissao" }` (quem pede não é gestor ativo), `"proprio"` (id igual a porId), `"nao-encontrada"` (id não existe) ou `"ja-inativa"`. Sucesso: `{ ok: true }`. Como quem desativa é sempre outro gestor ativo, sempre sobra ao menos um gestor ativo (AC-13.1, AC-13.3).
- `reativarPessoa(db, { id, porId })` em `src/lib/domain/time.ts` — um único `UPDATE … SET ativo = true, desativado_em = null WHERE id = :id AND ativo = false AND EXISTS (gestor ativo com id :porId) RETURNING id`. Sem linha: `"sem-permissao"`, `"nao-encontrada"` ou `"ja-ativa"`. Sucesso: `{ ok: true }`. A senha e a conta não mudam: "dá para entrar com a mesma senha" (AC-13.2).
- `listarTime(db, agora)` em `src/lib/domain/time.ts` — passa a devolver também as pessoas inativas (`situacao: "inativo"`, com `desativadoEm` como Date), na mesma ordem das ativas (mais antigas primeiro, ativas e inativas misturadas), seguidas dos convites não expirados (AC-13.1, AC-13.2).
- `buscarContaParaEntrar(db, email)` em `src/lib/domain/acesso.ts` — devolve `{ ativo, senhaHash }` da conta de senha com esse e-mail (normalizado), ativa ou não, ou `null` se não existir ou não tiver conta de senha. Serve só à action `entrar`, que confere a senha de quem está inativo antes de dizer "Acesso desativado" (AC-13.1).
- `buscarPessoaAtivaPorEmail(db, email)` e `buscarPessoaAtiva(db, id)` em `src/lib/domain/acesso.ts` — sem mudança de regra (#10): pessoa inativa não devolve nada, então a sessão que sobrar vale zero (AC-13.1, AC-13.2).
- `verificarSenha` em `src/lib/auth.ts` — confere a senha contra o hash com o mesmo algoritmo da entrada (`contexto.password.verify`); não consulta o banco (AC-13.1).
- A tela: `TelaTime` mostra o menu "Ações de <nome>" só nas linhas de outras pessoas ativas ou inativas (nunca na do próprio gestor nem em convite pendente); a barreira que vale é a do servidor (AC-13.3).

### Contratos

- **Leitura:** `listarTime(db, agora)` → `src/app/(app)/time/page.tsx` (server component em `<Suspense fallback={<TimeCarregando />}>`), que formata `convidadoEm` e `desativadoEm` em dd/mm no fuso `America/Sao_Paulo` com `dataCurta` (`src/lib/formato.ts`) e passa `Membro[]` e a pessoa atual à `TelaTime`. O resumo do topo conta as inativas ("· 1 inativa").
- **Server action** `desativarPessoa(id)` em `src/app/(app)/time/actions.ts`: confere gestor com `obterPessoaAtual()`, chama o domínio e faz `revalidatePath("/time")`. Sucesso → `{ ok: true }`. Falha → `{ ok: false, motivo, erro }` (`ResultadoAcao`). Erros:
  - `sem-permissao`: "Só gestores podem desativar pessoas."
  - `proprio`: "Você não pode desativar o seu próprio acesso."
  - `nao-encontrada`: "Essa pessoa não está mais no time. Atualize a página."
  - `ja-inativa`: "Essa pessoa já está inativa. Atualize a página."
  - `servico`: "Não foi possível desativar agora. Nada foi alterado; tente de novo."
- **Server action** `reativarPessoa(id)` no mesmo arquivo, com o mesmo fluxo. Erros: `sem-permissao` "Só gestores podem reativar pessoas."; `nao-encontrada` e `ja-ativa` ("Essa pessoa já está ativa. Atualize a página."); `servico` "Não foi possível reativar agora. Nada foi alterado; tente de novo."
- **Server action** `entrar(estadoAnterior, formData)` (`src/app/entrar/actions.ts`): ganha o motivo `desativado`; erros: `desativado` "Acesso desativado. Fale com um gestor do seu time para voltar a entrar." (os da #10 não mudam). Fluxo: `buscarContaParaEntrar`; sem conta → `credenciais-invalidas`; conta inativa → confere a senha com `verificarSenha`: certa → `desativado`, errada → `credenciais-invalidas`; conta ativa → segue como hoje (`signInEmail`).
- **Tipos:** `src/lib/types/time.ts` já tem `SituacaoMembro` com `"inativo"` e `Membro.desativadoEm` (dd/mm), do protótipo; ficam. `MembroDoTime` (domínio) ganha `desativadoEm?: Date`. `MotivoEntrar` ganha `"desativado"`.

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `src/lib/mocks/time.ts` (`TIME_SIMULADO`, `TIME_COM_ANA_INATIVA`, `GESTOR_SIMULADO`) | Apagado. A lista vem de `listarTime`; a pessoa, de `obterPessoaAtual()` |
| `?estado=` em `src/app/(app)/time/page.tsx` (`padrao`, `inativa`, `erro`, `carregando`) | Removido, como na #10 e na #11 (brecha de acesso por URL). Fica o `<Suspense>` real |
| Prop `simulacao` e o estado em memória da `TelaTime` | `desativarPessoa` e `reativarPessoa` chamadas pela tela; a lista atualiza pelo `revalidatePath`; "Tentar de novo" do diálogo repete a action; falha de reativar vira o aviso em vermelho acima da lista |
| Leitura de `?estado=desativado` em `src/components/acesso/form-entrar.tsx` | Removida. O aviso "Acesso desativado" vem do resultado da action `entrar` (`motivo: "desativado"`) |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Não se aplica: o Time sempre tem o gestor logado (o "só você" é o estado real da #11) |
| Carregando | `<Suspense fallback={<TimeCarregando />}>` da página; botões do diálogo e do menu ficam desabilitados enquanto a action roda |
| Erro | Leitura: `src/app/(app)/error.tsx` com "Tentar de novo". Action: a mensagem do `ResultadoAcao` no diálogo (desativar) ou no aviso em vermelho acima da lista (reativar); em `/entrar`, o `Alert` da tela com "Acesso desativado…" |

### Plano de testes

| AC | Teste de aceite (`e2e/13-desativar-pessoa.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-13.1 | Gestor entra, abre `/time`, abre "Ações de Larissa Nogueira", clica Desativar acesso e confirma no diálogo; a linha de Larissa `toContainText("Inativo")`. Em contexto novo do navegador, Larissa informa e-mail e senha em `/entrar`; o alerta `toContainText("Acesso desativado")` e a URL continua `/entrar` | A profissional Larissa (ativa) já vem do reset do harness (`LIDA_PROFISSIONAL_*`, padrão da #11); o gestor entra pela tela. Nada de banco no teste | `describe("desativarPessoa")` (marca `ativo=false` e a data, apaga as sessões da pessoa, recusa quem não é gestor ativo, recusa o próprio id, id inexistente e já inativa), `describe("listarTime")` (inclui inativa com `desativadoEm`, na ordem), `describe("buscarContaParaEntrar")` (conta inativa, ativa e e-mail inexistente), `describe("buscarPessoaAtiva")` já cobre a inativa (#10) |
| AC-13.2 | Mesmo começo: desativa Larissa, depois no menu dela clica Reativar acesso; a linha `toContainText("Ativo")` e `not.toContainText("Inativo")`. Em contexto novo, Larissa entra e a URL vira `/inicio` | Pela própria UI: o "Dado" (Larissa inativa) é criado desativando-a no mesmo teste | `describe("reativarPessoa")` (volta `ativo=true`, zera `desativadoEm`, recusa quem não é gestor ativo, id inexistente e já ativa; a senha continua valendo) |
| AC-13.3 | Gestor entra e abre `/time`; a linha "Bruno Carvalho" está visível e `getByRole("button", { name: "Ações de Bruno Carvalho" })` `toHaveCount(0)` | Estado inicial do reset: Bruno é o único gestor (Larissa é profissional) | `describe("desativarPessoa")` (id igual a `porId` dá `proprio` e nada muda; sobra sempre um gestor ativo) |

Os casos "senha errada de conta inativa não revela o estado" e a falha de serviço são de unidade (`buscarContaParaEntrar` e `verificarSenha`, em `src/lib/auth.test.ts` se o dev preferir testar a verificação) e não têm AC próprio.

### Decisões e riscos

- Coluna `desativado_em` nullable em `user`, em vez de uma tabela de histórico (escolha do Mr. Whiz) — a tela só precisa de "desde dd/mm" e a migração é aditiva; alternativa: tabela `desativacao` com quem, quando e quantas vezes, que pede uma story de auditoria.
- "Acesso desativado" só aparece depois de a senha conferir (proposta do protótipo, mantida; escolha do Mr. Whiz) — quem não sabe a senha continua sem descobrir se a conta existe (#10); alternativa: dizer "desativado" só pelo e-mail, que revelaria quem tem conta. Risco: para conta inativa a senha é conferida direto com `verificarSenha`, fora do limite de tentativas do Better Auth, que só vale em `signInEmail`. É o mesmo hash lento da entrada normal, mas fica sem contagem; o ideal seria o limite cobrir os dois caminhos, e fica anotado como risco aceito para o MVP.
- Desativar apaga as sessões da pessoa no mesmo comando SQL (escolha do Mr. Whiz) — o efeito já seria imediato, porque `buscarPessoaAtiva` confere `ativo` a cada página interna (#10), mas sem sessão a pessoa também não ressuscita ao ser reativada com um cookie antigo; alternativa: deixar as sessões, mais simples.
- Quem desativa é sempre outro gestor: a regra "ninguém se desativa" cobre o "último gestor ativo" sem uma consulta de contagem, pois o autor precisa ser gestor ativo e é diferente do alvo (escolha do Mr. Whiz); alternativa: contar gestores ativos, o que abriria corrida entre dois gestores se desativando ao mesmo tempo.
- Reativar é direto, sem confirmação, e desativar pede confirmação num `Dialog` (do protótipo aprovado). A permissão é conferida em três pontos: a tela esconde o menu do próprio gestor, a action recusa quem não é gestor e o SQL do domínio só grava se quem pede for gestor ativo e diferente do alvo.
- Convite pendente não tem ação de desativar (fora de escopo; cancelar convite não está no backlog).
- O reset do harness não muda: Larissa (profissional da #11) é a pessoa dos testes. O teste nunca acessa o banco.
- Não há ajuste de teste de aceite: a seção Design não aponta nenhum.
- O `?estado=` do `/time` e do `/entrar` sai no dev, pelo mesmo motivo da #10 (brecha de acesso por URL). A vitrine `/design` continua mostrando o visual.
- Esta spec tem 4 escolhas do Mr. Whiz, marcadas acima. Nenhum padrão novo de código: segue `docs/arquitetura.md` (resultado do domínio, `ResultadoAcao`, `revalidatePath`), então o arquivo não muda.
