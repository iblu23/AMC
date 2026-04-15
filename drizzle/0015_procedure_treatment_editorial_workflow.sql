CREATE TYPE "procedure_treatment_status" AS ENUM (
    'draft',
    'in_review',
    'approved',
    'scheduled',
    'published',
    'archived'
);

CREATE TYPE "procedure_treatment_block_type" AS ENUM (
    'rich_text',
    'image',
    'diagram',
    'link',
    'document',
    'embed'
);

CREATE TABLE IF NOT EXISTS "procedure_treatments" (
    "id" serial PRIMARY KEY,
    "procedure_id" integer NOT NULL REFERENCES "procedures"("id") ON DELETE cascade,
    "locale" varchar(10) NOT NULL DEFAULT 'pl',
    "duration" text,
    "about_procedure" text,
    "indications" text,
    "effects" text,
    "procedure_course" text,
    "consultation_and_qualification" text,
    "preparation_for_procedure" text,
    "convalescence" text,
    "contraindications" text,
    "possible_complications" text,
    "rich_content_blocks" json,
    "editorial_status" "procedure_treatment_status" NOT NULL DEFAULT 'draft',
    "editorial_notes" text,
    "content_tags" json,
    "content_categories" json,
    "related_treatments" json,
    "scheduled_publish_at" timestamp,
    "published_at" timestamp,
    "unpublished_at" timestamp,
    "approved_by" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "approved_at" timestamp,
    "created_by" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "updated_by" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "created_at" timestamp NOT NULL DEFAULT now(),
    "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "procedure_treatments_procedure_locale_unique_idx"
    ON "procedure_treatments"("procedure_id", "locale");
CREATE INDEX IF NOT EXISTS "procedure_treatments_status_idx"
    ON "procedure_treatments"("editorial_status");
CREATE INDEX IF NOT EXISTS "procedure_treatments_published_at_idx"
    ON "procedure_treatments"("published_at");
CREATE INDEX IF NOT EXISTS "procedure_treatments_scheduled_at_idx"
    ON "procedure_treatments"("scheduled_publish_at");

CREATE TABLE IF NOT EXISTS "procedure_treatment_versions" (
    "id" serial PRIMARY KEY,
    "treatment_id" integer NOT NULL REFERENCES "procedure_treatments"("id") ON DELETE cascade,
    "procedure_id" integer NOT NULL REFERENCES "procedures"("id") ON DELETE cascade,
    "locale" varchar(10) NOT NULL DEFAULT 'pl',
    "version_number" integer NOT NULL,
    "snapshot" json NOT NULL,
    "change_summary" text,
    "created_by" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "procedure_treatment_versions_unique_idx"
    ON "procedure_treatment_versions"("treatment_id", "version_number");
CREATE INDEX IF NOT EXISTS "procedure_treatment_versions_procedure_idx"
    ON "procedure_treatment_versions"("procedure_id");

CREATE TABLE IF NOT EXISTS "procedure_treatment_comments" (
    "id" serial PRIMARY KEY,
    "treatment_id" integer NOT NULL REFERENCES "procedure_treatments"("id") ON DELETE cascade,
    "procedure_id" integer NOT NULL REFERENCES "procedures"("id") ON DELETE cascade,
    "locale" varchar(10) NOT NULL DEFAULT 'pl',
    "comment" text NOT NULL,
    "is_resolved" integer NOT NULL DEFAULT 0,
    "created_by" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "resolved_by" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "resolved_at" timestamp,
    "created_at" timestamp NOT NULL DEFAULT now(),
    "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "procedure_treatment_comments_treatment_idx"
    ON "procedure_treatment_comments"("treatment_id");
CREATE INDEX IF NOT EXISTS "procedure_treatment_comments_resolved_idx"
    ON "procedure_treatment_comments"("is_resolved");

CREATE TABLE IF NOT EXISTS "procedure_treatment_audit_logs" (
    "id" serial PRIMARY KEY,
    "treatment_id" integer REFERENCES "procedure_treatments"("id") ON DELETE cascade,
    "procedure_id" integer NOT NULL REFERENCES "procedures"("id") ON DELETE cascade,
    "locale" varchar(10) NOT NULL DEFAULT 'pl',
    "action" varchar(64) NOT NULL,
    "actor_id" integer REFERENCES "admin_users"("id") ON DELETE set null,
    "diff" json,
    "metadata" json,
    "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "procedure_treatment_audit_logs_procedure_idx"
    ON "procedure_treatment_audit_logs"("procedure_id");
CREATE INDEX IF NOT EXISTS "procedure_treatment_audit_logs_action_idx"
    ON "procedure_treatment_audit_logs"("action");
CREATE INDEX IF NOT EXISTS "procedure_treatment_audit_logs_created_at_idx"
    ON "procedure_treatment_audit_logs"("created_at");
