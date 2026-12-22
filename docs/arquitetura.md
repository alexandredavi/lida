# Arquitetura

Os padrões em vigor no código deste produto. A spec técnica (`/fsf:spec`) lê este arquivo antes de desenhar e o atualiza no mesmo PR quando uma decisão cria ou muda um padrão. O dev implementa seguindo o que está aqui, e o review aponta o que foge dele.

Uma story que faz a mesma coisa de um jeito diferente cria dois padrões. Se o jeito novo for melhor, a spec troca a linha aqui e diz o que muda no código antigo.

## Camadas (impostas pelo lint: `fsf-arch/camadas`)

| Camada | Pasta | Pode importar | Não pode |
|---|---|---|---|
| Domínio | `src/lib/domain/<dominio>.ts` | `drizzle-orm`, `@/db/schema`, `import type { Db } from "@/db"`, outros módulos do domínio | `next`, `react`, `src/app`, `src/components`, `src/lib/mocks`, `getDb()` (o `db` chega por parâmetro) |
| Banco | `src/db/` | drivers (Neon, PGlite) | — |
| Rotas e actions | `src/app/<rota>/` (`page.tsx`, `actions.ts`, `error.tsx`) | `getDb()`, o domínio, telas | `drizzle-orm` e `@/db/schema` (consulta ao banco é do domínio) |
| Telas | `src/components/<area>/` | DS (`src/components/ui`), `actions.ts` de `src/app`, funções puras do domínio | `@/db`, qualquer outro arquivo de `src/app` |

`eslint-disable` não tem efeito em `src/` (fora de `src/components/ui`): se o lint barra, o código muda.

## Componentes (impostos pelo lint: `fsf-arch/camadas` e `fsf-arch/estados`)

O código das telas escala por reuso: a segunda tela que precisa de algo usa o que a primeira deixou, em vez de escrever de novo. Por isso `src/components/` tem quatro tipos de pasta, do mais genérico ao mais específico:

| Pasta | O que mora ali | Pode importar | Não pode |
|---|---|---|---|
| `src/components/ui/` | Primitivos do DS (shadcn). Mudam pelo `npx shadcn add` ou pelo `/fsf:design-system` | `@/lib/utils` | Qualquer outro componente do produto |
| `src/components/estados/` | Carregando, vazio e erro de **toda** tela (`CarregandoLista`, `EstadoVazio`, `AvisoDeErro`) | `ui`, `comum` | Uma área, `src/app`, mocks |
| `src/components/comum/` | Peças usadas por **duas ou mais** áreas (ex.: cabeçalho de página, campo com mensagem, valor em R$, lista com ação por item). Arquivo solto em `src/components/` (o `app-shell.tsx`) conta como comum | `ui`, `estados`, outros de `comum` | Uma área, `src/app`, mocks |
| `src/components/<area>/` | As telas de uma área (ex.: `pedidos/`) e as peças que só ela usa | `ui`, `estados`, `comum`, a própria área, `actions.ts` de `src/app` | Outra área |

Regras:

1. **Procure antes de escrever.** Antes de um componente novo, leia `src/components/estados/`, `src/components/comum/` e `src/components/ui/`. Se algo serve com uma prop a mais, estenda (variante por prop, como o `variant` do shadcn), não copie.
2. **Segundo uso sobe.** Na hora em que uma segunda área precisa de uma peça de outra área, ela sai da área e vai para `src/components/comum/`, no mesmo PR (o lint barra o import entre áreas). Dentro da mesma área, o mesmo trecho de JSX repetido em dois arquivos vira um componente da área.
3. **Genérico recebe tudo por prop.** Componente de `estados` e `comum` não sabe de domínio: recebe dados já prontos, textos e ações (callbacks) por prop. Não importa mocks nem server actions, e não tem texto de uma tela fixo no código (o rótulo padrão de um botão pode ter valor padrão na prop).
4. **Estados só de `src/components/estados/`.** Tela nenhuma monta `<Skeleton>` ou `<Alert variant="destructive">` (o lint barra fora dessa pasta, de `ui` e da vitrine `/design`). Um formato novo de estado (ex.: o carregando de um formulário) entra primeiro em `src/components/estados/`, com textos por prop, e a tela o usa.
5. **Textos fora do `"use client"`.** Textos que uma tela e o `error.tsx` dividem ficam num `textos.ts` da área, sem `"use client"`: um server component não lê uma constante exportada de um módulo client.
6. **Uma responsabilidade por arquivo.** A tela (`<area>/<tela>.tsx`) compõe; lista, item, formulário e diálogo são componentes próprios quando têm estado ou passam de umas 40 linhas de JSX. Tela com mais de ~200 linhas é sinal de peça a extrair.
7. **Nome diz o papel, em PT-BR** (`ListaDePedidos`, `ItemDoPedido`, `ValorEmReais`), um componente exportado por arquivo, arquivo em kebab-case com o mesmo nome.

