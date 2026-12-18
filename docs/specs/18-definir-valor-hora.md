---
issue: 18
epic: 6
slug: definir-valor-hora
status: design
---

# #18 — Definir valor pago e cobrado

> Épico: #6 Valor hora por profissional e projeto · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** definir o valor hora pago e o valor hora cobrado de um profissional num projeto, **para** que o Lida calcule pagamento e cobrança sem planilha.

### Contexto

CAP-3: valores em reais com centavos, cada um com data de início. Só gestores veem e definem valores.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-18.1 — Define os dois valores

```gherkin
Cenário: Define os dois valores
  Dado que Ana está alocada no projeto Portal
  Quando defino para Ana no Portal o valor pago de R$ 80,00 e o valor cobrado de R$ 150,00 a partir de 01/12/2026
  Então vejo os dois valores vigentes desde 01/12/2026
```

#### AC-18.2 — Valor inválido

```gherkin
Cenário: Valor inválido
  Dado que estou definindo o valor hora de Ana no Portal
  Quando informo o valor pago de R$ 0,00
  Então vejo a mensagem de que o valor precisa ser maior que zero
```

#### AC-18.3 — Sem valor definido

```gherkin
Cenário: Sem valor definido
  Dado que Ana está alocada no Portal sem valores definidos
  Quando abro as pessoas do projeto Portal
  Então vejo Ana marcada como sem valor hora
```

#### AC-18.4 — Profissional não vê valores

```gherkin
Cenário: Profissional não vê valores
  Dado que entrei como profissional
  Quando abro o projeto Portal
  Então não vejo valores hora de ninguém
```

### Fora de escopo

- Valor padrão por profissional ou por projeto
- Valor por tipo de atividade

## Design

