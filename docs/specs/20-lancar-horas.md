---
issue: 20
epic: 7
slug: lancar-horas
status: design
---

# #20 — Lançar horas manualmente

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** lançar a data, a duração e a descrição do que fiz num projeto, **para** que as minhas horas entrem no fechamento do mês.

### Contexto

CAP-4: todo apontamento tem profissional, projeto, data, duração e descrição. Só projetos em que a pessoa está alocada e ativos aparecem. Apontamento não faturável entra no pagamento e fica fora da cobrança.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-20.1 — Lança horas num projeto

```gherkin
Cenário: Lança horas num projeto
  Dado que estou alocada no projeto Portal
  Quando lanço 2h30 em 02/12/2026 no Portal com a descrição Reunião de kickoff
  Então o apontamento aparece na minha lista de 02/12/2026 com 2h30
```

#### AC-20.2 — Marca como não faturável

```gherkin
Cenário: Marca como não faturável
  Dado que estou lançando horas no Portal
  Quando marco o apontamento como não faturável e salvo
  Então o apontamento aparece com a marca de não faturável
```

#### AC-20.3 — Campos obrigatórios

```gherkin
Cenário: Campos obrigatórios
  Dado que estou lançando horas
  Quando tento salvar sem descrição ou com duração zero
  Então vejo o que falta preencher
  E o apontamento não é salvo
```

#### AC-20.4 — Sem projetos alocados

```gherkin
Cenário: Sem projetos alocados
  Dado que não estou alocada em nenhum projeto ativo
  Quando abro a tela de apontar horas
  Então vejo a mensagem de que preciso ser alocada num projeto pelo gestor
```

### Fora de escopo

- Timer
- Editar ou excluir apontamento
- Apontar por outra pessoa

## Design