**Neste produto, hoje:** as telas anteriores à #20 ainda montam `Skeleton` e o `AvisoErroDaPagina` (`src/components/aviso-erro-da-pagina.tsx`) por conta própria, e o `eslint-rules/fsf-arch.mjs` é de antes das regras `fsf-arch/estados` e do import entre áreas, então o lint ainda não as cobra. Ligar as regras (copiar a versão nova do plugin) e migrar as telas antigas é um PR só com isso.

Testes de aceite (`e2e/`, lint `fsf-arch/aceite`): conferem o que o AC diz, no elemento de que ele fala (`toHaveText`, `toContainText`, `not.toContainText`, `toBeVisible`). Nada de `page.locator("body")` nem `expect(await x.innerText())`: comparar o texto inteiro quebra o teste com qualquer texto novo da tela.

## Regras da fábrica

- **Sem transações**: o Neon via HTTP não tem `db.transaction()`. Operação atômica é um único comando SQL (CTE).
- **Migrações só aditivas**: coluna nova em tabela existente é nullable ou tem `DEFAULT`. O CI barra (`scripts/fsf/migracoes.mjs`).
- **Toda regra de negócio da spec tem teste de unidade**: a função listada em "Regras de negócio" existe no arquivo citado e tem um `describe("<funcao>")` no `.test.ts` ao lado. O CI barra (`npm run trace`).
- **Dinheiro** em centavos (inteiro). **Datas** em UTC no banco, exibidas em `America/Sao_Paulo`.
- **Mensagens** de erro e validação em PT-BR, no tom do DS.
- **Protótipo sem login fora da produção**: tela interna aberta com `?estado=` mostra a simulação sem login no preview e no app local; em produção, nunca. Veja "Login e modo protótipo", abaixo.

## Login e modo protótipo

O login tem uma barreira cedo, otimista, em `src/proxy.ts` (só olha se há cookie de sessão), e a checagem que vale no layout do grupo, `src/app/(app)/layout.tsx` (`obterPessoaAtual()`). Junto vem o **modo protótipo** (`src/lib/prototipo.ts`): fora da produção, uma tela interna aberta com `?estado=` mostra a simulação do protótipo sem login, com uma pessoa simulada (Bruno Carvalho, gestor) no cabeçalho. É assim que a pessoa revisora abre os links do PR de protótipo no preview da Vercel (que usa o banco de produção: ninguém precisa entrar com um usuário real) e que o `capturas.mjs` fotografa as telas internas. Sem `?estado=`, ou em produção, o login continua obrigatório.

O que não pode se perder:

