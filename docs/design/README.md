# Design System — Lida

> Gerado por `/fsf:design-system` em 2026-12-02 a partir do [discovery](../product/discovery.md). Vitrine: rota `/design`. Aprovado quando o PR é mergeado.

## 1. Identidade

- **Preciso:** o Lida mexe com o pagamento das pessoas. Horas e valores aparecem sempre do mesmo jeito, alinhados e sem arredondamento escondido.
- **Sereno:** o fechamento do mês já é tenso. A interface não grita: neutros levemente esverdeados, cor só onde há ação, sem sombra decorativa.
- **Direto:** a persona principal (P1, gestor financeiro) quer fechar o mês e seguir. Cada tela tem uma ação principal e textos que dizem o que aconteceu.

**Tom de voz:** frases curtas, no presente, sem exclamação e sem jargão. Diz o fato e o próximo passo ("Novembro tem 2 pendências. Defina o valor pago de Caio Mendes no Portal de pedidos para fechar o mês.").

### Regras da personalidade

| Adjetivo | Regra na tela |
|---|---|
| Preciso | Horas e valores sempre em `font-mono tabular-nums`, alinhados à direita em tabelas; reais com 2 casas (R$ 1.287,40); durações em hh:mm:ss |
| Sereno | No máximo um elemento em cor primária por área da tela; nada de `shadow-*` decorativo; seções separadas por espaço e `Separator`, não por card |
| Direto | Uma ação principal (`Button` padrão) por tela; as outras em `secondary`, `outline` ou `ghost`; mensagens sem "Sucesso!" ou "Ops!" |

### Direção de arte

