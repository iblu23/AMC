-- Migration: 0021_rbac_role_enum_constraint.sql
-- RBAC role integrity enforcement
--
-- Adds a CHECK constraint on admin_users.role to enforce the three-tier
-- role hierarchy at the database level (deny any string not in the allowlist).
--
-- Valid roles:
--   superadmin  — Absolute authority; unrestricted access to all system modules.
--   admin       — Operational scope; access to standard admin-panel features.
--   user        — Restricted scope; limited to public-facing + own-account features.
--
-- This is a non-destructive additive change: all existing 'admin' and
-- 'superadmin' values satisfy the constraint. Run only once.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE table_name   = 'admin_users'
          AND constraint_name = 'admin_users_role_valid_check'
    ) THEN
        ALTER TABLE "admin_users"
            ADD CONSTRAINT "admin_users_role_valid_check"
            CHECK (role IN ('superadmin', 'admin', 'user'));
    END IF;
END
$$;

COMMENT ON COLUMN "admin_users"."role" IS
    'RBAC role — one of: superadmin (absolute authority), admin (operational), user (restricted public)';

-- Ensure no NULL roles slip through (belt-and-suspenders alongside NOT NULL DDL)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE table_name   = 'admin_users'
          AND constraint_name = 'admin_users_role_not_empty_check'
    ) THEN
        ALTER TABLE "admin_users"
            ADD CONSTRAINT "admin_users_role_not_empty_check"
            CHECK (char_length(trim(role)) > 0);
    END IF;
END
$$;
