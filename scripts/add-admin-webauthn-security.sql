-- Admin WebAuthn / FIDO2 infrastructure

CREATE TABLE IF NOT EXISTS admin_webauthn_credentials (
    id SERIAL PRIMARY KEY,
    admin_user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    credential_id TEXT NOT NULL,
    credential_public_key_encrypted TEXT NOT NULL,
    counter INTEGER NOT NULL DEFAULT 0,
    transports TEXT,
    aaguid TEXT,
    attestation_format TEXT NOT NULL,
    device_type TEXT NOT NULL,
    backed_up INTEGER NOT NULL DEFAULT 0,
    nickname TEXT,
    last_used_at TIMESTAMP,
    revoked_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS admin_webauthn_credentials_credential_id_idx
    ON admin_webauthn_credentials (credential_id);
CREATE INDEX IF NOT EXISTS admin_webauthn_credentials_user_idx
    ON admin_webauthn_credentials (admin_user_id);
CREATE INDEX IF NOT EXISTS admin_webauthn_credentials_revoked_idx
    ON admin_webauthn_credentials (revoked_at);

CREATE TABLE IF NOT EXISTS admin_webauthn_challenges (
    id SERIAL PRIMARY KEY,
    admin_user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    challenge_type TEXT NOT NULL,
    operation TEXT,
    challenge TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    consumed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS admin_webauthn_challenges_user_type_idx
    ON admin_webauthn_challenges (admin_user_id, challenge_type);
CREATE INDEX IF NOT EXISTS admin_webauthn_challenges_expires_idx
    ON admin_webauthn_challenges (expires_at);
