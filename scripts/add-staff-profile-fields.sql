-- Add advanced staff profile fields (idempotent)
ALTER TABLE staff ADD COLUMN IF NOT EXISTS specialties TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS top_skills TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS achievements TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS patient_style TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS groups_clubs TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS best_procedures TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS total_surgeries INTEGER;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS happy_patients_percent INTEGER;
