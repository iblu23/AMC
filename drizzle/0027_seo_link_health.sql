-- 0027_seo_link_health.sql
-- Stores broken/soft-404 link issues detected by the internal link scanner.
-- Stores weekly digest log entries for auditability.

-- ─── seo_link_issues ────────────────────────────────────────────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'seo_link_issues') THEN
    CREATE TABLE seo_link_issues (
      id              SERIAL PRIMARY KEY,
      -- Source entity that contains the broken link (or IS the orphan)
      source_entity   TEXT    NOT NULL,   -- 'procedures' | 'staff' | 'news' | 'patient_content' | 'content_locations'
      source_id       INTEGER NOT NULL,
      source_slug     TEXT,
      source_title    TEXT,
      -- Issue classification
      issue_type      TEXT    NOT NULL,   -- 'broken_internal_link' | 'soft_404' | 'orphan_page'
      -- For broken / soft-404 issues: the href that was found
      href            TEXT,
      -- HTTP status returned when last checked (NULL = not checked via HTTP)
      http_status     INTEGER,
      -- Resolved flag — admin can mark as acknowledged
      is_resolved     INTEGER NOT NULL DEFAULT 0,
      resolved_at     TIMESTAMP WITH TIME ZONE,
      resolved_by     INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      -- First/last detection timestamps
      first_seen_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      last_seen_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      last_scan_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX seo_link_issues_unique_idx
      ON seo_link_issues (source_entity, source_id, issue_type, href)
      WHERE href IS NOT NULL;

    CREATE UNIQUE INDEX seo_link_issues_orphan_unique_idx
      ON seo_link_issues (source_entity, source_id, issue_type)
      WHERE issue_type = 'orphan_page';

    CREATE INDEX seo_link_issues_entity_idx      ON seo_link_issues (source_entity);
    CREATE INDEX seo_link_issues_issue_type_idx  ON seo_link_issues (issue_type);
    CREATE INDEX seo_link_issues_resolved_idx    ON seo_link_issues (is_resolved);
    CREATE INDEX seo_link_issues_last_scan_idx   ON seo_link_issues (last_scan_at);
  END IF;
END $$;

-- ─── seo_digest_log ─────────────────────────────────────────────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'seo_digest_log') THEN
    CREATE TABLE seo_digest_log (
      id                      SERIAL PRIMARY KEY,
      digest_period_start     TIMESTAMP WITH TIME ZONE NOT NULL,
      digest_period_end       TIMESTAMP WITH TIME ZONE NOT NULL,
      total_issues            INTEGER NOT NULL DEFAULT 0,
      new_issues              INTEGER NOT NULL DEFAULT 0,
      resolved_issues         INTEGER NOT NULL DEFAULT 0,
      broken_links            INTEGER NOT NULL DEFAULT 0,
      soft_404s               INTEGER NOT NULL DEFAULT 0,
      orphan_pages            INTEGER NOT NULL DEFAULT 0,
      top_affected_entities   JSON,
      triggered_by            TEXT NOT NULL DEFAULT 'manual',  -- 'manual' | 'scheduled'
      triggered_by_admin_id   INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE INDEX seo_digest_log_period_idx ON seo_digest_log (digest_period_start);
  END IF;
END $$;