- **Referência:** o livro-caixa pautado (linhas finas, colunas de valores alinhadas, tinta verde-escura) e o cartão de ponto de fábrica (o relógio grande e mecânico, números que não dançam).
- **Anti-referência:** nunca parece um dashboard SaaS de growth, com gradiente, cards de KPI no topo e gráficos de enfeite.
- **Assinatura:** o **cartão de ponto**. O tempo correndo, grande (`font-mono text-6xl sm:text-7xl font-semibold tabular-nums`), com o valor que ele já rendeu logo abaixo (`text-xl text-muted-foreground`, número em mono). Nasce do domínio: no Lida, hora vira dinheiro. Aparece na vitrine `/design` e no timer (story #21). Nas telas de fechamento e cobrança, o mesmo par tempo · valor aparece em menor escala (`text-2xl`).

## 2. Princípios

1. **O número é o produto.** Em caso de dúvida, a decisão que deixa horas e valores mais legíveis ganha.
2. **Conferir antes de pagar.** Toda tela de valor mostra de onde ele vem (horas × valor aplicado), não só o total.
3. **Uma coisa por vez.** Uma ação principal por tela; o resto espera.
4. **Denso, não apertado.** Densidade compacta para caber o mês na tela, com respiro entre grupos.

## 3. Cores

Neutros puxados para o matiz do primário (160) com croma baixo: papel levemente esverdeado, não branco puro.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--background` | `oklch(0.99 0.004 150)` | `oklch(0.17 0.01 160)` | Fundo da página |
| `--foreground` | `oklch(0.2 0.015 160)` | `oklch(0.96 0.006 150)` | Texto principal |
| `--card` | `oklch(1 0 0)` | `oklch(0.21 0.012 160)` | Superfície de um registro (apontamento, formulário) |
| `--popover` | `oklch(1 0 0)` | `oklch(0.21 0.012 160)` | Menus e diálogos |
| `--primary` | `oklch(0.48 0.09 160)` | `oklch(0.74 0.11 160)` | Verde-tinta: a ação principal da tela |
| `--primary-foreground` | `oklch(0.985 0.005 150)` | `oklch(0.18 0.02 160)` | Texto sobre o primário |
| `--secondary` | `oklch(0.955 0.008 150)` | `oklch(0.27 0.012 160)` | Ações secundárias |
| `--muted` | `oklch(0.96 0.006 150)` | `oklch(0.27 0.012 160)` | Fundos de apoio (rodapé de tabela) |
| `--muted-foreground` | `oklch(0.47 0.012 160)` | `oklch(0.72 0.012 150)` | Texto de apoio, rótulos, valor acumulado da assinatura |
| `--accent` | `oklch(0.94 0.02 160)` | `oklch(0.3 0.03 160)` | Hover e seleção |
| `--destructive` | `oklch(0.55 0.2 27)` | `oklch(0.7 0.19 22)` | Erro, pendência, excluir |
| `--border` / `--input` | `oklch(0.9 0.008 150)` | `oklch(1 0 0 / 10%)` / `15%` | Linhas do livro-caixa, bordas de campo |
| `--ring` | `oklch(0.62 0.09 160)` | `oklch(0.6 0.09 160)` | Foco |
| `--chart-1…5` | rampa `0.85 → 0.3`, matiz 160 | rampa `0.85 → 0.36`, matiz 160 | Gráficos, do mais claro ao mais escuro |
| `--radius` | `0.375rem` | — | Raio base |

Os tokens `--sidebar-*` seguem os equivalentes acima (`--sidebar-primary` = `--primary`).

### Contraste (WCAG)

| Par | Claro | Escuro | Mínimo |
|---|---|---|---|
| foreground / background | 17.54 | 17.02 | 4.5 |
| card-foreground / card | 18.03 | 15.75 | 4.5 |
| popover-foreground / popover | 18.03 | 15.75 | 4.5 |
| primary-foreground / primary | 5.98 | 8.51 | 4.5 |
| secondary-foreground / secondary | 13.97 | 13.37 | 4.5 |
| muted-foreground / muted | 6.05 | 6.07 | 4.5 |
| muted-foreground / background | 6.59 | 7.73 | 4.5 |
| accent-foreground / accent | 13.37 | 12.00 | 4.5 |
| destructive / background | 5.22 | 6.54 | 3 |

## 4. Tipografia

- **IBM Plex Sans** (`--font-sans`, pesos 400, 500, 600 e 700): nasceu de documentação de engenharia; é sóbria, tem números tabulares e lê bem em PT-BR com acentos. Também é a fonte de títulos (`--font-heading`).
- **IBM Plex Mono** (`--font-mono`, pesos 400, 500 e 600): o relógio da assinatura e toda coluna de horas e valores.

| Nível | Classe | Onde |
|---|---|---|
| Assinatura | `font-mono text-6xl sm:text-7xl font-semibold` | Timer rodando |
| Título de página | `font-heading text-3xl font-semibold tracking-tight` (30px) | Um por tela |
| Total | `font-mono text-2xl font-semibold` | Total do fechamento ou da cobrança |
| Seção | `font-heading text-xl font-medium` | Cliente, período |
| Subtítulo | `font-heading text-lg font-semibold` | Projeto, card |
| Corpo | `text-sm` (14px) | Texto, células de tabela |
| Apoio | `text-xs` / `text-sm text-muted-foreground` | Rótulos, legendas |

O título (30px) tem mais que o dobro do corpo (14px). Horas e valores: sempre `tabular-nums`.

## 5. Forma e espaço

- `--radius: 0.375rem` (sóbrio): `rounded-sm` ≈ 3.6px, `rounded-md` ≈ 4.8px, `rounded-lg` = 6px, `rounded-xl` ≈ 8.4px.
- **Densidade compacta:** botões no tamanho padrão do shadcn (`h-8`), tabelas com o espaçamento padrão e corpo em `text-sm`.
- **Espaçamento:** `gap-2` dentro de um grupo (rótulo e campo), `gap-4` entre itens relacionados, `gap-6` entre blocos de uma tela, `gap-8` entre seções.

## 6. Componentes

| Componente | Quando usar |
|---|---|
| `Button` | Ações. Padrão para a ação principal da tela (uma só); `secondary`, `outline` e `ghost` para as outras; `destructive` para excluir; `link` para navegar a um detalhe |
| `Table` | Toda lista de apontamentos, fechamento e cobrança. Valores e durações à direita, em mono; total no `TableFooter` |
| `Card` | Uma unidade: um formulário de apontamento, um registro. Nunca card dentro de card |
| `Input`, `Textarea`, `Label`, `Select` | Formulários (descrição, duração, projeto, valor hora) |
| `Badge` | Estado: Aberto, Fechado, Não faturável, Sem valor hora |
| `Alert` | Mensagem que pede atenção na tela (pendência do mês, timer parado) |
| `Dialog` | Confirmação de ação irreversível (excluir, fechar ou reabrir o mês) |
| `DropdownMenu` | Ações secundárias de uma linha (editar, excluir, arquivar) |
| `Tabs` | Alternar visões da mesma entidade (ex.: projetos e pessoas de um cliente) |
| `Tooltip` | Explicar um valor calculado (qual valor hora foi aplicado) |
| `Sonner` (toast) | Confirmação rápida de uma ação feita ("Apontamento salvo") |
| `Skeleton` | Carregamento de tabelas e totais |
| `Separator` | Separar seções sem usar card |

## 7. Regras

- Use só tokens semânticos (`bg-primary`, `text-muted-foreground`, `rounded-lg`). A regra `fsf-ds/no-raw-styles` barra no lint cores da paleta crua, valores arbitrários de cor, espaçamento, fonte e raio, e cor em `style={{}}`.
- Antes de criar um componente novo, combine os de `src/components/ui`. Se um componente novo for necessário, ele entra em `src/components/` e é justificado na seção Design da spec.
- Um token novo é uma mudança de DS: entra em `globals.css` (claro e escuro), passa pelo contraste e é documentado aqui.
- As telas seguem o guia anti-genérico da fábrica (clichês G1–G17). Quebrar um item pede um motivo do discovery, escrito na seção Design da spec.

## 8. Autocrítica visual

Capturas da vitrine `/design` em desktop e celular (Chrome), em duas rodadas.

- G10 — Geist veio no template → trocada por IBM Plex Sans + Mono (escolha registrada acima).
- G14/G16 — a vitrine do template usava "Título de página", "Digite algo" e "R$ 1.234,56" → trocados por textos e valores do domínio (Fechamento de novembro, R$ 2.993,71, durações quebradas).
- Preciso — no celular, o total "37:42:15 · R$ 2.993,71" quebrava entre "R$" e o número → tempo e valor viraram dois blocos que não quebram por dentro.
- Preciso — no celular, as colunas Duração e Valor da tabela da assinatura ficavam fora da tela → descrição passou a quebrar linha e a coluna Início some abaixo de `sm`. **Ainda pendente:** na largura de 390px, a coluna Valor continua cortada por poucos pixels e a tabela rola na horizontal. Resolver no protótipo do timer (#21), por exemplo com menos padding no card abaixo de `sm`.
- Assinatura — o "até agora" em mono parecia código → só o número ficou em mono; o texto voltou para a Plex Sans.
- G1, G2, G3, G5, G6, G7, G12, G13, G15, G17 — não aparecem.
