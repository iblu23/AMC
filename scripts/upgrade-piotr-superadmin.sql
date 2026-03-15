-- ============================================================================
-- Upgrade Piotr Śliwiński (iblu23@proton.me) to SUPERADMIN role
-- Date: 2026-03-15
-- Description: Elevates the existing admin account to superadmin with full
--              system privileges including user management, audit access,
--              and complete application control.
-- ============================================================================

-- Safety: Only update if the account exists and is not already superadmin
UPDATE admin_users
SET role = 'superadmin',
    is_email_verified = 1,
    email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP),
    updated_at = CURRENT_TIMESTAMP
WHERE LOWER(email) = LOWER('iblu23@proton.me')
  AND role != 'superadmin';

-- Verify the upgrade
SELECT id, email, name, role, is_email_verified, email_verified_at, updated_at
FROM admin_users
WHERE LOWER(email) = LOWER('iblu23@proton.me');
