"use server";

import { headers } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { obterAuth } from "@/lib/auth";

// Apaga a sessão no banco e o cookie. O replace tira a página interna do histórico (AC-10.4).
export async function sair() {
  const auth = await obterAuth();
  await auth.api.signOut({ headers: await headers() });
  redirect("/entrar", RedirectType.replace);
}