### Rotas
- `/projetos/[id]` (da #16) — para o gestor, a tabela "Pessoas em …" ganha as colunas **Pago/h** e **Cobrado/h** com o valor em vigor hoje (só Pago/h em projeto interno, que não cobra de ninguém) e, embaixo do valor, um reajuste já registrado para depois ("R$ 78,40 em 01/01/2027", da #19). Quem está alocado sem valor em vigor ganha o Badge **Sem valor hora** (ou **Sem valor pago** / **Sem valor cobrado** quando falta um só) e "—" na coluna, e a linha de resumo diz quantos estão assim. O nome da pessoa leva à página de valor hora. No celular, as colunas de valor e a data de alocação saem e os valores vão para baixo do nome. A profissional vê a tabela como hoje, sem valor nenhum (AC-18.4).
- `/projetos/[id]/pessoas/[pessoaId]` (nova) — o valor hora de uma pessoa num projeto, só para o gestor. Três blocos separados por `Separator`: **Em vigor hoje** (os dois valores em `font-mono text-2xl`, com a data de início; sem valor, o Badge e o que isso causa no fechamento), o formulário **Definir o valor hora** / **Registrar um valor novo** (Valor pago por hora, Valor cobrado por hora e A partir de, com a ação principal **Definir valor hora** / **Registrar valor**) e o **Histórico** (#19). Projeto interno: só o valor pago. Projeto arquivado (#17) ou pessoa inativa (#13): só consulta, sem o formulário.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-18.1 | `/projetos/p-portal-pedidos/pessoas/m-caio-mendes?estado=padrao` | Caio Mendes ainda não tem valor no Portal de pedidos. Preencha Valor pago por hora 80,00, Valor cobrado por hora 150,00 e A partir de 01/12/2026 e clique em Definir valor hora. "Em vigor hoje" passa a mostrar R$ 80,00 e R$ 150,00 desde 01/12/2026, e os dois entram no Histórico |
| AC-18.2 | `/projetos/p-portal-pedidos/pessoas/m-caio-mendes?estado=padrao` | Preencha Valor pago por hora 0,00 e clique em Definir valor hora: o campo mostra "O valor pago precisa ser maior que zero." e nada é registrado |
| AC-18.3 | `/projetos/p-portal-pedidos?estado=padrao` | Na tabela de pessoas, Caio Mendes aparece com o Badge Sem valor hora e "—" em Pago/h e Cobrado/h; o resumo diz "1 sem valor hora" |
| AC-18.4 | `/projetos/p-portal-pedidos?estado=padrao&como=profissional` | A tela aparece como Juliana Toledo (profissional): a tabela de pessoas sem Pago/h, Cobrado/h, os Badges de valor e o link do nome. A página de valor hora com `&como=profissional` dá 404 |

### Estados
| Estado | URL |
|---|---|
| Projeto, visão do gestor | `/projetos/p-portal-pedidos?estado=padrao` |
| Projeto, visão da profissional | `/projetos/p-portal-pedidos?estado=padrao&como=profissional` |
| Projeto interno (só Pago/h) | `/projetos/p-interno-treinamento?estado=padrao` |
| Valor hora, padrão | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=padrao` |
| Valor hora, pessoa sem valor | `/projetos/p-portal-pedidos/pessoas/m-caio-mendes?estado=padrao` |
| Valor hora, projeto interno | `/projetos/p-interno-treinamento/pessoas/m-ana-ferreira?estado=padrao` |
| Valor hora, pessoa inativa (só consulta) | `/projetos/p-prontuario/pessoas/m-otavio-nunes?estado=padrao` |
| Vazio | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=vazio` (a pessoa sem nenhum valor). O vazio da página do projeto segue o da #16 |
| Carregando | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=carregando` |
| Erro | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=erro` |

### Componentes do DS
`Table` (pessoas e histórico), `Badge` (Sem valor hora, Em vigor, Programado, Inativo), `Input` e `Label` (valores e data), `Button`, `Separator`, `Skeleton`, `Alert` (erro, pelo `AvisoErroDaPagina`). Novos: nenhum. A data é um `Input` de texto com `dd/mm/aaaa` (o DS não tem seletor de data, e o campo nativo muda de formato conforme o navegador).

### Mocks
`src/lib/mocks/valores-hora.ts` — os valores pago e cobrado das pessoas alocadas nos projetos do Estúdio Paineira, em centavos e com data de início. No Portal de pedidos: Caio Mendes sem valor (AC-18.1 a 18.3), Juliana Toledo com os dois valores e Rafael Okamoto com um reajuste do valor pago programado para 01/01/2027 (#19). Tipos em `src/lib/types/valor-hora.ts`. As regras em memória (`valorEmVigor`, `valorProgramado`, `historico`, `lerReais`, `lerData`, `registrarValores`) estão em `src/components/projetos/valores.ts`. A página nova só existe fora da produção (`notFound()` em produção). O /fsf:dev troca tudo por dados reais e apaga a simulação.

`src/lib/formato.ts` ganhou `reais()`, `hojeIso()` e `dataDoIso()`, que ficam para os dados reais. O modo protótipo ganhou `?como=profissional` (`src/lib/prototipo.ts`, `src/proxy.ts` e o layout do grupo `(app)`; regra 7 de "Login e modo protótipo" em `docs/arquitetura.md`): a simulação mostra a tela como a profissional Juliana Toledo, para ver o AC-18.4 sem login.

### Decisões para a spec técnica
- Valor em centavos (inteiro), nunca em ponto flutuante. O campo aceita "84,50", "84,5", "84", "1.287,40" e "R$ 84,50".
- Uma página por pessoa no projeto, e não um `Dialog`: o DS reserva o `Dialog` para confirmar ação irreversível, e o histórico (#19) precisa de espaço.
- Um envio registra um ou os dois valores com a mesma data. É tudo ou nada: com erro em qualquer campo (valor zero, formato, data, conflito da #19), nenhum valor é registrado.
- Projeto interno não tem valor cobrado: nem coluna, nem campo, nem pendência.
- "Sem valor hora" é não ter valor **em vigor hoje** de algum tipo exigido. Uma pessoa com só um reajuste futuro também fica marcada. O Badge diz qual falta.
- A profissional não vê valor de ninguém, nem o próprio (AC-18.4): sem as colunas na página do projeto e com 404 na página de valor hora. O "meu valor do mês" é da #26. A barreira real é a do servidor, não a tela.
- Projeto arquivado e pessoa inativa: os valores ficam só para consulta.
- A data começa preenchida com hoje e aceita `dd/mm/aaaa` ou só os 8 dígitos. Data que não existe (31/02) é recusada.
- **Fica em aberto:** corrigir um valor registrado errado. Pela regra da #19, a mesma data não aceita outro valor do mesmo tipo, e nenhuma story deste épico edita ou exclui um valor. Sugestão para a spec: permitir excluir um valor que nenhum mês fechado usou (#24), ou registrar isso como story nova.

### Autocrítica visual
Capturas de `/projetos/[id]` (gestor, profissional, projeto interno) e de `/projetos/[id]/pessoas/[pessoaId]` em cada estado acima, mais os roteiros dos ACs (definir os dois valores, valor zero, reajuste, conflito de data), em desktop e celular, em duas rodadas.
- Preciso — no celular, as colunas Pago/h e Cobrado/h empurravam a tabela de pessoas para fora da tela (Cobrado/h e Remover cortados) → abaixo de `sm`, as colunas de valor e a data de alocação somem e os valores vão para baixo do nome, um por linha quando não cabem lado a lado.
- Preciso — no celular, o período do histórico quebrava em três linhas ("05/03/2025 / a / 28/02/2026") → o período não quebra por dentro e a situação (Em vigor, Programado) vai para baixo dele.
- G16 — valores redondos nos mocks (R$ 162,00, R$ 135,00, R$ 68,00) → R$ 163,40, R$ 134,70 e R$ 68,35.
- Direto — "alocada em" no subtítulo da página não serve para todo mundo (Caio, Rafael) → "no projeto desde"; "está inativo" → "Pessoa inativa: os valores de … ficam só para consulta"; o resumo "Abra a pessoa para definir" → "Clique no nome para definir".
- Sereno — o Badge Sem valor hora usa `destructive` (o DS dá esse papel à pendência); é o único elemento em cor de alerta da tabela, e a única ação primária da página de valor hora é o botão do formulário.
- G1–G15 e G17 — não aparecem. Os nomes do AC (Ana, Portal) viraram mocks do nicho (Caio Mendes, Juliana Toledo, Portal de pedidos).

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
