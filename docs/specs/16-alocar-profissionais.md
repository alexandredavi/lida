---
issue: 16
epic: 5
slug: alocar-profissionais
status: design
---

# #16 — Alocar profissionais no projeto

> Épico: #5 Clientes e projetos · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** gestor financeiro, **quero** escolher quais profissionais atuam em cada projeto, **para** que cada pessoa só aponte horas onde trabalha.

### Contexto

CAP-2: profissional só aponta horas nos projetos em que está alocado. Só pessoas ativas podem ser alocadas.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-16.1 — Aloca profissional

```gherkin
Cenário: Aloca profissional
  Dado que Ana é profissional ativa e o projeto Portal existe
  Quando aloco Ana no projeto Portal
  Então Ana aparece entre as pessoas do projeto Portal
```

#### AC-16.2 — Remove alocação

```gherkin
Cenário: Remove alocação
  Dado que Ana está alocada no projeto Portal
  Quando removo Ana do projeto Portal
  Então Ana não aparece mais entre as pessoas do projeto Portal
```

#### AC-16.3 — Pessoa inativa não é alocada

```gherkin
Cenário: Pessoa inativa não é alocada
  Dado que Ana está inativa
  Quando escolho quem alocar no projeto Portal
  Então Ana não aparece entre as opções
```

### Fora de escopo

- Definir valor hora na alocação (CAP-3)
- Alocação com data de início e fim

## Design

### Rotas
- `/projetos/[id]` — nova: a página de um projeto. Caminho (Projetos / cliente), nome, cliente ou "Projeto interno", data de cadastro e a seção **Pessoas no projeto**: o formulário de alocar (ação principal **Alocar no projeto**) e a tabela de quem está alocado (pessoa, papel, alocada em, **Remover**). "Arquivar projeto" (#17) fica em `outline` no cabeçalho.
- `/projetos` e `/clientes/[id]` — na simulação, o nome do projeto passa a ser um link para `/projetos/[id]`. Sem `?estado=`, as duas telas seguem como estão (a página do projeto ainda não existe com dados reais).

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-16.1 | `/projetos/p-portal-pedidos?estado=padrao` | Em Pessoa, escolha Ana Paula Ferreira e clique em Alocar no projeto. Ela entra na tabela e a frase "Ana Paula Ferreira agora está em Portal de pedidos e já pode apontar horas aqui." aparece |
| AC-16.2 | `/projetos/p-portal-pedidos?estado=padrao` | Clique em Remover na linha de Caio Mendes. Ele sai da tabela e a frase "Caio Mendes saiu de Portal de pedidos." aparece |
| AC-16.3 | `/projetos/p-prontuario?estado=padrao` | Abra Pessoa: só aparecem pessoas ativas e ainda fora do projeto (Bruno Carvalho, Caio Mendes, Juliana Toledo, Letícia Prado, Rafael Okamoto). Otávio Nunes (inativo) e Fernanda Siqueira (convite pendente) não aparecem. A frase abaixo do campo explica a regra |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/projetos/p-portal-pedidos?estado=padrao` |
| Vazio | `/projetos/p-portal-pedidos?estado=vazio` |
| Carregando | `/projetos/p-portal-pedidos?estado=carregando` |
| Erro | `/projetos/p-portal-pedidos?estado=erro` |
| Projeto arquivado (#17) | `/projetos/p-rotulos-inverno?estado=padrao` |

Sem ninguém para alocar (todas as pessoas ativas já estão no projeto): o campo fica desabilitado e a frase diz "Todas as pessoas ativas do time já estão neste projeto." Aparece depois de alocar as quatro pessoas livres no Portal de pedidos.

### Componentes do DS
`Select`, `Label`, `Button` (padrão para Alocar, `ghost` para Remover, `outline` para Arquivar), `Table`, `Badge` (Inativo, Arquivado), `Alert` (projeto arquivado), `Skeleton`. Novos: nenhum.

### Mocks
`src/lib/mocks/alocacoes.ts`: o time do Estúdio Paineira (`TIME_SIMULADO`: sete ativos, um inativo e um convite pendente) e as alocações por projeto (`ALOCACOES_SIMULADAS`). As regras em memória (`pessoasParaAlocar`) estão em `src/components/projetos/simulacao.ts`. O /fsf:dev troca tudo por dados reais e apaga a simulação.

### Decisões para a spec técnica
- Só pessoas com situação **ativo** entram nas opções. Convite pendente fica de fora, porque a pessoa ainda não entra no Lida para apontar.
- Uma pessoa já alocada que depois foi desativada (#13) **continua** na tabela do projeto, com o Badge Inativo, e pode ser removida. Ela só não volta às opções. Exemplo: Otávio Nunes no Prontuário integrado.
- Gestor também pode ser alocado (aponta horas como qualquer pessoa).
- Projeto arquivado (#17): a seção de pessoas fica só para leitura (sem alocar nem remover).
- Remover não pede confirmação: é reversível (aloca de novo) e as horas já apontadas continuam no histórico.

### Autocrítica visual
Capturas de `/projetos/[id]` (padrão, vazio, carregando, erro, arquivado e arquivado com o cliente) e dos roteiros alocar, remover e abrir as opções, em desktop e celular, em duas rodadas.
- Direto — no roteiro de alocar, a lista de opções vinha na ordem do time (Bruno primeiro) → passou a ser alfabética, como as outras listas do Lida.
- AC-16.3 — a lista aberta do `Select` fecha quando a captura de página inteira é tirada; a prova é o passo `ver "Letícia Prado"` do roteiro (só existe nas opções) e o código de `pessoasParaAlocar`.
- G4 — o aviso de projeto arquivado é um `Alert` (mensagem que pede atenção, como diz o DS), não um card de enfeite.
- G1, G2, G3, G5, G6, G7, G8, G9, G12, G13, G14, G15, G16, G17 — não aparecem. Uma ação principal por estado: Alocar (ativo) ou Desarquivar (arquivado).

## Técnica

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
