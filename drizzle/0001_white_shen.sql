CREATE TABLE "convite" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"nome" text NOT NULL,
	"papel" text NOT NULL,
	"token_hash" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"convidado_por_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "convite_email_unique" UNIQUE("email"),
	CONSTRAINT "convite_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "convite_papel_check" CHECK ("convite"."papel" in ('gestor', 'profissional'))
);
--> statement-breakpoint
ALTER TABLE "convite" ADD CONSTRAINT "convite_convidado_por_id_user_id_fk" FOREIGN KEY ("convidado_por_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "convite_convidado_por_id_idx" ON "convite" USING btree ("convidado_por_id");