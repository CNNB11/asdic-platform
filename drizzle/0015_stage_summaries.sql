CREATE TABLE "stage_summaries" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"stage_key" text NOT NULL,
	"data" jsonb NOT NULL,
	"origin" text DEFAULT 'manual' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"signed_by" text,
	"signed_at" timestamp with time zone,
	"updated_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stage_summaries" ADD CONSTRAINT "stage_summaries_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "stage_summaries_plan_stage" ON "stage_summaries" USING btree ("plan_id","stage_key");