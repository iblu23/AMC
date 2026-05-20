CREATE TABLE "seo_engine_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"content_type" text NOT NULL,
	"content_id" integer NOT NULL,
	"old_score" integer,
	"new_score" integer,
	"score_diff" numeric(5, 2),
	"old_issues" json DEFAULT '{}'::json,
	"new_issues" json DEFAULT '{}'::json,
	"divergence_detected" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "geographic" json;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "local_business" json;--> statement-breakpoint
CREATE INDEX "idx_seo_results_comparison" ON "seo_engine_results" USING btree ("content_type","created_at");--> statement-breakpoint
CREATE INDEX "idx_seo_results_content" ON "seo_engine_results" USING btree ("content_type","content_id");--> statement-breakpoint
CREATE INDEX "idx_seo_results_date" ON "seo_engine_results" USING btree ("created_at");