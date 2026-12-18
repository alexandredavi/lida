---
issue: 19
epic: 6
slug: reajustar-valor-hora
status: design
---

# #19 — Reajustar valor a partir de uma data

> Épico: #6 Valor hora por profissional e projeto · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** registrar um novo valor hora a partir de uma data, **para** que reajustes não mudem os meses passados.

### Contexto

CAP-3: um novo valor vale a partir da sua data; não pode haver dois valores do mesmo tipo vigentes na mesma data para o mesmo profissional e projeto.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-19.1 — Registra reajuste

```gherkin
Cenário: Registra reajuste
  Dado que Ana tem valor pago de R$ 80,00 no Portal desde 01/12/2026
  Quando registro valor pago de R$ 90,00 a partir de 01/02/2027
  Então o histórico mostra R$ 80,00 de 01/12/2026 a 31/01/2027
  E mostra R$ 90,00 a partir de 01/02/2027
```

#### AC-19.2 — Mesma data em conflito

```gherkin
Cenário: Mesma data em conflito
  Dado que Ana tem valor pago no Portal a partir de 01/02/2027
  Quando tento registrar outro valor pago para Ana no Portal a partir de 01/02/2027
  Então vejo a mensagem de que já existe valor pago vigente nessa data
```

### Fora de escopo

- Reajuste em lote para vários profissionais

## Design

Prototipada junto com a #18: as telas são as mesmas. Esta seção diz só o que é da #19.

### Rotas
- `/projetos/[id]/pessoas/[pessoaId]` (da #18) — o reajuste é o mesmo formulário de "Registrar um valor novo", com uma data posterior. O **Histórico** é uma tabela só, com uma seção por tipo (Valor pago, Valor cobrado) e, em cada uma, do valor mais novo para o mais antigo: a vigência ("02/06/2026 a 31/01/2027" ou "a partir de 01/02/2027"), a situação (Badge **Em vigor** ou **Programado**; o encerrado fica sem Badge e com o valor em `text-muted-foreground`) e o valor por hora em mono, à direita. Em "Em vigor hoje", um reajuste já registrado para depois aparece embaixo do valor: "Passa para R$ 78,40 em 01/01/2027".
- `/projetos/[id]` (da #16) — embaixo do valor em vigor de Pago/h ou Cobrado/h, o reajuste programado em letra menor ("R$ 78,40 em 01/01/2027").

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-19.1 | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=padrao` | Juliana Toledo tem valor pago de R$ 84,50 desde 02/06/2026. Preencha Valor pago por hora 90,00 e A partir de 01/02/2027 e clique em Registrar valor. No Histórico, Valor pago mostra R$ 84,50 de 02/06/2026 a 31/01/2027 e R$ 90,00 a partir de 01/02/2027 (Programado). Um histórico com reajuste já vencido: `/projetos/p-loja-serra-azul/pessoas/m-juliana-toledo?estado=padrao` |
| AC-19.2 | `/projetos/p-portal-pedidos/pessoas/m-rafael-okamoto?estado=padrao` | Rafael Okamoto já tem valor pago a partir de 01/01/2027. Preencha Valor pago por hora 80,15 e A partir de 01/01/2027 e clique em Registrar valor: o campo mostra "Já existe valor pago vigente a partir de 01/01/2027. Escolha outra data." e nada é registrado |

### Estados
| Estado | URL |
|---|---|
| Padrão (um tipo com reajuste programado) | `/projetos/p-portal-pedidos/pessoas/m-rafael-okamoto?estado=padrao` |
| Histórico com reajuste já vencido | `/projetos/p-loja-serra-azul/pessoas/m-juliana-toledo?estado=padrao` |
| Vazio | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=vazio`: o Histórico diz "Nenhum valor registrado para Juliana Toledo em Portal de pedidos…" |
| Carregando | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=carregando` |
| Erro | `/projetos/p-portal-pedidos/pessoas/m-juliana-toledo?estado=erro` |

### Componentes do DS
Os da #18. O Histórico usa `Table` com um `TableBody` por tipo, como as seções por cliente de `/projetos` (#15), e `Badge` para a situação. Novos: nenhum.

### Mocks
Os da #18 (`src/lib/mocks/valores-hora.ts` e `src/components/projetos/valores.ts`). Da #19: o reajuste programado do Rafael Okamoto no Portal de pedidos (01/01/2027) e o reajuste de março de 2026 da Juliana Toledo na Loja virtual. `historico()` calcula o fim de cada período como a véspera do valor seguinte do mesmo tipo, e `registrarValores()` recusa o mesmo tipo com a mesma data de início. O /fsf:dev troca por dados reais e apaga a simulação.

### Decisões para a spec técnica
- Conflito (AC-19.2) é **o mesmo tipo com a mesma data de início**. Uma data posterior a um valor existente não é conflito: encerra o anterior na véspera (AC-19.1). O fim de um período não é guardado, é calculado do valor seguinte, então "dois valores vigentes na mesma data" nunca acontece.
- Uma data **anterior** ao primeiro valor, ou entre dois valores, também é aceita e entra no histórico no lugar certo. Isso muda o valor de horas já apontadas nesse período: a spec decide se avisa ou se barra a data de um mês já fechado (#24).
- A mensagem do conflito diz o tipo e a data e pede outra data. Ela não oferece trocar o valor: corrigir um valor registrado está em aberto (veja a #18).
- O reajuste futuro aparece como **Programado** no histórico e como "Passa para … em …" no valor em vigor, para o gestor conferir antes de a data chegar.

### Autocrítica visual
A mesma rodada da #18 (veja lá): o histórico entrou nas capturas de padrão, vazio, pessoa inativa e projeto interno e nos roteiros de reajuste e conflito, em desktop e celular.
- Preciso — no celular, o período quebrava em três linhas → não quebra por dentro, e a situação vai para baixo dele.
- G1–G17 — não aparecem.

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
