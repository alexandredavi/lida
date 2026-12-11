CREATE TABLE "alocacao" (
	"projeto_id" text NOT NULL,
	"pessoa_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "alocacao_projeto_id_pessoa_id_pk" PRIMARY KEY("projeto_id","pessoa_id")
);
--> statement-breakpoint
ALTER TABLE "alocacao" ADD CONSTRAINT "alocacao_projeto_id_projeto_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projeto"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alocacao" ADD CONSTRAINT "alocacao_pessoa_id_user_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alocacao_pessoa_id_idx" ON "alocacao" USING btree ("pessoa_id");