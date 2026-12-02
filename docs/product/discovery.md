# Discovery — Lida

> Gerado por `/fsf:discovery` em 2026-12-02. Aprovado quando o PR deste arquivo é mergeado.

## 1. Ideia original

> ferramenta de uso interno para minha empresa com o objetivo de apontamento de horas e visualizar valor a ser pago para cada profissional baseado em valor hora
> time tracker
>
> clientes
> projetos
> relatorios
> time

## 2. Problema

Todo mês, quem cuida do financeiro precisa juntar as horas de cada profissional e fazer duas contas com elas: **quanto pagar a cada pessoa** e **quanto cobrar de cada cliente**. Hoje as horas vivem em planilhas preenchidas por cada um. Juntá-las é manual, e o valor hora não é um número só: ele muda conforme o profissional e o projeto. Cada fechamento vira retrabalho de consolidar, conferir e multiplicar, com risco de pagar errado ou de não conseguir provar ao cliente as horas cobradas.

Sinal de que a dor é real: a própria empresa já mantém o processo em planilha e o fecha todo mês (resposta da entrevista).

## 3. Personas

### P1 — Gestor financeiro (principal)

- **Contexto:** fecha o mês da empresa: paga os profissionais e fatura os clientes.
- **Objetivo:** chegar rápido, sem erro, ao valor a pagar por profissional e ao valor a cobrar por cliente.
- **Frustração principal:** consolidar planilhas e aplicar o valor hora certo para cada par profissional × projeto.
- **Como resolve hoje:** planilha consolidada à mão no fim do mês.

### P2 — Profissional

- **Contexto:** trabalha em um ou mais projetos de clientes e é pago por hora.
- **Objetivo:** apontar as horas sem esforço e saber quanto vai receber.
- **Frustração principal:** preencher planilha depois do fato e não ter visibilidade do valor do mês.
- **Como resolve hoje:** preenche a sua planilha de horas e espera o fechamento.

## 4. Jobs to be done

1. Quando chega o fechamento do mês, quero ver quanto devo pagar a cada profissional, já calculado pelas horas e pelo valor hora de cada projeto, para pagar sem montar planilha e sem erro.
2. Quando vou cobrar um cliente, quero ver as horas por projeto no período e o valor correspondente, para faturar com comprovação.
3. Quando trabalho num projeto, quero apontar minhas horas em poucos segundos, para não precisar reconstruir o mês de memória.
4. Quando um profissional entra num projeto ou recebe reajuste, quero definir o valor hora dele naquele projeto a partir de uma data, para que os meses passados não mudem.
5. Quando confiro o mês, quero ver quem não apontou ou tem horas fora do padrão, para corrigir antes de pagar.

## 5. Alternativas e concorrentes

