-- Admin email verification support

ALTER TABLE admin_users
    ADD COLUMN IF NOT EXISTS is_email_verified INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMP;

CREATE TABLE IF NOT EXISTS admin_email_verification_tokens (
    id SERIAL PRIMARY KEY,
    admin_user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    consumed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS admin_email_verification_tokens_hash_idx
    ON admin_email_verification_tokens (token_hash);
CREATE INDEX IF NOT EXISTS admin_email_verification_tokens_user_idx
    ON admin_email_verification_tokens (admin_user_id);
CREATE INDEX IF NOT EXISTS admin_email_verification_tokens_expires_idx
    ON admin_email_verification_tokens (expires_at);

UPDATE admin_users
SET is_email_verified = 1,
    email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP)
WHERE role = 'superadmin';
