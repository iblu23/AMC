-- verify-absent: procedure_media_upload_sessions.storage_upload_id, procedure_media_upload_sessions.storage_object_key, procedure_media_upload_sessions.storage_parts

ALTER TABLE "procedure_media_upload_sessions" DROP COLUMN IF EXISTS "storage_parts";
ALTER TABLE "procedure_media_upload_sessions" DROP COLUMN IF EXISTS "storage_object_key";
ALTER TABLE "procedure_media_upload_sessions" DROP COLUMN IF EXISTS "storage_upload_id";
