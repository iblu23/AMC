-- Password history table for reuse prevention
-- Compliance: NIST SP 800-63B, ISO 27001 A.5.17

-- Idempotent: guarded with IF NOT EXISTS

CREATE TABLE IF NOT EXISTS password_history (
    id            SERIAL PRIMARY KEY,
    admin_user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    password_hash TEXT    NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for efficient lookups by user
CREATE INDEX IF NOT EXISTS password_history_user_idx
    ON password_history (admin_user_id, created_at DESC);

-- Comment for documentation
COMMENT ON TABLE password_history IS 'Stores previous password hashes to prevent reuse. Retention: latest N entries per user (configurable via AUTH_PASSWORD_HISTORY_DEPTH).';
