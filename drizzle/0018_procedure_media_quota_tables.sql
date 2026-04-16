-- Migration: create procedure media assets, resumable upload sessions, and quota policy tables
-- These tables back the structured-section video upload pipeline (see src/server/services/procedureMediaService.ts).
-- Schema source of truth: src/db/schema.ts

CREATE TABLE IF NOT EXISTS "procedure_media_assets" (
    "id" serial PRIMARY KEY NOT NULL,
    "procedure_id" integer NOT NULL,
    "media_type" text NOT NULL,
    "storage_provider" text DEFAULT 'r2' NOT NULL,
    "scope_type" text DEFAULT 'organization' NOT NULL,
    "scope_id" text DEFAULT 'default' NOT NULL,
    "original_name" text,
    "filename" text NOT NULL,
    "url" text NOT NULL,
    "cdn_url" text,
    "storage_key" text,
    "mime_type" text NOT NULL,
    "size_bytes" integer NOT NULL,
    "width" integer,
    "height" integer,
    "duration_seconds" integer,
    "poster_url" text,
    "captions" json,
    "tags" json,
    "status" text DEFAULT 'active' NOT NULL,
    "created_by" integer,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    "deleted_at" timestamp,
    CONSTRAINT "procedure_media_assets_procedure_id_fk"
        FOREIGN KEY ("procedure_id") REFERENCES "procedures"("id") ON DELETE CASCADE,
    CONSTRAINT "procedure_media_assets_created_by_fk"
        FOREIGN KEY ("created_by") REFERENCES "admin_users"("id") ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_assets_procedure_idx" ON "procedure_media_assets" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_assets_media_type_idx" ON "procedure_media_assets" USING btree ("media_type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_assets_scope_idx" ON "procedure_media_assets" USING btree ("scope_type", "scope_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_assets_status_idx" ON "procedure_media_assets" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_assets_created_at_idx" ON "procedure_media_assets" USING btree ("created_at");--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "procedure_media_upload_sessions" (
    "id" text PRIMARY KEY NOT NULL,
    "procedure_id" integer NOT NULL,
    "scope_type" text DEFAULT 'organization' NOT NULL,
    "scope_id" text DEFAULT 'default' NOT NULL,
    "upload_type" text NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "mime_type" text NOT NULL,
    "original_name" text NOT NULL,
    "filename" text NOT NULL,
    "total_bytes" integer NOT NULL,
    "chunk_size_bytes" integer NOT NULL,
    "total_chunks" integer NOT NULL,
    "received_chunks" json,
    "assembled_path" text,
    "created_by" integer,
    "expires_at" timestamp NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "procedure_media_upload_sessions_procedure_id_fk"
        FOREIGN KEY ("procedure_id") REFERENCES "procedures"("id") ON DELETE CASCADE,
    CONSTRAINT "procedure_media_upload_sessions_created_by_fk"
        FOREIGN KEY ("created_by") REFERENCES "admin_users"("id") ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_upload_sessions_procedure_idx" ON "procedure_media_upload_sessions" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_upload_sessions_status_idx" ON "procedure_media_upload_sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_upload_sessions_scope_idx" ON "procedure_media_upload_sessions" USING btree ("scope_type", "scope_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "procedure_media_upload_sessions_expires_at_idx" ON "procedure_media_upload_sessions" USING btree ("expires_at");--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "media_quota_policies" (
    "id" serial PRIMARY KEY NOT NULL,
    "scope_type" text NOT NULL,
    "scope_id" text NOT NULL,
    "max_assets" integer,
    "max_bytes" integer,
    "max_file_size_bytes" integer,
    "allowed_mime_types" json,
    "uploads_per_minute" integer DEFAULT 30 NOT NULL,
    "is_active" integer DEFAULT 1 NOT NULL,
    "updated_by" integer,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "media_quota_policies_updated_by_fk"
        FOREIGN KEY ("updated_by") REFERENCES "admin_users"("id") ON DELETE SET NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "media_quota_policies_unique_scope_idx" ON "media_quota_policies" USING btree ("scope_type", "scope_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_quota_policies_active_idx" ON "media_quota_policies" USING btree ("is_active");
