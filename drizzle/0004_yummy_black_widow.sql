CREATE TABLE "projeto" (
	"id" text PRIMARY KEY NOT NULL,
	"cliente_id" text,
	"nome" text NOT NULL,
	"nome_chave" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projeto_cliente_nome_chave_unique" UNIQUE NULLS NOT DISTINCT("cliente_id","nome_chave"),
	CONSTRAINT "projeto_nome_chave_check" CHECK ("projeto"."nome_chave" <> '')
);
--> statement-breakpoint
ALTER TABLE "projeto" ADD CONSTRAINT "projeto_cliente_id_cliente_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."cliente"("id") ON DELETE no action ON UPDATE no action;