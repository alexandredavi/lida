ALTER TABLE "cliente" ADD COLUMN "arquivado_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "projeto" ADD COLUMN "arquivado_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "projeto" ADD COLUMN "arquivado_com_cliente" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "projeto" ADD CONSTRAINT "projeto_arquivado_com_cliente_check" CHECK ("projeto"."arquivado_com_cliente" = false or "projeto"."arquivado_em" is not null);