// Rotas HTTP do Better Auth (/api/auth/*). O cadastro aberto está desligado em src/lib/auth.ts.
import { toNextJsHandler } from "better-auth/next-js";
import { obterAuth } from "@/lib/auth";

const { GET, POST } = toNextJsHandler(async (request: Request) => (await obterAuth()).handler(request));

export { GET, POST };