| Alternativa | Para quem | Pontos fortes | Lacunas | Fonte |
|---|---|---|---|---|
| Planilha (Excel/Google Sheets) | Pequenas equipes e prestadores por hora | Grátis, flexível, horas × valor hora numa fórmula | Consolidação manual, sem histórico de valor hora, fácil de errar e de esquecer de apontar | [Clockify — planilha de horas](https://clockify.me/pt/spreadsheet-time-tracking), [ClickUp — modelos](https://clickup.com/pt-BR/blog/457827/modelos-de-planilha-de-horas-trabalhadas-no-excel) |
| Clockify | Equipes de qualquer porte, plano grátis | Valor hora por membro, por projeto e por membro dentro do projeto; mudança de valor vale só para novas entradas | Valor de custo (o que pagar) separado do valor cobrado só nos planos pagos (validar); feito para cobrar clientes, não para fechar pagamento de profissionais | [Clockify — billable rates](https://clockify.me/help/projects/billable-rates), [preços](https://clockify.me/pricing) |
| Toggl Track | Equipes e agências | Valor hora em 5 níveis (workspace até tarefa) | Custo de mão de obra só no Premium; no Starter, mudar o valor reescreve o histórico | [Toggl — billable rates](https://support.toggl.com/billable-rates), [preços](https://toggl.com/track/pricing/) |
| Harvest | Agências e consultorias | Valor cobrado e valor de custo por pessoa, com data de vigência; margem por cliente e projeto | O custo por projeto vem da pessoa, de um valor único do projeto ou da tarefa, não da combinação pessoa × projeto; cobrança em dólar por usuário | [Harvest — cost rates](https://support.getharvest.com/hc/en-us/articles/360048687391), [preços](https://www.getharvest.com/pricing-plans) |
| Runrun.it | Empresas brasileiras de serviço | Nacional; cruza tempo apontado com faturamento e custos | Plataforma completa de gestão de tarefas, pesada para quem só quer horas e pagamento; informação de 2018 | [Baguete (2018)](https://www.baguete.com.br/noticias/runrun-it-tempo-e-dinheiro) — conhecimento do modelo — validar |

**Padrão que aparece:** as ferramentas de mercado são feitas para **cobrar o cliente**. O pagamento do profissional, com valor que muda por profissional × projeto e histórico preservado, ou fica nos planos caros ou não é suportado direto. A planilha resolve tudo, mas à mão.

## 6. Proposta de valor

Para o gestor financeiro que fecha o mês consolidando planilhas de horas para pagar profissionais e cobrar clientes, o **Lida** é um time tracker interno que calcula sozinho quanto pagar a cada profissional e quanto cobrar de cada cliente, com valor hora por profissional e projeto. Diferente da planilha e de ferramentas genéricas como Clockify e Harvest, ele é feito para o fechamento desta empresa: em PT-BR, em reais, sem custo por usuário e com os dados dentro de casa.

## 7. Nome

| Opção | Por que sim | Por que não |
|---|---|---|
| Lida | "A lida" é o trabalho do dia a dia; 2 sílabas, fácil de falar, sem marca conhecida na categoria | Não remete a dinheiro |
| Fecho | Remete ao fechamento do mês, o momento da dor | Também significa zíper ou trava |
| Pila | Gíria para dinheiro, curto e divertido | Regional (Sul) e informal |
| Tique | Som do relógio e o "tique" de marcar | Lembra "tique nervoso" |
| Conta o Tempo | Descreve o que faz | Longo (5 sílabas) e descritivo |

**Escolhido:** Lida.

## 8. Premissas e hipóteses

| # | Premissa | Como validar |
|---|---|---|
| 1 | Os profissionais são PJ ou freelancers pagos por hora, sem cálculo de folha CLT | Confirmar com o financeiro o tipo de contrato de cada pessoa |
| 2 | O fechamento é mensal | Ver a data e a frequência dos últimos pagamentos |
| 3 | Há dois valores por profissional × projeto: o que se paga ao profissional e o que se cobra do cliente | Revisar a planilha atual com o financeiro |
| 4 | O valor a pagar é horas × valor hora, sem impostos nem descontos dentro do Lida | Comparar 2 fechamentos recentes com o cálculo simples |
| 5 | Apontamento por timer e por lançamento manual cobre o uso | Observar como 3 profissionais apontam hoje |
| 6 | Uso no navegador do computador, em PT-BR e em reais | Perguntar a 3 profissionais onde apontariam |
| 7 | Só o gestor vê valores de todos; cada profissional vê só o seu | Validar com a liderança a política de visibilidade |
| 8 | A equipe tem dezenas de pessoas, não centenas | Contar os profissionais ativos |

## 9. Riscos

- **Construir em vez de comprar:** o Clockify já cobre valor hora por membro × projeto; o Lida precisa ser claramente mais simples ou melhor no fechamento para valer o esforço.
- **Adesão:** se os profissionais não apontarem em dia, o fechamento continua manual.
- **Dados sensíveis:** valor hora e pagamento de cada pessoa exigem controle de acesso rígido (LGPD).
- **Erro de cálculo:** um valor hora aplicado no período errado vira pagamento errado.
- **Escopo:** pressão para virar folha de pagamento, nota fiscal ou gestão de tarefas.

## 10. Perguntas em aberto

- As horas precisam de aprovação do gestor antes do pagamento?
- Existe hora não faturável (interna) que é paga ao profissional mas não cobrada do cliente?
- O relatório para o cliente precisa sair em PDF ou planilha para enviar junto da cobrança?
- O Lida precisa conversar com algum sistema (ERP, emissão de nota, Clockify já em uso)?
