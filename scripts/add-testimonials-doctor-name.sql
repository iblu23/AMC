-- Add doctor_name column to testimonials table
-- Idempotent: safe to run multiple times
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'testimonials' AND column_name = 'doctor_name'
    ) THEN
        ALTER TABLE testimonials ADD COLUMN doctor_name TEXT;
    END IF;
END $$;