### Rotas
- `/horas` — Apontar horas: à esquerda, o formulário do apontamento (Projeto, Data, Duração, O que você fez, Não faturável) com a ação principal **Lançar horas**; à direita, as horas da pessoa, um grupo por dia (do mais recente ao mais antigo) com o total do dia. Vista como a profissional da simulação, Juliana Toledo, alocada no Portal de pedidos e na Loja virtual (Cervejaria Serra Azul) e no Site institucional do estúdio (interno). Os links levam `&como=profissional` para o cabeçalho também mostrá-la. Protótipo: a página só existe fora da produção (`notFound()` em produção) e o item **Horas** entra na navegação só fora dela.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-20.1 | `/horas?estado=padrao&como=profissional` | Escolha Portal de pedidos, troque a data para 02/12/2026, escreva 2h30 em Duração e Reunião de kickoff em O que você fez, e clique em Lançar horas. O apontamento entra no grupo Quarta, 02/12/2026 com 2h30 (o total do dia passa de 1h45 para 4h15) e o aviso diz "2h30 lançadas em Portal de pedidos, 02/12/2026." |
| AC-20.2 | `/horas?estado=padrao&como=profissional` | Escolha Portal de pedidos, preencha duração e descrição, marque Não faturável e clique em Lançar horas. A linha nova mostra a marca Não faturável (a mesma do Retrabalho no banner de Natal, de 15/12). Em projeto interno a caixa não aparece: a tela diz que as horas ficam fora da cobrança de qualquer jeito |
| AC-20.3 | `/horas?estado=padrao&como=profissional` | Sem escolher projeto, escreva 0 em Duração, deixe a descrição vazia e clique em Lançar horas. Cada campo mostra o que falta ("Escolha o projeto.", "A duração precisa ser maior que zero.", "Escreva o que você fez.") e a lista não muda |
| AC-20.4 | `/horas?estado=vazio&como=profissional` | Sem projeto ativo: "Você ainda não está em nenhum projeto. Para lançar horas, peça ao gestor para alocar você num projeto ativo." e nenhum formulário |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/horas?estado=padrao&como=profissional` |
| Vazio (sem projeto ativo, AC-20.4) | `/horas?estado=vazio&como=profissional` |
| Carregando | `/horas?estado=carregando&como=profissional` |
| Erro | `/horas?estado=erro&como=profissional` |

Alocada mas sem nenhuma hora lançada, a lista diz "Nenhuma hora lançada ainda. O que você lançar aparece aqui, separado por dia." (não tem URL própria: é o mesmo vazio do mês novo na tela real).

### Componentes do DS
`Card` (o formulário, que é uma unidade), `Select`, `Input`, `Textarea`, `Label`, `Checkbox`, `Button`, `Table`, `Badge` (Não faturável). Novos: `Checkbox` (`npx shadcn@4.23.1 add checkbox`), para marcar o não faturável; nenhum outro.

### Componentes do produto
Reusados: `EstadoVazio`, `CarregandoLista` e `AvisoDeErro` de `src/components/estados/` (instalados neste PR pelo `ensure.mjs componentes`: o produto foi montado antes deles; a seção "Componentes" e as linhas "Componentes de estado" e "Erro de rota" entraram em `docs/arquitetura.md`). Novos, na área `src/components/horas/`: `tela-horas.tsx` (compõe a tela e guarda os apontamentos em memória), `form-apontamento.tsx` (o formulário e a validação por campo), `lista-de-apontamentos.tsx` (o livro-caixa por dia), `apontar.ts` (regras puras da simulação: ler duração e data, validar, agrupar por dia) e `textos.ts` (textos do erro, divididos com o `error.tsx`). Nenhum existente servia: é a primeira tela da área de horas, e a lista por dia com total não existe em outra área. Movidos para `comum/`: nenhum. O `src/components/app-shell.tsx` ganhou a prop `comPrototipo` e o item Horas só fora da produção.

### Mocks
`src/lib/mocks/apontamentos.ts` — as 13 horas que a Juliana Toledo já lançou em dezembro (01/12 a 17/12, durações quebradas, duas não faturáveis por serem do projeto interno e uma marcada à mão). Os projetos para apontar saem de `src/lib/mocks/alocacoes.ts` e `src/lib/mocks/projetos.ts` (alocados e sem arquivamento). Lançar é em memória: nada é gravado. O /fsf:dev troca por dados reais (a pessoa da sessão, as alocações e os apontamentos do banco), leva as regras de `src/components/horas/apontar.ts` para o domínio com testes, valida de novo na server action, tira o `notFound()` de produção e move Horas para a navegação normal.

### Autocrítica visual
Capturas de `/horas` nos quatro estados e nos três roteiros (lançar em 02/12, não faturável, campos obrigatórios), desktop e celular, em duas rodadas.

- Celular — o item novo Horas empurrou Time para fora do cabeçalho (o aperto já existia com quatro itens) → a navegação passou a quebrar linha (`flex-wrap`).
- G8 / Direto — no desktop, com a lista do mês, o formulário sumia ao rolar → o formulário acompanha a rolagem (`lg:sticky`): lançar continua a ação principal à vista.
- Direto — o título do card dizia "Lançar horas", igual ao botão → virou "Novo apontamento"; o botão é a única ação em cor primária.
- Acessibilidade — o rótulo Não faturável não marcava a caixa ao ser clicado → o rótulo passou a envolver a caixa.
- Texto — o aviso dizia "como não faturável" ao lançar em projeto interno → só diz quando a pessoa marcou a caixa num projeto com cliente.
- Preciso — durações em `font-mono tabular-nums` alinhadas à direita, no formato do AC (2h30, sempre com os minutos: 5h00). Escolha registrada: o DS pede hh:mm:ss, que é do timer (#21); o lançamento manual não tem segundos.
- Assinatura — não aparece aqui de propósito: o cartão de ponto é do timer (#21). A tela só usa o total do dia em mono, sem valor em R$ (o valor da profissional é da #26).
- G1–G7, G9–G17 — não aparecem (nada de card de KPI, gradiente ou grade de três; mocks com nomes, projetos e durações do Estúdio Paineira).

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
