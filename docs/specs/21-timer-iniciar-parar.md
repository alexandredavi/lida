---
issue: 21
epic: 7
slug: timer-iniciar-parar
status: design
---

# #21 — Iniciar e parar o timer

> Épico: #7 Apontar horas · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional, **quero** iniciar e parar um timer num projeto, **para** registrar as horas enquanto trabalho, sem fazer conta depois.

### Contexto

CAP-4: só um timer rodando por profissional por vez. Ao parar, o timer vira um apontamento com a duração medida.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-21.1 — Inicia o timer

```gherkin
Cenário: Inicia o timer
  Dado que estou alocada no projeto Portal
  Quando inicio o timer no Portal
  Então vejo o tempo correndo a partir de 00:00:00
```

#### AC-21.2 — Para o timer e gera apontamento

```gherkin
Cenário: Para o timer e gera apontamento
  Dado que o timer está rodando no Portal há 45 minutos
  Quando paro o timer e informo a descrição Ajuste no layout
  Então um apontamento de 0h45 aparece na minha lista de hoje
```

#### AC-21.3 — Só um timer por vez

```gherkin
Cenário: Só um timer por vez
  Dado que o timer está rodando no Portal
  Quando tento iniciar um timer em outro projeto
  Então vejo o aviso de que já há um timer rodando no Portal
  E o timer do Portal continua rodando
```

#### AC-21.4 — Timer continua após recarregar

```gherkin
Cenário: Timer continua após recarregar
  Dado que o timer está rodando no Portal
  Quando recarrego a página
  Então o timer continua mostrando o tempo desde o início
```

### Fora de escopo

- Pausar e retomar o mesmo timer
- Lembrete de timer esquecido ligado

## Design

### Rotas
- `/horas` — a tela de horas da #20, que já é real. Sem `?estado=`, ela segue igual, sem timer. Com `?estado=`, a coluna da esquerda ganha duas abas, **Timer** (aberta) e **Lançar à mão** (o formulário da #20). Uma aba por vez deixa uma só ação principal à vista. A aba Timer é o cartão de ponto, a assinatura do DS. Parado, ele mostra "Nenhum timer rodando", o relógio em 00:00:00 (apagado), o campo Projeto e **Iniciar timer**. Rodando, mostra "Rodando · cliente", o nome do projeto, o tempo grande, o campo "O que você está fazendo" e **Parar timer**. Embaixo, separado por uma linha, fica "Começar em outro projeto" com **Iniciar**. A lista "Suas horas" à direita é a da #20. Na simulação, a pessoa é a profissional Juliana Toledo; os links levam `&como=profissional` para o cabeçalho também mostrá-la.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-21.1 | `/horas?estado=padrao&como=profissional` | Na aba Timer, escolha Portal de pedidos em Projeto e clique em Iniciar timer. O cartão passa a "Rodando · Cervejaria Serra Azul / Portal de pedidos" e o relógio corre a partir de 00:00:00 |
| AC-21.2 | `/horas?estado=rodando&como=profissional` | O timer já corre no Portal de pedidos há 00:45:12. Escreva Ajuste no layout em "O que você está fazendo" e clique em Parar timer. O aviso diz "Timer parado em 00:45:… 0h45 lançadas em Portal de pedidos, <hoje>." e o apontamento de 0h45 entra, em destaque, no grupo de hoje da lista. Sem descrição, o campo diz "Escreva o que você fez. O timer continua contando." e nada para |
| AC-21.3 | `/horas?estado=rodando&como=profissional` | Em "Começar em outro projeto", escolha Loja virtual e clique em Iniciar. O aviso diz "Já há um timer rodando em Portal de pedidos" / "Pare esse timer antes de iniciar outro. Ele continua contando." e o relógio do Portal segue correndo |
| AC-21.4 | `/horas?estado=rodando&como=profissional` (ou `padrao`, depois de iniciar) | Com o timer rodando, recarregue a página (F5). O relógio volta mostrando o tempo desde o início, sem zerar. A descrição já digitada também fica. Na simulação, o início fica no localStorage do navegador; na tela real, fica no banco |

### Estados
| Estado | URL |
|---|---|
| Padrão (timer parado) | `/horas?estado=padrao&como=profissional` |
| Rodando (Portal de pedidos há 00:45:12) | `/horas?estado=rodando&como=profissional` |
| Vazio (sem projeto ativo: sem timer nem formulário, AC-20.4) | `/horas?estado=vazio&como=profissional` |
| Carregando | `/horas?estado=carregando&como=profissional` |
| Erro | `/horas?estado=erro&como=profissional` |

Parar com menos de um minuto não lança nada: o aviso diz "Timer parado em 00:00:41. Menos de um minuto não vira apontamento: nada foi lançado." Esse caso não tem URL própria; basta iniciar e parar logo em seguida.

