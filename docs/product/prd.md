# PRD — Lida

> Gerado por `/fsf:prd` em 2026-12-02 a partir de [discovery.md](discovery.md). Aprovado quando o PR deste arquivo é mergeado.

## 1. Visão

O Lida é o lugar onde a empresa registra o tempo de trabalho e de onde sai, sem planilha, o fechamento do mês: quanto pagar a cada profissional e quanto cobrar de cada cliente. Para o gestor financeiro (P1), o fechamento deixa de ser retrabalho. Para o profissional (P2), apontar horas leva segundos e o valor do mês fica visível.

## 2. Objetivos do MVP e métricas de sucesso

| Objetivo | Métrica | Meta | Como medir |
|---|---|---|---|
| Tirar o fechamento da planilha (**métrica principal**) | Fechamentos mensais feitos 100% no Lida, sem planilha, e tempo gasto em cada um | 2 primeiros fechamentos 100% no Lida, cada um em até 1 hora | Gestor registra o tempo do fechamento e confirma que não usou planilha |
| Ter horas confiáveis | Profissionais ativos com horas apontadas até o último dia útil do mês | ≥ 90% | Relatório do Lida no último dia útil |
| Pagar certo | Correções de valor pago depois do fechamento | 0 | Registro de correções do financeiro |

## 3. Personas atendidas

- **P1 — Gestor financeiro (principal do MVP):** configura clientes, projetos, profissionais e valores hora; fecha o mês.
- **P2 — Profissional:** aponta as próprias horas e vê o próprio valor do mês.

## 4. Escopo do MVP — capacidades

### CAP-1 — Time e acesso

- **Job atendido:** base de todos os jobs (1 a 4)
- **Descrição:** o gestor cadastra os profissionais e convida cada um a entrar no Lida com uma conta própria. Cada pessoa tem um papel: gestor ou profissional.
- **Regras de negócio:**
  - Só entra quem foi convidado por um gestor; não há cadastro aberto.
  - Gestor vê e edita tudo. Profissional vê e edita só os próprios apontamentos e vê só o próprio valor a receber.
  - Profissional desativado não entra mais nem aparece para novos apontamentos, mas o histórico dele é mantido.

### CAP-2 — Clientes e projetos

- **Job atendido:** jobs 1 e 2
- **Descrição:** o gestor cadastra clientes e os projetos de cada cliente, e define quais profissionais atuam em cada projeto.
- **Regras de negócio:**
  - Um projeto pertence a um cliente ou, sem cliente, é um **projeto interno** (trabalho do estúdio que não se cobra de ninguém). O projeto interno entra no fechamento do mês (pagamento ao profissional) e fica fora da cobrança por cliente.
  - Profissional só aponta horas nos projetos em que está alocado.
  - Cliente e projeto podem ser arquivados: somem das escolhas de apontamento, mas continuam nos relatórios de períodos passados.

### CAP-3 — Valor hora por profissional e projeto

- **Job atendido:** job 4
- **Descrição:** o gestor define, para cada profissional em cada projeto, dois valores hora: o **valor pago** ao profissional e o **valor cobrado** do cliente, cada um com data de início de vigência.
- **Regras de negócio:**
  - Valores em reais (R$), com centavos.
  - Um novo valor vale a partir da sua data de início; apontamentos anteriores mantêm o valor vigente na data deles, ou seja, reajustes não reescrevem o passado.
  - Não pode haver dois valores do mesmo tipo vigentes na mesma data para o mesmo profissional e projeto.
  - Profissional alocado num projeto sem valor vigente pode apontar, mas o fechamento sinaliza a pendência em vez de calcular com zero.

### CAP-4 — Apontar horas

- **Job atendido:** job 3
- **Descrição:** o profissional registra o tempo trabalhado num projeto, iniciando e parando um timer ou lançando manualmente data e duração, com uma descrição curta. Pode marcar o apontamento como **não faturável**.
- **Regras de negócio:**
  - Todo apontamento tem profissional, projeto, data, duração e descrição.
  - Apontamento não faturável entra no pagamento do profissional e fica fora da cobrança do cliente.
  - Só um timer rodando por profissional por vez.
  - Depois que o período é fechado (CAP-5), os apontamentos daquele período não podem mais ser alterados pelo profissional.

### CAP-5 — Fechamento de pagamento

