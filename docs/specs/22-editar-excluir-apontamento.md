---
issue: 22
epic: 7
slug: editar-excluir-apontamento
status: design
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

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