### Componentes do DS
`Card` (o cartão de ponto, uma unidade), `Tabs` (Timer e Lançar à mão), `Select`, `Input`, `Label`, `Button` (Iniciar e Parar timer no tamanho `lg`, Iniciar em outro projeto em `outline`), `Separator` e `Alert` (o aviso de só um timer, na variante padrão). Novos: nenhum.

### Componentes do produto
Reusados: `EstadoVazio`, `CarregandoLista` e `AvisoDeErro` de `src/components/estados/`, e da área `horas/` a `TelaHoras`, o `FormApontamento` e a `ListaDeApontamentos` da #20. A `TelaHoras` ganhou a prop `timer`, que só a simulação passa. Com ela, a tela mostra as abas e o apontamento gerado entra na lista em memória.

Novos, todos na área `src/components/horas/`, porque nenhuma outra área tem timer:
- `cartao-de-ponto.tsx`: o timer parado e rodando.
- `outro-projeto.tsx`: a tentativa de iniciar outro timer (AC-21.3).
- `seletor-de-projeto.tsx`: o campo Projeto com rótulo e erro. O cartão e o outro-projeto o usam; o `FormApontamento` da #20 ficou como está para não mexer na tela real.
- `timer.ts`: regras puras (relógio hh:mm:ss, minutos arredondados, segundos desde o início, valor até agora).
- `timer-simulado.ts`: o timer guardado no localStorage e o relógio que bate a cada segundo, com `useSyncExternalStore`.

Movidos para `comum/`: nenhum.

### Mocks
- `src/lib/mocks/timer.ts`: o timer que já corre em `?estado=rodando` (Portal de pedidos, 00:45:12, sem descrição).
- Os projetos e as horas vêm dos mocks da #20 (`alocacoes.ts`, `projetos.ts`, `apontamentos.ts`).

Iniciar, parar e guardar o timer é em memória e no localStorage, sem tocar o banco nem a sessão. O /fsf:dev troca por dados reais:
- o timer da pessoa da sessão guardado no banco, com o início no servidor, e só um por pessoa;
- as server actions de iniciar e parar, com parar gravando o apontamento pela regra da #20;
- as regras de `timer.ts`, que vão para o domínio, com testes;
- as abas na tela real.

Depois disso, `timer-simulado.ts` e `src/lib/mocks/timer.ts` são apagados.

### Decisões para a spec técnica
- **Sem valor em R$ no cartão.** A assinatura do DS põe "R$ … até agora" abaixo do relógio, mas o Design da #18 decidiu que a profissional não vê valor, nem o próprio. Por decisão da pessoa revisora neste protótipo, o timer mostra só o tempo. O cartão já aceita o valor (`valorHoraCentavos`, hoje sempre `null`); a #26 o liga quando liberar o "meu valor".
- **Duração:** arredondada ao minuto mais próximo (00:45:12 → 0h45; 00:45:31 → 0h46). Abaixo de 30 segundos dá 0, e nada é lançado. É o "o timer da #21 arredonda para minuto ao salvar" da spec da #20.
- **Data do apontamento:** o dia de hoje em São Paulo, quando o timer para. Um timer que passa da meia-noite fica no dia em que parou. Fica para a spec técnica decidir se cai no dia do início.
- **Descrição:** escrita enquanto o timer corre e obrigatória para parar. Sem ela, o timer não para e continua contando.
- **Faturável:** o apontamento do timer é faturável em projeto com cliente e não faturável no interno. Marcar como não faturável fica para a edição (#22), para o cartão ter uma ação só.
- **Só um timer:** a tela troca Iniciar por Parar, e o "Começar em outro projeto" mostra a recusa. A barreira real é do servidor, por exemplo com um índice único por pessoa: assim, duas abas abertas também não iniciam dois timers.

### Autocrítica visual
Capturas de `/horas` nos cinco estados e em quatro roteiros, em desktop e celular, em duas rodadas: iniciar, parar com descrição, parar sem descrição e tentar outro projeto. A troca do valor por só o tempo veio depois da rodada 2: o lint, os tipos, o build e os testes rodaram de novo, sem uma terceira captura.
- Direto: o título do cartão parado dizia "Timer", igual à aba → virou "Nenhum timer rodando", que diz o estado.
- G8 / Direto: Iniciar timer ou Parar timer e Lançar horas ficariam juntos, dois botões primários → as abas deixam só um à vista; "Iniciar" em outro projeto é `outline`.
- Assinatura: o relógio em `font-mono text-6xl sm:text-7xl font-semibold tabular-nums` cabe na coluna do desktop e no celular de 390px sem cortar. Parado, ele fica em `text-muted-foreground`, e rodando, na cor do texto.
- Celular: "Começar em outro projeto" empilha o campo e o botão abaixo de `sm`; nada é cortado.
- Pendência do README do DS (coluna Valor da tabela da vitrine cortada em 390px): não se aplica aqui, porque o cartão do timer não tem tabela; a lista de horas da #20 já cabe no celular.
- G1–G7, G9–G17: não aparecem. Não há KPI, gradiente nem grade de três; os mocks são os do Estúdio Paineira, com durações quebradas.

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
