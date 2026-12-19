CREATE TABLE "valor_hora" (
	"id" text PRIMARY KEY NOT NULL,
	"projeto_id" text NOT NULL,
	"pessoa_id" text NOT NULL,
	"tipo" text NOT NULL,
	"centavos" integer NOT NULL,
	"a_partir_de" date NOT NULL,
	"criado_por_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "valor_hora_vigencia_unique" UNIQUE("projeto_id","pessoa_id","tipo","a_partir_de"),
	CONSTRAINT "valor_hora_tipo_check" CHECK ("valor_hora"."tipo" in ('pago', 'cobrado')),
	CONSTRAINT "valor_hora_centavos_check" CHECK ("valor_hora"."centavos" > 0 and "valor_hora"."centavos" <= 10000000)
);
--> statement-breakpoint
ALTER TABLE "valor_hora" ADD CONSTRAINT "valor_hora_projeto_id_projeto_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projeto"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valor_hora" ADD CONSTRAINT "valor_hora_pessoa_id_user_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valor_hora" ADD CONSTRAINT "valor_hora_criado_por_id_user_id_fk" FOREIGN KEY ("criado_por_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "valor_hora_projeto_id_idx" ON "valor_hora" USING btree ("projeto_id");--> statement-breakpoint
CREATE INDEX "valor_hora_pessoa_id_idx" ON "valor_hora" USING btree ("pessoa_id");