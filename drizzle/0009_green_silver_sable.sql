CREATE TABLE "timer" (
	"pessoa_id" text PRIMARY KEY NOT NULL,
	"projeto_id" text NOT NULL,
	"iniciado_em" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "timer" ADD CONSTRAINT "timer_pessoa_id_user_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timer" ADD CONSTRAINT "timer_projeto_id_projeto_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projeto"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "timer_projeto_id_idx" ON "timer" USING btree ("projeto_id");