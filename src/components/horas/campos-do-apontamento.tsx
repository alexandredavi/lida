"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ErrosDoApontamento } from "@/lib/textos-apontamento";
import { MensagemDoCampo } from "./mensagem-do-campo";

export type ValoresDoApontamento = {
  // dd/mm/aaaa
  data: string;
  duracao: string;
  descricao: string;
  naoFaturavel: boolean;
};

// Data, duração, descrição e "não faturável": os campos que lançar (#20) e corrigir (#22) um apontamento dividem.
// `prefixo` separa os ids quando as duas formas estão na página ao mesmo tempo. O projeto fica de fora: no
// lançamento ele é um Select; na correção ele é fixo.
export function CamposDoApontamento({
  prefixo,
  valores,
  aoMudar,
  erros,
  interno,
}: {
  prefixo: string;
  valores: ValoresDoApontamento;
  aoMudar: (valores: ValoresDoApontamento) => void;
  erros: ErrosDoApontamento;
  // Projeto sem cliente: nada é cobrado, então a caixa "não faturável" não se aplica.
  interno: boolean;
}) {
  const mudar = (campo: Partial<ValoresDoApontamento>) => aoMudar({ ...valores, ...campo });
  const id = (campo: string) => `${prefixo}-${campo}`;
  const erro = (campo: keyof ErrosDoApontamento) =>
    erros[campo] ? { "aria-invalid": true, "aria-describedby": id(`${campo}-erro`) } : {};

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("data")}>Data</Label>
          <Input
            id={id("data")}
            name="data"
            inputMode="numeric"
            autoComplete="off"
            placeholder="dd/mm/aaaa"
            className="font-mono tabular-nums"
            value={valores.data}
            {...erro("data")}
            onChange={(e) => mudar({ data: e.target.value })}
          />
          <MensagemDoCampo id={id("data-erro")} texto={erros.data} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("duracao")}>Duração</Label>
          <Input
            id={id("duracao")}
            name="duracao"
            autoComplete="off"
            placeholder="2h30"
            className="font-mono tabular-nums"
            value={valores.duracao}
            {...erro("duracao")}
            onChange={(e) => mudar({ duracao: e.target.value })}
          />
          <MensagemDoCampo id={id("duracao-erro")} texto={erros.duracao} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("descricao")}>O que você fez</Label>
        <Textarea
          id={id("descricao")}
          name="descricao"
          rows={3}
          placeholder="Reunião de kickoff com o cliente"
          value={valores.descricao}
          {...erro("descricao")}
          onChange={(e) => mudar({ descricao: e.target.value })}
        />
        <MensagemDoCampo id={id("descricao-erro")} texto={erros.descricao} />
      </div>

      {interno ? (
        <p className="text-sm text-muted-foreground">
          Projeto interno: as horas entram no pagamento e ficam fora da cobrança.
        </p>
      ) : (
        // O rótulo envolve a caixa: clicar no texto marca, e o leitor de tela lê o nome junto.
        <Label className="items-start font-normal leading-normal">
          <Checkbox
            name="naoFaturavel"
            value="on"
            checked={valores.naoFaturavel}
            onCheckedChange={(marcado) => mudar({ naoFaturavel: marcado === true })}
            aria-describedby={id("nao-faturavel-ajuda")}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-1">
            <span className="font-medium">Não faturável</span>
            <span id={id("nao-faturavel-ajuda")} className="text-muted-foreground">
              Entra no seu pagamento e fica fora da cobrança do cliente.
            </span>
          </span>
        </Label>
      )}
    </>
  );
}
