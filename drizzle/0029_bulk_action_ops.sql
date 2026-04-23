-- 0029_bulk_action_ops.sql
-- Audit changelog for bulk SEO operations and two-admin approval gate for large ops.

-- ─── bulk_action_log ────────────────────────────────────────────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'bulk_action_log') THEN
    CREATE TABLE bulk_action_log (
      id              SERIAL PRIMARY KEY,
      action          TEXT    NOT NULL,
      entity          TEXT,
      params          JSONB,
      affected_count  INTEGER NOT NULL DEFAULT 0,
      dry_run         INTEGER NOT NULL DEFAULT 0,
      -- Snapshot of affected rows before the change, for undo inspection
      changeset       JSONB,
      triggered_by    INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      approved_by     INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE INDEX bulk_action_log_action_idx      ON bulk_action_log (action);
    CREATE INDEX bulk_action_log_triggered_idx   ON bulk_action_log (triggered_by);
    CREATE INDEX bulk_action_log_created_idx     ON bulk_action_log (created_at DESC);
  END IF;
END $$;

-- ─── bulk_pending_approvals ──────────────────────────────────────────────────
-- Ops touching >50 rows are staged here; a second superadmin must approve.

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'bulk_pending_approvals') THEN
    CREATE TABLE bulk_pending_approvals (
      id              SERIAL PRIMARY KEY,
      action          TEXT    NOT NULL,
      entity          TEXT,
      params          JSONB   NOT NULL,
      affected_count  INTEGER NOT NULL DEFAULT 0,
      -- Snapshot shown to approver so they know what will happen
      preview         JSONB,
      status          TEXT    NOT NULL DEFAULT 'pending',   -- pending | approved | rejected | expired
      requested_by    INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      reviewed_by     INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      review_note     TEXT,
      expires_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
      created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE INDEX bulk_pending_approvals_status_idx  ON bulk_pending_approvals (status);
    CREATE INDEX bulk_pending_approvals_req_idx     ON bulk_pending_approvals (requested_by);
    CREATE INDEX bulk_pending_approvals_exp_idx     ON bulk_pending_approvals (expires_at);
  END IF;
END $$;