- **Job atendido:** job 1
- **Descrição:** o gestor escolhe um período (mês) e vê, para cada profissional, as horas por projeto, o valor pago aplicado e o total a pagar. Ao conferir, fecha o período.
- **Regras de negócio:**
  - Total a pagar = soma de (horas × valor pago vigente na data do apontamento), incluindo as horas não faturáveis.
  - Pendências (apontamento sem valor vigente) aparecem destacadas e impedem o fechamento até serem resolvidas.
  - Um período fechado congela os valores calculados; só um gestor pode reabri-lo.
  - O profissional vê o próprio total do período, aberto ou fechado.

### CAP-6 — Cobrança por cliente

- **Job atendido:** job 2
- **Descrição:** o gestor escolhe um cliente e um período e vê as horas por projeto e por profissional, com o valor a cobrar e a descrição de cada apontamento, como comprovação para o cliente.
- **Regras de negócio:**
  - Valor a cobrar = soma de (horas faturáveis × valor cobrado vigente na data do apontamento).
  - Apontamentos não faturáveis não aparecem na cobrança.
  - O valor pago aos profissionais nunca aparece nesta visão.

## 5. Fora de escopo (MVP)

| Item | Motivo | Quando volta |
|---|---|---|
| Aprovação de horas pelo gestor antes do fechamento | O fechamento (CAP-5) já é o ponto de conferência; aprovação item a item é um passo a mais | Se o primeiro fechamento mostrar muitas correções |
| Alerta de quem não apontou (job 5) | Dá para ver no fechamento; alerta ativo é conveniência | Depois do MVP, se a adesão ficar abaixo de 90% |
| Exportar fechamento e cobrança (PDF, planilha) | Visualizar na tela entrega a proposta de valor | Logo após o MVP, se o cliente exigir anexo |
| Integrações (ERP, emissão de nota, importação do Clockify) | Nenhuma é necessária para fechar o mês | A definir, conforme a pergunta em aberto do discovery |
| App mobile | O uso previsto é no navegador do computador | Se os profissionais pedirem apontamento fora do computador |
| Impostos, descontos e folha CLT | O valor a pagar é horas × valor hora (premissa do discovery) | Não previsto |

## 6. Requisitos não funcionais

- **Login próprio do Lida:** cada pessoa tem uma conta exclusiva do Lida, sem depender da conta corporativa (Google ou Microsoft). A autenticação usa uma solução pronta e consolidada, e não é desenvolvida do zero. A escolha da solução fica para a spec.
- **Privacidade (LGPD):** valor hora e pagamento são dados sensíveis. As regras de visibilidade da CAP-1, CAP-5 e CAP-6 valem em qualquer tela, relatório ou chamada; nenhum profissional vê valores de outro.
- **Precisão:** valores em reais com 2 casas decimais e arredondamento só no total; horas guardadas em minutos.
- **Idioma e formato:** PT-BR, datas dd/mm/aaaa, moeda R$, fuso de Brasília.
- **Dispositivo:** navegador de computador; telas utilizáveis no celular, sem otimização dedicada.

## 7. Premissas e dependências

- Os profissionais são PJ ou freelancers pagos por hora, sem folha CLT (discovery, premissa 1).
- O fechamento é mensal (discovery, premissa 2).
- O valor a pagar não inclui impostos nem descontos (discovery, premissa 4).
- O cadastro inicial de profissionais, clientes, projetos e valores é feito à mão pelo gestor; não há importação da planilha atual no MVP.
- Depende de uma solução de autenticação pronta que permita convite por e-mail e conta própria.

## 8. Riscos

- **Construir em vez de comprar:** o Clockify já cobre valor hora por membro × projeto; o Lida precisa entregar um fechamento claramente mais simples para valer o esforço.
- **Adesão:** sem alerta de quem não apontou no MVP, o fechamento depende de cobrança manual da equipe.
- **Valor hora errado:** um valor com vigência errada gera pagamento errado; a CAP-5 mitiga isso exibindo o valor aplicado em cada linha.
- **Vazamento de valores:** uma falha de permissão expõe a remuneração de todos; as regras de visibilidade precisam de testes de aceite próprios.

## 9. Perguntas em aberto

- A cobrança precisa sair em PDF ou planilha para anexar à fatura do cliente? (Define quando volta a exportação.)
- O Lida vai precisar conversar com algum sistema (ERP, emissão de nota, Clockify já em uso)?
- Quantos gestores haverá? Todos veem todos os valores, ou é preciso separar por cliente?
