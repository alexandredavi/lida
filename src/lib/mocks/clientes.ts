// Simulação da #14 (cadastrar cliente), só para o ?estado= fora da produção. A página real lê do banco.
import type { Cliente } from "@/lib/types/cliente";

// ?estado=padrao: os clientes do Estúdio Paineira. A Cervejaria Serra Azul serve para ver o nome repetido (AC-14.2).
export const CLIENTES_SIMULADOS: Cliente[] = [
  { id: "c-serra-azul", nome: "Cervejaria Serra Azul", cadastradoEm: "17/02/2025" },
  { id: "c-amaral", nome: "Clínica Dermatológica Amaral", cadastradoEm: "03/06/2025" },
  { id: "c-saber-mais", nome: "Grupo Educacional Saber Mais", cadastradoEm: "22/09/2025" },
  { id: "c-casa-nativa", nome: "Imobiliária Casa Nativa", cadastradoEm: "08/01/2026" },
  { id: "c-visao-clara", nome: "Ótica Visão Clara", cadastradoEm: "14/04/2026" },
  { id: "c-rota-sul", nome: "Transportadora Rota Sul", cadastradoEm: "29/10/2026" },
];
