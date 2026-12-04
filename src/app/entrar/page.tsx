import type { Metadata } from "next";
import { TelaEntrar } from "@/components/acesso/tela-entrar";

export const metadata: Metadata = { title: "Entrar · Lida" };

export default function EntrarPage() {
  return <TelaEntrar />;
}