1. **O proxy apaga o cabeçalho `x-lida-prototipo` vindo do navegador antes de decidir.** Só ele o põe, e só sem cookie de sessão e com `?estado=`. Sem o `delete`, qualquer um forja a marca.
2. **O layout confere o modo antes de ler a sessão.** Com a marca, ele não chama `obterPessoaAtual()` nem o banco: o `next start` do `capturas.mjs` roda sem o segredo do Better Auth e quebraria ao ler a sessão.
3. **Produção nunca entra no modo** (`VERCEL_ENV=production`): o proxy não marca e o layout não confia na marca, mesmo que ela chegue.
4. **A simulação usa só mocks.** As ações da tela simulada são em memória. Toda server action continua exigindo sessão (lê a pessoa no começo e recusa sem ela): da tela simulada nada é gravado.
5. **Página real confere a sessão antes de ler o banco**, sem contar só com o layout: com a marca e um `?estado=` que a página não conhece, ela segue para o caminho real, e ali `obterPessoaAtual()` sem pessoa não pode mostrar dado nenhum.
6. O teste de aceite de "página interna exige entrada" (AC-10.3) abre a rota **sem** `?estado=`: continua valendo.
7. **A visão da profissional (#18)**: com `?como=profissional` junto do `?estado=`, o proxy põe também o cabeçalho `x-lida-prototipo-como` e o layout mostra a profissional simulada (Juliana Toledo) no cabeçalho em vez do gestor; a página lê o mesmo `?como=` e esconde o que só o gestor vê. O proxy apaga esse cabeçalho vindo do navegador, como o da regra 1, e só o põe quando põe a marca do modo. É só aparência da simulação: quem vale fora dela é o papel da sessão real.
8. **Tela que ainda é só protótipo** (hoje nenhuma: a `/horas` foi a primeira e o dev da #20 a ligou ao banco): a página dá `notFound()` em produção, e o item dela entra na navegação só fora da produção, com uma lista à parte no `AppShell` (a prop `comPrototipo`, que o layout liga fora da produção; o `AppShell` a perdeu quando não restou tela assim). O /fsf:dev da story move o item para a navegação normal quando a tela fica real.

## Padrões desta aplicação

Uma linha por padrão: o que é, onde está o exemplo e a spec que o criou. Ex.: formato de resultado das funções de domínio, como a action avisa a tela depois de escrever (`refresh()` ou `revalidatePath`), de onde vêm os tipos que a tela recebe, como a tela mostra erro de rota (`error.tsx`).

| Padrão | Como é | Exemplo | Desde |
|---|---|---|---|
| Resultado do domínio | Função de domínio que pode falhar devolve `{ ok: true, ... }` ou `{ ok: false, erro: "<codigo>" }`; não lança para erro esperado. Leitura que pode não achar devolve `null` | `src/lib/domain/acesso.ts` | #10 |
| Resultado da action | Server action devolve `ResultadoAcao` (`{ ok: true }` ou `{ ok: false, motivo, erro }` com `erro` em PT-BR para a tela), usada com `useActionState`; sucesso que muda de página usa `redirect()` | `src/app/entrar/actions.ts` | #10 |
| Tipos da tela | A tela recebe tipos de `src/lib/types/<area>.ts`, nunca do schema do banco | `src/lib/types/acesso.ts` | #10 |
| Sessão no servidor | Leitura da pessoa logada só por `obterPessoaAtual()`; páginas internas ficam no grupo `src/app/(app)`, que confere a sessão no layout dentro de `<Suspense>` | `src/lib/sessao.ts` | #10 |
| Componentes de estado | Carregando, vazio e erro de toda tela usam `src/components/estados/`: `CarregandoLista` (rótulo e quantas linhas), `EstadoVazio` (título, próximo passo e ações em `children`) e `AvisoDeErro` (título, descrição, Tentar de novo). A tela passa textos e ações; formato novo de estado entra nessa pasta primeiro | `src/components/estados/` | #20 |
| Erro de rota | `error.tsx` da rota (client component) renderiza `AvisoDeErro` com os textos da área e `onTentarDeNovo={retry}` (`retry()` do Next 16.3+), nunca um link para a mesma URL nem `reset()`. Os textos ficam num `textos.ts` da área, fora de arquivo `"use client"`, para a página usar os mesmos no `?estado=erro`. O `src/app/(app)/error.tsx` do grupo ainda usa o jeito antigo (`AvisoErroDaPagina` e `reset()`) até a migração das telas antigas | `src/app/(app)/horas/error.tsx` | #20 (antes, #10) |
| Aviso da action à tela | Action que grava e fica na mesma página chama `revalidatePath("/<rota>")` e devolve `ResultadoAcao`; o sucesso pode levar dados (`{ ok: true, ... }`) para a mensagem | `src/app/(app)/time/actions.ts` | #11 |
| E-mail | Todo e-mail sai por `src/lib/email.ts` (Resend por HTTP em preview e produção; em dev e teste só vai para o log). Domínio e actions nunca chamam o provedor direto | `src/lib/email.ts` | #11 |
| Rota pública com action | Página fora do grupo `(app)`, liberada no matcher de `src/proxy.ts`, lê por um segredo na URL (só o hash vai ao banco). A action valida, escreve num único comando SQL, entra com `auth.api.signInEmail` e faz `redirect()`. Falha de leitura vira a tela de erro da própria página | `src/app/convite/[token]/actions.ts` | #12 |
| Nome único por chave normalizada | Cadastro que não pode duplicar por maiúscula, acento ou espaço grava uma coluna `*_chave` (função pura do domínio) com índice único e usa `INSERT … ON CONFLICT DO NOTHING RETURNING` num único comando; sem linha devolvida, uma leitura diz se foi permissão ou nome repetido | `src/lib/domain/clientes.ts` | #14 |
| Página real com simulação | Página que foi protótipo lê o banco por padrão (confere `obterPessoaAtual()` antes). Só com `?estado=` reconhecido **e** `prototipoSemLoginPermitido()` ela mostra os mocks; sem `notFound()` em produção | `src/app/(app)/clientes/page.tsx` | #14 |
| Nome único dentro do pai | Cadastro filho de outra tabela (ex.: projeto de um cliente) usa o padrão da chave normalizada com índice único composto `(pai_id, nome_chave)`; o `INSERT … SELECT FROM <pai> WHERE id = … ON CONFLICT (pai_id, nome_chave) DO NOTHING RETURNING` também barra pai inexistente, e a leitura de motivo diz `sem-permissao`, `<pai>-inexistente` ou `nome-repetido`. Com pai opcional (projeto interno, `cliente_id` nulo), o índice usa `NULLS NOT DISTINCT` e o `INSERT … SELECT` exige o pai só quando o id vem preenchido | `src/lib/domain/projetos.ts` | #15 |
| Arquivar em vez de excluir | Cadastro que sai de circulação sem perder histórico ganha `arquivado_em` (timestamptz nulável; `null` = ativo), nunca é apagado. Arquivar o pai leva os filhos ativos na mesma instrução (CTE) e os marca (`arquivado_com_pai`), para desarquivar trazer de volta só esses. A leitura devolve ativos e arquivados com o campo e a tela separa em abas; as **escolhas** (formulários, timer) filtram `arquivado_em IS NULL`, os relatórios de períodos passados não. Ação repetida é idempotente | `src/lib/domain/arquivo.ts` | #17 |
| Ligação N:N por chave composta | Tabela que liga duas entidades (ex.: pessoa em projeto) tem PK composta `(a_id, b_id)` e índice no segundo id. Criar é `INSERT … SELECT … WHERE EXISTS (…) ON CONFLICT DO NOTHING RETURNING` e desfazer é `DELETE … RETURNING`, cada um num único comando; sem linha, uma leitura diz o motivo (`sem-permissao`, `<entidade>-inexistente`, `ja-<…>`, `nao-<…>`). Na tela, a ação por linha é um formulário com campos ocultos e `useActionState`, que avisa por `role=status` | `src/lib/domain/alocacoes.ts` | #16 |
| Erro por campo da action | Formulário com vários campos que erram juntos: a action devolve o `ResultadoAcao` com um `campos` a mais no erro (`{ ok: false, motivo, erro, campos: { <campo>?: string } }`), e a tela mostra cada texto (`role=alert`, `aria-invalid`) junto do campo. O domínio devolve só códigos por campo, nunca texto de tela; a action traduz para PT-BR. Valida tudo antes de gravar e grava tudo ou nada num único comando SQL | `src/app/(app)/projetos/[id]/pessoas/[pessoaId]/actions.ts` | #18 |
| Vigência por data de início | Valor que muda com o tempo (ex.: valor hora) é uma linha por `(chaves, tipo, a_partir_de)` com `a_partir_de` em `date` e índice único nessa chave; o fim do período não é guardado, é a véspera do valor seguinte (função pura do domínio). O reajuste é uma linha nova, nunca um `UPDATE`. Registrar é um único `INSERT … SELECT … WHERE NOT EXISTS`, e o `23505` da corrida vira conflito | `src/lib/domain/valores-hora.ts` | #19 |
| Lançamento pela pessoa da sessão | Action que grava algo "da própria pessoa" (ex.: apontamento) lê a pessoa só de `obterPessoaAtual()`, nunca de um campo do formulário. O domínio confere no mesmo `INSERT … SELECT … WHERE EXISTS … RETURNING` que a pessoa está ativa, alocada e que o projeto não está arquivado; sem linha, uma leitura diz o motivo. O texto de tela fica em `src/lib/textos-<area>.ts` (o domínio só devolve códigos). Funções puras de leitura e validação (`lerDuracao`, `validarApontamento`) moram no domínio e a tela as importa | `src/lib/domain/apontamentos.ts` | #20 |
| Alterar o que é da pessoa | Corrigir ou excluir algo "da própria pessoa" (ex.: apontamento) é um único `UPDATE … RETURNING` ou `DELETE … RETURNING` com `pessoa_id = <pessoa da sessão>` e pessoa ativa no `WHERE`; a action lê a pessoa só de `obterPessoaAtual()` e o formulário manda só o id. Sem linha, uma leitura diz `pessoa-inativa` ou `nao-encontrado` (o mesmo código para "não existe" e "é de outra pessoa"). Regras de bloqueio futuras (ex.: período fechado) entram no mesmo `WHERE` | `src/lib/domain/apontamentos.ts` | #22 |
| Um por pessoa pela chave primária | Algo que a pessoa só pode ter um por vez (ex.: timer rodando) é uma tabela com PK `pessoa_id`. Começar é `INSERT … SELECT … WHERE <confere alocação e arquivamento> ON CONFLICT (pessoa_id) DO NOTHING RETURNING`; sem linha, uma leitura diz `ja-<…>` (com o que já existe) ou o motivo. Terminar é um único comando (`DELETE … RETURNING` numa CTE com o `INSERT` do que ele gera). O instante vem do `agora` passado ao domínio, nunca do `now()` do banco | `src/lib/domain/timer.ts` | #21 |
| Relógio que corre na tela | Tempo que corre (timer) chega à tela como `segundos` medidos no servidor; o cliente soma o tempo desde que montou (`use-segundos-correndo.ts`), sem depender do relógio do computador da pessoa. Recarregar relê do servidor | `src/components/horas/use-segundos-correndo.ts` | #21 |
| Tempo do servidor no teste de aceite | Quando o "Dado" depende de tempo guardado no servidor (o `page.clock` não o alcança), o teste chama uma rota `POST /api/e2e/<coisa>` com a guarda do reset (só `E2E=1`, nunca com `DATABASE_URL` ou `VERCEL_ENV`), que lê a pessoa da sessão e recua o instante por uma função de domínio. O teste nunca acessa o banco | `src/app/api/e2e/timer/route.ts` | #21 |
| Dado de teste no reset | Teste de aceite que precisa de um dado que a UI não cria (ex.: link com token) o pede por parâmetro de `POST /api/e2e/reset` (`?convite=valido`); os valores vêm de variáveis `LIDA_*` do `playwright.config.ts`. Sem o parâmetro, o reset não cria o dado. O teste nunca acessa o banco | `src/app/api/e2e/reset/route.ts` | #12 |
