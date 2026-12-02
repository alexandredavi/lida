// Vitrine do Design System — gerada por /fsf:design-system. Rota: /design
// Mostra a assinatura do produto e os tokens e componentes do DS nos temas claro e escuro, lado a lado.
// Só usa tokens semânticos: a regra fsf-ds/no-raw-styles vale aqui também.
import type { Metadata } from "next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = { title: "Design System" };

const PRODUCT = "Lida";
const ASSINATURA =
  "O cartão de ponto: o tempo correndo, grande, em números tabulares, com o valor que ele já rendeu logo abaixo. É o Lida em uma linha: hora que vira dinheiro.";

// Apontamentos de hoje da profissional Renata Oliveira no projeto Portal de pedidos (Marmoraria Serrana),
// a R$ 79,40/h. Valores calculados: duração em horas × valor pago.
const APONTAMENTOS = [
  { inicio: "08:42", descricao: "Alinhamento com o financeiro da Serrana", duracao: "00:47:12", valor: "R$ 62,46" },
  { inicio: "10:05", descricao: "Ajuste no relatório de comissões", duracao: "02:13:40", valor: "R$ 176,89" },
];

// Assinatura: o elemento visual que é só deste produto (docs/design/README.md, seção Direção de arte).
function Assinatura() {
  return (
    <section aria-label="Assinatura" className="flex flex-col gap-6 rounded-lg border bg-card p-6 text-card-foreground">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Rodando · Marmoraria Serrana</p>
          <p className="font-heading text-lg font-semibold">Portal de pedidos</p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">Renata Oliveira · R$ 79,40/h</p>
      </div>

      <div className="flex flex-col gap-1">
        <p className="font-mono text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl">01:12:08</p>
        <p className="text-xl text-muted-foreground">
          <span className="font-mono tabular-nums">R$ 95,46</span> até agora
        </p>
      </div>

      <div>
        <Button size="lg">Parar timer</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="hidden sm:table-cell">Início</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead className="text-right">Duração</TableHead>
            <TableHead className="text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {APONTAMENTOS.map((a) => (
            <TableRow key={a.inicio}>
              <TableCell className="hidden tabular-nums sm:table-cell">{a.inicio}</TableCell>
              <TableCell className="whitespace-normal">{a.descricao}</TableCell>
              <TableCell className="text-right font-mono tabular-nums">{a.duracao}</TableCell>
              <TableCell className="text-right font-mono tabular-nums">{a.valor}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="hidden sm:table-cell" />
            <TableCell>Hoje, sem o timer</TableCell>
            <TableCell className="text-right font-mono tabular-nums">03:00:52</TableCell>
            <TableCell className="text-right font-mono tabular-nums">R$ 239,35</TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <p className="text-sm text-muted-foreground">{ASSINATURA}</p>
    </section>
  );
}

const SWATCHES: { token: string; className: string }[] = [
  { token: "background", className: "bg-background" },
  { token: "foreground", className: "bg-foreground" },
  { token: "primary", className: "bg-primary" },
  { token: "primary-foreground", className: "bg-primary-foreground" },
  { token: "secondary", className: "bg-secondary" },
  { token: "muted", className: "bg-muted" },
  { token: "muted-foreground", className: "bg-muted-foreground" },
  { token: "accent", className: "bg-accent" },
  { token: "destructive", className: "bg-destructive" },
  { token: "border", className: "bg-border" },
  { token: "card", className: "bg-card" },
  { token: "ring", className: "bg-ring" },
];

function Showcase({ theme }: { theme: "claro" | "escuro" }) {
  return (
    <section className={theme === "escuro" ? "dark" : undefined} aria-label={`Tema ${theme}`}>
      <div className="flex flex-col gap-8 rounded-lg border bg-background p-6 text-foreground">
        <header className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">Tema {theme}</h2>
          <Badge variant="outline">{theme}</Badge>
        </header>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {SWATCHES.map((s) => (
            <div key={s.token} className="flex flex-col gap-1">
              <div className={`h-12 rounded-md border ${s.className}`} />
              <span className="text-xs text-muted-foreground">{s.token}</span>
            </div>
          ))}
        </div>

        <Separator />

        <div className="flex flex-col gap-2">
          <p className="font-heading text-3xl font-semibold tracking-tight">Fechamento de novembro</p>
          <p className="font-heading text-xl font-medium">Marmoraria Serrana</p>
          <p className="text-sm">
            Renata Oliveira apontou 37h42 no Portal de pedidos. O valor pago aplicado é o vigente em cada data.
          </p>
          <p className="text-sm text-muted-foreground">Valores em reais, calculados pelas horas de cada apontamento.</p>
          <p className="flex flex-wrap gap-x-3 font-mono text-2xl font-semibold tabular-nums">
            <span className="whitespace-nowrap">37:42:15</span>
            <span className="whitespace-nowrap">R$ 2.993,71</span>
          </p>
        </div>

        <Separator />

        <div className="flex flex-wrap gap-2">
          <Button>Fechar novembro</Button>
          <Button variant="secondary">Ver pendências</Button>
          <Button variant="outline">Reabrir mês</Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="destructive">Excluir apontamento</Button>
          <Button variant="link">Ver histórico de valores</Button>
          <Button disabled>Fechar dezembro</Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge>Fechado</Badge>
          <Badge variant="secondary">Aberto</Badge>
          <Badge variant="outline">Não faturável</Badge>
          <Badge variant="destructive">Sem valor hora</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Lançar horas</CardTitle>
              <CardDescription>Portal de pedidos · 02/12/2026</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Label htmlFor={`descricao-${theme}`}>Descrição</Label>
              <Input id={`descricao-${theme}`} placeholder="Ex.: Revisão da tela de pedidos" />
            </CardContent>
            <CardFooter>
              <Button size="sm">Salvar apontamento</Button>
            </CardFooter>
          </Card>
          <div className="flex flex-col gap-3">
            <Alert>
              <AlertTitle>Timer parado em 01:12:08</AlertTitle>
              <AlertDescription>O apontamento entrou no Portal de pedidos de hoje.</AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <AlertTitle>Novembro tem 2 pendências</AlertTitle>
              <AlertDescription>Defina o valor pago de Caio Mendes no Portal de pedidos para fechar o mês.</AlertDescription>
            </Alert>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function DesignPage() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-6">
      <div>
        <p className="text-sm text-muted-foreground">Design System</p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{PRODUCT}</h1>
      </div>
      <Assinatura />
      <div className="grid gap-6 lg:grid-cols-2">
        <Showcase theme="claro" />
        <Showcase theme="escuro" />
      </div>
    </main>
  );
}
