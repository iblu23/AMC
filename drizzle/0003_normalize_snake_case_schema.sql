-- Migration: Normalize schema to strict snake_case
-- Drops any legacy camelCase column aliases that may have been created during
-- earlier prototyping. All Drizzle schema columns are already snake_case.
-- This migration is idempotent and safe to re-run.

-- ── admin_users: rename camelCase columns if they exist ─────────────────────
-- The canonical schema already defines these as snake_case in the 0000 migration.
-- These renames handle any database that was created before the Drizzle schema
-- was made canonical (e.g. an older pg instance with Drizzle auto-naming).

DO $$
BEGIN
    -- password_hash (canonical) — drop camelCase if it exists alongside
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'passwordHash'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'password_hash'
    ) THEN
        -- Both exist: migrate data from camelCase where snake_case is empty, then drop camelCase
        UPDATE admin_users SET password_hash = "passwordHash"
            WHERE password_hash IS NULL AND "passwordHash" IS NOT NULL;
        ALTER TABLE admin_users DROP COLUMN "passwordHash";
        RAISE NOTICE 'Dropped duplicate column "passwordHash" from admin_users (data preserved in password_hash)';
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'passwordHash'
    ) THEN
        -- Only camelCase exists: rename to snake_case
        ALTER TABLE admin_users RENAME COLUMN "passwordHash" TO password_hash;
        RAISE NOTICE 'Renamed "passwordHash" → password_hash in admin_users';
    END IF;

    -- is_active
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'isActive'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "isActive";
        RAISE NOTICE 'Dropped duplicate column "isActive" from admin_users';
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'isActive'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "isActive" TO is_active;
        RAISE NOTICE 'Renamed "isActive" → is_active in admin_users';
    END IF;

    -- failed_login_attempts
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'failedLoginAttempts'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'failed_login_attempts'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "failedLoginAttempts";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'failedLoginAttempts'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "failedLoginAttempts" TO failed_login_attempts;
    END IF;

    -- last_failed_login_at
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastFailedLoginAt'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'last_failed_login_at'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "lastFailedLoginAt";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastFailedLoginAt'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "lastFailedLoginAt" TO last_failed_login_at;
    END IF;

    -- locked_until
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lockedUntil'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'locked_until'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "lockedUntil";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lockedUntil'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "lockedUntil" TO locked_until;
    END IF;

    -- totp_enabled
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'totpEnabled'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'totp_enabled'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "totpEnabled";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'totpEnabled'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "totpEnabled" TO totp_enabled;
    END IF;

    -- totp_secret_encrypted
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'totpSecretEncrypted'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'totp_secret_encrypted'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "totpSecretEncrypted";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'totpSecretEncrypted'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "totpSecretEncrypted" TO totp_secret_encrypted;
    END IF;

    -- backup_codes_encrypted
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'backupCodesEncrypted'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'backup_codes_encrypted'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "backupCodesEncrypted";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'backupCodesEncrypted'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "backupCodesEncrypted" TO backup_codes_encrypted;
    END IF;

    -- is_email_verified
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'isEmailVerified'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'is_email_verified'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "isEmailVerified";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'isEmailVerified'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "isEmailVerified" TO is_email_verified;
    END IF;

    -- email_verified_at
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'emailVerifiedAt'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'email_verified_at'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "emailVerifiedAt";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'emailVerifiedAt'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "emailVerifiedAt" TO email_verified_at;
    END IF;

    -- last_login_ip
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastLoginIp'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'last_login_ip'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "lastLoginIp";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastLoginIp'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "lastLoginIp" TO last_login_ip;
    END IF;

    -- last_login_fingerprint
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastLoginFingerprint'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'last_login_fingerprint'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "lastLoginFingerprint";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastLoginFingerprint'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "lastLoginFingerprint" TO last_login_fingerprint;
    END IF;

    -- last_login
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastLogin'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'last_login'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "lastLogin";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'lastLogin'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "lastLogin" TO last_login;
    END IF;

    -- created_at
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'createdAt'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'created_at'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "createdAt";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'createdAt'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "createdAt" TO created_at;
    END IF;

    -- updated_at
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'updatedAt'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE admin_users DROP COLUMN "updatedAt";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'admin_users' AND column_name = 'updatedAt'
    ) THEN
        ALTER TABLE admin_users RENAME COLUMN "updatedAt" TO updated_at;
    END IF;

    RAISE NOTICE 'admin_users schema normalization complete';
END $$;

-- ── password_history: normalize camelCase if present ────────────────────────
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'password_history' AND column_name = 'adminUserId'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'password_history' AND column_name = 'admin_user_id'
    ) THEN
        ALTER TABLE password_history DROP COLUMN "adminUserId";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'password_history' AND column_name = 'adminUserId'
    ) THEN
        ALTER TABLE password_history RENAME COLUMN "adminUserId" TO admin_user_id;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'password_history' AND column_name = 'passwordHash'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'password_history' AND column_name = 'password_hash'
    ) THEN
        ALTER TABLE password_history DROP COLUMN "passwordHash";
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'password_history' AND column_name = 'passwordHash'
    ) THEN
        ALTER TABLE password_history RENAME COLUMN "passwordHash" TO password_hash;
    END IF;

    RAISE NOTICE 'password_history schema normalization complete';
END $$;

-- ── Verification: assert all admin_users columns are snake_case ─────────────
DO $$
DECLARE
    camel_columns TEXT;
BEGIN
    SELECT string_agg(column_name, ', ')
    INTO camel_columns
    FROM information_schema.columns
    WHERE table_name = 'admin_users'
      AND table_schema = 'public'
      AND column_name ~ '[A-Z]';

    IF camel_columns IS NOT NULL THEN
        RAISE WARNING 'admin_users still has camelCase columns after migration: %', camel_columns;
    ELSE
        RAISE NOTICE 'VERIFIED: admin_users has no camelCase columns — schema is fully normalized';
    END IF;
END $$;
