-- Add granular permissions column to admin_users
-- Supports fine-grained permission strings (e.g. 'news:write', 'services:write')
-- alongside the existing role-based access control (admin / superadmin).
-- Default is an empty array; admin/superadmin retain full access via role check.

ALTER TABLE "admin_users"
    ADD COLUMN IF NOT EXISTS "permissions" json NOT NULL DEFAULT '[]'::json;
