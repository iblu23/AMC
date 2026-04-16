-- Migration: add R2 multipart tracking columns to procedure_media_upload_sessions
-- Enables stateless, Fluid-Compute-safe large-video uploads that stream each
-- chunk straight to Cloudflare R2 instead of buffering in ephemeral /tmp.

ALTER TABLE "procedure_media_upload_sessions"
    ADD COLUMN IF NOT EXISTS "storage_upload_id" text;
--> statement-breakpoint
ALTER TABLE "procedure_media_upload_sessions"
    ADD COLUMN IF NOT EXISTS "storage_object_key" text;
--> statement-breakpoint
ALTER TABLE "procedure_media_upload_sessions"
    ADD COLUMN IF NOT EXISTS "storage_parts" json;
