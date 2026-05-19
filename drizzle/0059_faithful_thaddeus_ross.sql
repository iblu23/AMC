CREATE TABLE "hreflang_configs" (
	"id" serial PRIMARY KEY NOT NULL,
	"page_key" text NOT NULL,
	"locale" text DEFAULT 'pl' NOT NULL,
	"url" text NOT NULL,
	"is_canonical" integer DEFAULT 0 NOT NULL,
	"is_x_default" integer DEFAULT 0 NOT NULL,
	"alternate_locales" json DEFAULT '[]'::json NOT NULL,
	"overrides" json DEFAULT '{}'::json,
	"auto_generated" integer DEFAULT 0 NOT NULL,
	"validated" integer DEFAULT 0 NOT NULL,
	"last_validated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "json_ld_schemas" (
	"id" serial PRIMARY KEY NOT NULL,
	"page_key" text NOT NULL,
	"locale" text DEFAULT 'pl' NOT NULL,
	"schema_type" text NOT NULL,
	"name" text NOT NULL,
	"json_ld" json DEFAULT '{}'::json NOT NULL,
	"raw_json" text DEFAULT '' NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"auto_generate" integer DEFAULT 0 NOT NULL,
	"ai_generated" integer DEFAULT 0 NOT NULL,
	"validated" integer DEFAULT 0 NOT NULL,
	"validation_errors" json,
	"parent_schema_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" integer
);
--> statement-breakpoint
CREATE TABLE "schema_template_presets" (
	"id" serial PRIMARY KEY NOT NULL,
	"template_id" text NOT NULL,
	"schema_type" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"category" text DEFAULT 'medical' NOT NULL,
	"properties" json DEFAULT '[]'::json NOT NULL,
	"template_json" json DEFAULT '{}'::json NOT NULL,
	"medical_guidelines" json,
	"is_builtin" integer DEFAULT 1 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "schema_template_presets_template_id_unique" UNIQUE("template_id")
);
--> statement-breakpoint
CREATE TABLE "seo_operation_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"operation_type" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"page_key" text,
	"locale" text,
	"admin_id" integer,
	"admin_email" text,
	"old_values" json,
	"new_values" json,
	"metadata" json,
	"status" text DEFAULT 'success' NOT NULL,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "speakable_enabled" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "amp_enabled" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "schema_ids" json DEFAULT '[]'::json;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "ai_generated" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "ai_prompt" text;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "last_ai_generated_at" timestamp;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "validation_errors" json DEFAULT '[]'::json;--> statement-breakpoint
ALTER TABLE "page_seo_overrides" ADD COLUMN "warnings" json DEFAULT '[]'::json;--> statement-breakpoint
ALTER TABLE "json_ld_schemas" ADD CONSTRAINT "json_ld_schemas_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_operation_log" ADD CONSTRAINT "seo_operation_log_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hreflang_configs_page_key_idx" ON "hreflang_configs" USING btree ("page_key");--> statement-breakpoint
CREATE INDEX "hreflang_configs_locale_idx" ON "hreflang_configs" USING btree ("locale");--> statement-breakpoint
CREATE UNIQUE INDEX "hreflang_configs_page_locale_unique_idx" ON "hreflang_configs" USING btree ("page_key","locale");--> statement-breakpoint
CREATE INDEX "hreflang_configs_canonical_idx" ON "hreflang_configs" USING btree ("is_canonical");--> statement-breakpoint
CREATE INDEX "hreflang_configs_xdefault_idx" ON "hreflang_configs" USING btree ("is_x_default");--> statement-breakpoint
CREATE INDEX "json_ld_schemas_page_key_idx" ON "json_ld_schemas" USING btree ("page_key");--> statement-breakpoint
CREATE INDEX "json_ld_schemas_locale_idx" ON "json_ld_schemas" USING btree ("locale");--> statement-breakpoint
CREATE INDEX "json_ld_schemas_page_locale_idx" ON "json_ld_schemas" USING btree ("page_key","locale");--> statement-breakpoint
CREATE INDEX "json_ld_schemas_type_idx" ON "json_ld_schemas" USING btree ("schema_type");--> statement-breakpoint
CREATE INDEX "json_ld_schemas_active_idx" ON "json_ld_schemas" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "json_ld_schemas_page_locale_name_idx" ON "json_ld_schemas" USING btree ("page_key","locale","name");--> statement-breakpoint
CREATE INDEX "json_ld_schemas_parent_idx" ON "json_ld_schemas" USING btree ("parent_schema_id");--> statement-breakpoint
CREATE INDEX "schema_template_presets_type_idx" ON "schema_template_presets" USING btree ("schema_type");--> statement-breakpoint
CREATE INDEX "schema_template_presets_category_idx" ON "schema_template_presets" USING btree ("category");--> statement-breakpoint
CREATE INDEX "schema_template_presets_active_idx" ON "schema_template_presets" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "seo_operation_log_type_idx" ON "seo_operation_log" USING btree ("operation_type");--> statement-breakpoint
CREATE INDEX "seo_operation_log_entity_idx" ON "seo_operation_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "seo_operation_log_page_key_idx" ON "seo_operation_log" USING btree ("page_key");--> statement-breakpoint
CREATE INDEX "seo_operation_log_admin_idx" ON "seo_operation_log" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "seo_operation_log_created_at_idx" ON "seo_operation_log" USING btree ("created_at");