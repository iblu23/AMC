-- Staff-Location junction table for location intersection pages
-- Idempotent migration

CREATE TABLE IF NOT EXISTS staff_locations (
    id SERIAL PRIMARY KEY,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    availability_note TEXT,
    is_primary INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT staff_locations_unique_idx UNIQUE (staff_id, location_id)
);

CREATE INDEX IF NOT EXISTS staff_locations_staff_idx ON staff_locations(staff_id);
CREATE INDEX IF NOT EXISTS staff_locations_location_idx ON staff_locations(location_id);
CREATE INDEX IF NOT EXISTS staff_locations_active_idx ON staff_locations(is_active);

-- Keep updated_at fresh on updates (safe if trigger function exists in DB)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_proc
        WHERE proname = 'update_updated_at_column'
    ) THEN
        IF NOT EXISTS (
            SELECT 1
            FROM pg_trigger
            WHERE tgname = 'staff_locations_set_updated_at'
        ) THEN
            CREATE TRIGGER staff_locations_set_updated_at
            BEFORE UPDATE ON staff_locations
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        END IF;
    END IF;
END $$;
