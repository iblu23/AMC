-- Contact messages table for website contact form submissions
-- Idempotent and backward compatible

DO $$ BEGIN
    CREATE TYPE contact_message_status AS ENUM ('new', 'read', 'archived');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

DO $$ BEGIN
    CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status contact_message_status NOT NULL DEFAULT 'new',
        submission_hash TEXT NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        read_at TIMESTAMP,
        archived_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
EXCEPTION WHEN duplicate_table THEN
    NULL;
END $$;

ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS message TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS status contact_message_status DEFAULT 'new';
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS submission_hash TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS ip_address TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS user_agent TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS read_at TIMESTAMP;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE contact_messages
SET
    status = COALESCE(status, 'new'::contact_message_status),
    subject = COALESCE(NULLIF(TRIM(subject), ''), 'Kontakt ze strony www'),
    submission_hash = COALESCE(
        NULLIF(TRIM(submission_hash), ''),
        md5(
            COALESCE(name, '') || '|' ||
            COALESCE(email, '') || '|' ||
            COALESCE(subject, '') || '|' ||
            COALESCE(message, '')
        )
    ),
    updated_at = COALESCE(updated_at, CURRENT_TIMESTAMP)
WHERE
    status IS NULL
    OR subject IS NULL
    OR submission_hash IS NULL
    OR updated_at IS NULL;

CREATE INDEX IF NOT EXISTS contact_messages_status_idx ON contact_messages (status);
CREATE INDEX IF NOT EXISTS contact_messages_email_idx ON contact_messages (email);
CREATE INDEX IF NOT EXISTS contact_messages_created_at_idx ON contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS contact_messages_submission_hash_idx ON contact_messages (submission_hash, created_at DESC);
