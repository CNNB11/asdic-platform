ALTER TABLE "citations" ADD COLUMN "page_status" text;--> statement-breakpoint
ALTER TABLE "citations" ADD COLUMN "page_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "dismissed" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "profile" jsonb;