DO $$ BEGIN
    CREATE TYPE "superadmin_audit_status" AS ENUM ('success', 'failure', 'warning');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "superadmin_activity_log" (
    "id" serial PRIMARY KEY,
    "user_id" integer REFERENCES "admin_users"("id") ON DELETE SET NULL,
    "action" text NOT NULL,
    "resource_type" text NOT NULL,
    "resource_id" text NOT NULL,
    "status" "superadmin_audit_status" NOT NULL DEFAULT 'success',
    "request_id" text,
    "ip_address" text,
    "user_agent" text,
    "before_state" json,
    "after_state" json,
    "metadata" json,
    "occurred_at" timestamp NOT NULL DEFAULT now(),
    "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "superadmin_activity_action_idx"
    ON "superadmin_activity_log" ("action");
CREATE INDEX IF NOT EXISTS "superadmin_activity_user_idx"
    ON "superadmin_activity_log" ("user_id");
CREATE INDEX IF NOT EXISTS "superadmin_activity_resource_idx"
    ON "superadmin_activity_log" ("resource_type", "resource_id");
CREATE INDEX IF NOT EXISTS "superadmin_activity_status_idx"
    ON "superadmin_activity_log" ("status");
CREATE INDEX IF NOT EXISTS "superadmin_activity_occurred_idx"
    ON "superadmin_activity_log" ("occurred_at");