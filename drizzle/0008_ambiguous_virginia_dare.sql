CREATE TABLE "apontamento" (
	"id" text PRIMARY KEY NOT NULL,
	"pessoa_id" text NOT NULL,
	"projeto_id" text NOT NULL,
	"data" date NOT NULL,
	"minutos" integer NOT NULL,
	"descricao" text NOT NULL,
	"faturavel" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "apontamento_minutos_check" CHECK ("apontamento"."minutos" > 0 and "apontamento"."minutos" <= 1440),
	CONSTRAINT "apontamento_descricao_check" CHECK (char_length("apontamento"."descricao") between 1 and 500)
);
--> statement-breakpoint
ALTER TABLE "apontamento" ADD CONSTRAINT "apontamento_pessoa_id_user_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "apontamento" ADD CONSTRAINT "apontamento_projeto_id_projeto_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projeto"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "apontamento_pessoa_data_idx" ON "apontamento" USING btree ("pessoa_id","data");--> statement-breakpoint
CREATE INDEX "apontamento_projeto_data_idx" ON "apontamento" USING btree ("projeto_id","data");