---
issue: 22
epic: 7
slug: editar-excluir-apontamento
status: spec
---

# #22 — Editar e excluir apontamento

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** corrigir ou excluir um apontamento meu, **para** que o fechamento use as horas certas.

### Contexto

CAP-4: o profissional só altera os próprios apontamentos e só em período aberto (o bloqueio por período fechado é coberto na story de fechar o mês).

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-22.1 — Edita duração

```gherkin
Cenário: Edita duração
  Dado que tenho um apontamento de 2h30 no Portal em 02/12/2026
  Quando altero a duração para 3h00
  Então o apontamento aparece com 3h00
```

#### AC-22.2 — Exclui com confirmação

```gherkin
Cenário: Exclui com confirmação
  Dado que tenho um apontamento no Portal em 02/12/2026
  Quando excluo o apontamento e confirmo
  Então o apontamento some da minha lista
```

#### AC-22.3 — Não altera apontamento de outra pessoa

```gherkin
Cenário: Não altera apontamento de outra pessoa
  Dado que entrei como a profissional Ana
  Quando vejo a lista de apontamentos
  Então vejo só os meus apontamentos
```

### Fora de escopo

- Gestor editar apontamento de outra pessoa
- Histórico de alterações

## Design

### Rotas
- `/horas` — a tela real da #20 e da #21. Com `?estado=`, cada linha de "Suas horas" ganha o menu "…" com **Corrigir** e **Excluir**. Corrigir abre um diálogo com data, duração, descrição e "não faturável" (o projeto fica fixo: trocar de projeto é excluir e lançar de novo). Excluir abre a confirmação. O aviso do que mudou aparece logo abaixo de "Suas horas", e a linha corrigida fica destacada. Sem `?estado=`, a tela segue real e sem o menu (ainda não há action de corrigir nem de excluir).

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-22.1 | `/horas?estado=padrao` | Em Quarta, 02/12/2026, abra o "…" de "Kickoff do relatório de vendas com o financeiro da Serra Azul" (Portal de pedidos, 2h30), escolha Corrigir, troque a duração para 3h00 e clique em Salvar correção. A linha mostra 3h00, o total do dia vai de 4h15 para 4h45 e aparece "Apontamento corrigido: Portal de pedidos, 02/12/2026, 3h00." Duração 0 ou vazia mostra o erro no campo e não salva |
| AC-22.2 | `/horas?estado=padrao` | No mesmo "…", escolha Excluir. A confirmação "Excluir apontamento?" mostra a descrição, o projeto, a data e a duração. Em Excluir apontamento, a linha some e aparece "Apontamento excluído: Portal de pedidos, 02/12/2026, 2h30. Ele sai do fechamento do mês." Cancelar não muda nada |
| AC-22.3 | `/horas?estado=padrao` | A lista é só da profissional da simulação (Juliana Toledo). O mock tem horas de Caio Mendes (inclusive no Portal de pedidos em 02/12/2026, também 2h30) e de Rafael Okamoto, e elas não aparecem: o 02/12 mostra só as duas linhas dela. O menu "…" só existe nas linhas da lista, então só dá para corrigir ou excluir o que é dela |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/horas?estado=padrao` |
| Vazio | `/horas?estado=vazio` (sem projeto e sem horas: não há o que corrigir; é o vazio da #20) |
| Carregando | `/horas?estado=carregando` |
| Erro | `/horas?estado=erro` |

Corrigir e excluir não ganham estado próprio na URL: o diálogo aberto, o erro de validação e o aviso depois de salvar ou excluir aparecem interagindo com `?estado=padrao`.

### Componentes do DS
`DropdownMenu` (menu "…" da linha, item Excluir em `variant="destructive"`), `Dialog` (corrigir e confirmar a exclusão), `Button` (Salvar correção é a ação principal do diálogo; Excluir apontamento é `destructive`; Cancelar é `outline`), `Input`, `Textarea`, `Label`, `Checkbox`, `Table`, `Badge`. Novos: nenhum.

### Componentes do produto
Reusados: `CarregandoLista`, `EstadoVazio` e `AvisoDeErro` (`src/components/estados/`), já usados por `/horas`. Novos:
- `src/components/horas/campos-do-apontamento.tsx` (área `horas`): data, duração, descrição e "não faturável", com ids por prefixo. Saiu do `FormApontamento` porque o diálogo de correção tem os mesmos campos (regra "mesmo JSX em dois arquivos da área"); o `FormApontamento` agora o usa, com os mesmos ids de antes.
- `src/components/horas/dialogo-corrigir-apontamento.tsx` (área `horas`): o diálogo do AC-22.1. Recebe a ação de corrigir por prop, como o `FormApontamento` recebe `executar`.
- `src/components/horas/confirmar-excluir-apontamento.tsx` (área `horas`): a confirmação do AC-22.2, no padrão do `ConfirmarArquivarCliente` da #17.

Movidos para `comum/`: `MenuDaLinha`, de `src/components/projetos/arquivo.tsx` para `src/components/comum/menu-da-linha.tsx`. Agora o usam `clientes`, `projetos` e `horas`. A prop `nome` virou `rotulo` (o nome acessível inteiro, para a lista de horas dizer qual linha e de que dia), e cada ação pode ser `destrutiva`. Clientes e projetos continuam com "Ações de <nome>".

`ListaDeApontamentos` ganhou `aoCorrigir` e `aoExcluir` opcionais: só com os dois aparece a coluna do menu. A `TelaHoras` os passa só na simulação.

### Mocks
`src/lib/mocks/apontamentos.ts` — ganhou o apontamento do AC-22.1 (`a-0212-kickoff`: Portal de pedidos, 02/12/2026, 2h30) e horas de Caio Mendes e Rafael Okamoto no Portal de pedidos, que a lista da Juliana filtra (AC-22.3). A correção e a exclusão são em memória: `corrigirSimulado` em `src/components/horas/simulacao.ts` (mesma `validarApontamento` do lançamento, mesmos textos de erro de `src/lib/textos-apontamento.ts`) e o filtro da lista na `TelaHoras`. Os avisos `avisoDaCorrecao` e `avisoDaExclusao` ficam em `src/lib/textos-apontamento.ts`, para a action real dizer o mesmo. O /fsf:dev troca a simulação pelas actions reais, que só alteram o apontamento da própria pessoa da sessão (AC-22.3), e passa `aoCorrigir`/`aoExcluir` também na tela real.

### Autocrítica visual
Capturas de `/horas` em padrão, vazio, carregando e erro, e roteiros de menu aberto, diálogo de correção, correção salva, correção inválida, confirmação de exclusão e exclusão feita, em desktop e celular (duas rodadas).
- G8 — diálogos — cada um tem uma só ação forte: Salvar correção (primária) ou Excluir apontamento (`destructive`), com Cancelar em `outline`. No celular, os botões empilham com a ação em cima.
- Sereno — lista — o menu "…" é `ghost`, sem cor; a cor de alerta só aparece no item Excluir e no botão da confirmação.
- Preciso — confirmação — a primeira versão escrevia "Portal de pedidos, 02/12/2026, 2h30" inteiro em mono, e o nome do projeto parecia código. Agora só a data e a duração ficam em `font-mono tabular-nums`.
- Rodada 2 — a captura da confirmação da rodada 1 saiu no meio da animação (o menu fechando e o diálogo abrindo). Com uma espera no roteiro, a confirmação aparece inteira no celular. No desktop, o passo "Excluir" falhou uma vez porque o item foi procurado durante a animação de abrir o menu, mas a foto mostra o menu aberto com Corrigir e Excluir. Não é defeito da tela.
- Observação — o aviso da correção ou da exclusão aparece no topo de "Suas horas", e a linha alterada pode estar mais abaixo. A linha corrigida fica destacada (`data-state="selected"`), e a exclusão diz qual apontamento saiu.
- Fora deste PR — com `?estado=`, o cabeçalho mostra o gestor da simulação (Bruno Carvalho) se a URL não tem `?como=profissional`. É o comportamento do modo protótipo desde a #20.
- G1–G7, G9–G17 — não aparecem.

## Técnica

### Visão geral

O menu "…" de cada linha de "Suas horas" sai da simulação e passa a valer na tela real de `/horas`: **Corrigir** grava a nova data, duração, descrição e "não faturável" de um apontamento da própria pessoa, e **Excluir** o apaga depois da confirmação. Não nasce tabela: as duas operações são um único `UPDATE … RETURNING` e um único `DELETE … RETURNING` na tabela `apontamento` da #20, sempre filtrados pela pessoa da sessão, que é o que garante o AC-22.3 no servidor (a lista já mostra só as horas dela). O aviso do que mudou, que hoje só aparece na simulação, passa a aparecer também na tela real.

### Modelo de dados

| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `apontamento` (existente, #20) | `data`, `minutos`, `descricao`, `faturavel` | date, integer, text, boolean | O que a correção pode mudar. Os checks da #20 seguem valendo (`minutos` entre 1 e 1440, descrição de 1 a 500 caracteres) |
| | `pessoa_id`, `projeto_id`, `created_at` | text, text, timestamptz | Nunca mudam na correção: o projeto fica fixo (trocar de projeto é excluir e lançar de novo) e a ordem da lista no mesmo dia continua sendo a do lançamento |

Sem migração: nenhuma coluna nova nem índice novo. O `(pessoa_id, data)` da #20 já serve à busca por `id` + `pessoa_id` (a PK resolve o `id`).

### Regras de negócio

- `corrigirApontamento(db, dados)` em `src/lib/domain/apontamentos.ts` — `dados` = `{ pessoaId, apontamentoId, data, duracao, descricao, naoFaturavel }`. Valida com `validarApontamento` (o `projetoId` vem do próprio apontamento, então nunca falta) e grava num único `UPDATE apontamento … FROM projeto … WHERE apontamento.id = … AND apontamento.pessoa_id = <pessoa da sessão> AND EXISTS (pessoa ativa) RETURNING`, que devolve o apontamento corrigido com o nome do projeto e do cliente. `faturavel` é recalculado como no lançamento: falso no projeto interno ou com a caixa marcada. Campo inválido não grava nada e devolve os códigos por campo. Sem linha devolvida, uma leitura diz o motivo: `pessoa-inativa` ou `nao-encontrado` (o apontamento não existe ou é de outra pessoa: os dois casos dão o mesmo código, para não revelar o que é de quem) (AC-22.1, AC-22.3)
- `excluirApontamento(db, dados)` em `src/lib/domain/apontamentos.ts` — `dados` = `{ pessoaId, apontamentoId }`. Um único `DELETE FROM apontamento … WHERE id = … AND pessoa_id = <pessoa da sessão> AND EXISTS (pessoa ativa) RETURNING`, numa CTE que junta o nome do projeto para o aviso. Sem linha, a mesma leitura de motivo (`pessoa-inativa` ou `nao-encontrado`). Excluir de novo o mesmo apontamento devolve `nao-encontrado` e não apaga nada (AC-22.2, AC-22.3)
- `listarApontamentos(db, pessoaId)` em `src/lib/domain/apontamentos.ts` — já existe (#20) e não muda: só as horas da pessoa da sessão, nunca de outra. É a regra que o AC-22.3 confere na tela (AC-22.3)
- `avisoDaCorrecao` e `avisoDaExclusao` em `src/lib/textos-apontamento.ts` — já existem (protótipo): a action real usa os mesmos textos da simulação, "Apontamento corrigido: Portal, 02/12/2026, 3h00." e "Apontamento excluído: Portal, 02/12/2026, 2h30. Ele sai do fechamento do mês." (AC-22.1, AC-22.2)

### Contratos

- **Leitura:** nada muda. `listarApontamentos` e `listarProjetosParaApontar` → `src/app/(app)/horas/page.tsx` (confere `obterPessoaAtual()` antes) → `TelaHoras` com `ApontamentoNaLista[]` de `src/lib/types/apontamento.ts`.
- **Server action** `corrigirHoras(formData)` em `src/app/(app)/horas/actions.ts` → `{ ok: true, aviso, apontamento: ApontamentoNaLista }` · `{ ok: false, motivo, erro, campos }` (padrão "Erro por campo da action"). Lê a pessoa só da sessão; o formulário manda `apontamentoId` (campo oculto), `data`, `duracao`, `descricao` e `naoFaturavel`, nunca `pessoaId` nem `projetoId`. Revalida `/horas`. O tipo `ResultadoCorrigirApontamento` sai de `src/components/horas/simulacao.ts` e passa a ser exportado pela action, com `motivo` (como o `ResultadoLancarHoras`); a simulação o importa de lá. erros:
  - `validacao` · "Confira os campos." com `campos`: os mesmos textos do lançamento, de `textosDeValidacao` ("Informe a duração. Ex.: 2h30.", "A duração precisa ser maior que zero.", "Escreva o que você fez." etc.)
  - `nao-encontrado` · "Este apontamento não está mais na sua lista. Ele pode ter sido excluído em outra aba."
  - `pessoa-inativa` · "Sua conta está inativa."
  - `sem-permissao` (sem sessão) · "Entre de novo para corrigir horas."
  - `servico` · "Não foi possível salvar a correção agora. Nada mudou; tente de novo."
- **Server action** `excluirHoras(formData)` em `src/app/(app)/horas/actions.ts` → `{ ok: true, aviso }` · `{ ok: false, motivo, erro }` (`ResultadoAcao`). O formulário manda só `apontamentoId`. Revalida `/horas`. erros:
  - `nao-encontrado` · "Este apontamento não está mais na sua lista. Ele pode ter sido excluído em outra aba." (e revalida, para a linha sumir)
  - `pessoa-inativa` · "Sua conta está inativa."
  - `sem-permissao` (sem sessão) · "Entre de novo para excluir horas."
  - `servico` · "Não foi possível excluir agora. O apontamento continua na lista; tente de novo."
- Os textos de erro novos ficam em `src/lib/textos-apontamento.ts`, junto dos avisos, para a simulação e a action dizerem o mesmo.

### Troca dos mocks

| Mock do protótipo | Vira |
|---|---|
| `corrigirSimulado` passado ao `DialogoCorrigirApontamento` | `corrigirHoras` na tela real (o diálogo põe o `apontamentoId` oculto no formulário); `corrigirSimulado` fica só para `?estado=` |
| Filtro em memória no `aoConfirmar` do `ConfirmarExcluirApontamento` | `excluirHoras` na tela real; o `aoConfirmar` passa a ser assíncrono e a confirmação mostra o erro da action (`MensagemDoCampo`, `role=alert`) sem fechar. Na simulação, segue o filtro em memória |
| `aoCorrigir={simulado ? … : undefined}` e `aoExcluir` na `TelaHoras` | Passados sempre: o menu "…" aparece na tela real |
| Aviso de "Suas horas" só com `simulado` | Sempre: depois de corrigir, mostra o aviso da correção e destaca a linha; depois de excluir, o aviso da exclusão |
| Mocks de Caio Mendes e Rafael Okamoto em `src/lib/mocks/apontamentos.ts` | `listarApontamentos(db, pessoa.id)`, que já devolve só as horas da pessoa; o mock fica só para `?estado=` |

### Estados reais

| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem horas lançadas → o texto "Nenhuma hora lançada ainda. O que você lançar aparece aqui, separado por dia." da #20 (não há o que corrigir nem menu). Sem projeto ativo e sem timer → `EstadoVazio` "Você ainda não está em nenhum projeto" da #20. Excluir o último apontamento leva ao primeiro caso |
| Carregando | `CarregandoLista` (rótulo "Carregando suas horas") no fallback do Suspense da página, como na #20. Enquanto a action roda, o botão do diálogo fica desabilitado |
| Erro | Leitura: `src/app/(app)/horas/error.tsx` com `AvisoDeErro` e `retry` (já existe). Corrigir: erros por campo junto de cada campo do diálogo e o erro geral em `corrigir-erro-geral`, sem fechar o diálogo nem perder o digitado. Excluir: o erro na confirmação, que continua aberta |

### Plano de testes

Preparação comum (só pela UI, como na #20): o gestor Bruno entra, cadastra o cliente Acme e o projeto Portal e aloca a profissional Larissa; a Larissa entra num segundo contexto do navegador, abre `/horas`, vai à aba "Lançar à mão" e lança 2h30 em 02/12/2026 no Portal com a descrição "Reunião de kickoff". O menu da linha tem o nome acessível "Ações de Reunião de kickoff, 02/12/2026".

| AC | Teste de aceite (`e2e/22-editar-excluir-apontamento.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-22.1 | `AC-22.1 — Edita duração`: abre o menu da linha, Corrigir, troca Duração para 3h00 e clica em Salvar correção; confere o aviso "Apontamento corrigido: Portal, 02/12/2026, 3h00." (`role=status`), a linha do grupo "Horas de 02/12/2026" com 3h00 e, depois de recarregar a página, ainda 3h00 | Preparação comum | `corrigirApontamento` (grava a nova duração; recalcula `faturavel`; campo inválido não grava e devolve códigos; não muda `projeto_id`, `pessoa_id` nem `created_at`) |
| AC-22.2 | `AC-22.2 — Exclui com confirmação`: abre o menu, Excluir, confere a confirmação "Excluir apontamento?", clica em Excluir apontamento; confere o aviso "Apontamento excluído: Portal, 02/12/2026, 2h30. Ele sai do fechamento do mês." e que a linha "Reunião de kickoff" some (`toHaveCount(0)`), também depois de recarregar | Preparação comum | `excluirApontamento` (apaga e devolve o resumo; a segunda vez devolve `nao-encontrado`) |
| AC-22.3 | `AC-22.3 — Não altera apontamento de outra pessoa`: com horas do Bruno no mesmo dia e projeto, a lista da Larissa tem a linha dela e não tem a dele (`not.toContainText("Horas do Bruno")` no grupo de 02/12/2026), e não existe menu "Ações de Horas do Bruno, 02/12/2026" | Preparação comum, e o Bruno também se aloca no Portal e lança 2h30 em 02/12/2026 com "Horas do Bruno" pela própria `/horas` (o gestor também aponta, decisão da #20) | `corrigirApontamento` e `excluirApontamento` com o id de um apontamento de outra pessoa devolvem `nao-encontrado` e não mudam nada; `listarApontamentos` não devolve horas de outra pessoa (já coberto na #20) |

Também em unidade (sem AC próprio): pessoa inativa não corrige nem exclui (`pessoa-inativa`); id inexistente dá `nao-encontrado`; correção num projeto interno grava `faturavel` falso mesmo sem a caixa; corrigir um apontamento de projeto hoje arquivado funciona.

### Decisões e riscos

- **Corrigir e excluir pela pessoa da sessão, com a pessoa no `WHERE`** — o mesmo padrão "Lançamento pela pessoa da sessão" da #20: a action nunca lê `pessoaId` do formulário, e o `UPDATE`/`DELETE` só acha a linha se ela é da pessoa. Isso cobre o AC-22.3 também contra um `apontamentoId` forjado, não só na tela. Vira o padrão "Alterar o que é da pessoa" em `docs/arquitetura.md`.
- **`nao-encontrado` único para "não existe" e "é de outra pessoa"** (escolha do Mr. Whiz) — não revela que o id existe; alternativa: um código `sem-permissao` separado, que exigiria uma leitura a mais e diria à pessoa que o apontamento é de outro.
- **Correção e exclusão valem também em projeto hoje arquivado ou do qual a pessoa saiu** (escolha do Mr. Whiz) — o PRD só bloqueia a alteração em período fechado, e o projeto arquivado continua no relatório do mês; a pessoa precisa conseguir corrigir um erro do mês ainda aberto. Alternativa: exigir alocação e projeto ativo como no lançamento, o que deixaria horas erradas sem conserto depois de arquivar.
- **Exclusão física (`DELETE`), não arquivamento** (escolha do Mr. Whiz) — histórico de alterações está fora de escopo, e o fechamento só lê o que existe; alternativa: `excluido_em` nulável (padrão "Arquivar em vez de excluir"), que obrigaria todo relatório a filtrar e só se justifica quando houver histórico.
- **Sem controle de versão na correção** (escolha do Mr. Whiz) — duas abas corrigindo o mesmo apontamento: vale a última. Risco baixo (é a própria pessoa); alternativa: comparar `minutos`/`descricao` antigos no `WHERE` e devolver `conflito`.
- **Período fechado fica para a #24** — esta story não bloqueia nada por período, porque o fechamento ainda não existe, e não espera por ela. A #24, que cria o fechamento do mês, é quem acrescenta a condição "o mês da data (a antiga e a nova) não está fechado" no mesmo `WHERE` de `corrigirApontamento` e `excluirApontamento`, com um código `periodo-fechado`.
- **O projeto não muda na correção** — como o protótipo aprovado: trocar de projeto é excluir e lançar de novo, e assim a correção nunca precisa conferir alocação.
- **Ajuste de teste**: nenhum. Os testes de aceite da #20 e da #21 não mudam; a coluna do menu passa a existir na tela real, mas eles conferem linhas pelo texto (`filter({ hasText })`), não pela quantidade de células.
- **Componentes:** nada novo em `estados/`; o `MenuDaLinha` já está em `src/components/comum/menu-da-linha.tsx` (movido no protótipo). A confirmação de excluir ganha uma prop de erro e mostra com a `MensagemDoCampo` da área `horas`.
- **Padrões em `docs/arquitetura.md`:** nova linha "Alterar o que é da pessoa" (#22). Nenhuma tela antiga muda.
