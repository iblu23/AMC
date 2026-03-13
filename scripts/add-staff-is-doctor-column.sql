-- Add is_doctor classification flag to staff table
-- This distinguishes medical doctors from nurses, admin, and support staff.
-- Default 0 (not a doctor). Existing records are NOT auto-classified.
-- Run: psql "$DATABASE_URL" -f scripts/add-staff-is-doctor-column.sql

ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_doctor INTEGER DEFAULT 0 NOT NULL;

-- Index for efficient doctor-only queries (consultations, pricing, etc.)
CREATE INDEX IF NOT EXISTS staff_is_doctor_idx ON staff (is_doctor) WHERE is_doctor = 1;
