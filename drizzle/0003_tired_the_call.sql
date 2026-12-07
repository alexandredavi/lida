CREATE TABLE "cliente" (
	"id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"nome_chave" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cliente_nome_chave_unique" UNIQUE("nome_chave"),
	CONSTRAINT "cliente_nome_chave_check" CHECK ("cliente"."nome_chave" <> '')
);
