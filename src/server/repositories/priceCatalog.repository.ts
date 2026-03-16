import { query } from '@/db/drizzle';

let storageReadyPromise: Promise<void> | null = null;

export async function ensurePriceCatalogStorage() {
    if (!storageReadyPromise) {
        storageReadyPromise = (async () => {
            // Create the self-contained price_catalog_entries table
            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_entries (
                    id SERIAL PRIMARY KEY,
                    procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
                    name TEXT NOT NULL,
                    slug TEXT,
                    category TEXT,
                    subcategory TEXT,
                    description TEXT,
                    duration TEXT,
                    duration_minutes INTEGER,
                    image_url TEXT,
                    price DECIMAL(10, 2),
                    price_text TEXT,
                    pricing_config JSONB,
                    is_active INTEGER NOT NULL DEFAULT 1,
                    is_archived INTEGER NOT NULL DEFAULT 0,
                    is_price_list_only INTEGER NOT NULL DEFAULT 0,
                    display_order INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Ensure self-contained columns exist (idempotent for existing DBs)
            await query(`
                ALTER TABLE price_catalog_entries
                ADD COLUMN IF NOT EXISTS name TEXT,
                ADD COLUMN IF NOT EXISTS slug TEXT,
                ADD COLUMN IF NOT EXISTS category TEXT,
                ADD COLUMN IF NOT EXISTS subcategory TEXT,
                ADD COLUMN IF NOT EXISTS description TEXT,
                ADD COLUMN IF NOT EXISTS duration TEXT,
                ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
                ADD COLUMN IF NOT EXISTS image_url TEXT,
                ADD COLUMN IF NOT EXISTS is_price_list_only INTEGER NOT NULL DEFAULT 0
            `);

            // Backfill name from procedures for any rows where name is still NULL.
            // Support legacy databases that may not have procedures.duration.
            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM information_schema.columns
                        WHERE table_schema = 'public'
                          AND table_name = 'procedures'
                          AND column_name = 'duration'
                    ) THEN
                        UPDATE price_catalog_entries AS pce
                        SET name = p.name,
                            slug = COALESCE(pce.slug, p.slug),
                            category = COALESCE(pce.category, p.category),
                            subcategory = COALESCE(pce.subcategory, p.subcategory),
                            description = COALESCE(pce.description, p.description),
                            duration = COALESCE(pce.duration, p.duration),
                            duration_minutes = COALESCE(pce.duration_minutes, p.duration_minutes),
                            image_url = COALESCE(pce.image_url, p.image_url)
                        FROM procedures p
                        WHERE pce.procedure_id = p.id
                          AND pce.name IS NULL;
                    ELSE
                        UPDATE price_catalog_entries AS pce
                        SET name = p.name,
                            slug = COALESCE(pce.slug, p.slug),
                            category = COALESCE(pce.category, p.category),
                            subcategory = COALESCE(pce.subcategory, p.subcategory),
                            description = COALESCE(pce.description, p.description),
                            duration_minutes = COALESCE(pce.duration_minutes, p.duration_minutes),
                            image_url = COALESCE(pce.image_url, p.image_url)
                        FROM procedures p
                        WHERE pce.procedure_id = p.id
                          AND pce.name IS NULL;
                    END IF;
                END $$;
            `);

            // Safety net: fill any remaining NULL names
            await query(`
                UPDATE price_catalog_entries
                SET name = 'Unnamed entry #' || id
                WHERE name IS NULL
            `);

            // Make name NOT NULL (idempotent)
            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM information_schema.columns
                        WHERE table_schema = 'public'
                          AND table_name = 'price_catalog_entries'
                          AND column_name = 'name'
                          AND is_nullable = 'YES'
                    ) THEN
                        ALTER TABLE price_catalog_entries
                        ALTER COLUMN name SET NOT NULL;
                    END IF;
                END $$;
            `);

            // Make procedure_id nullable if it isn't already
            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM information_schema.columns
                        WHERE table_schema = 'public'
                          AND table_name = 'price_catalog_entries'
                          AND column_name = 'procedure_id'
                          AND is_nullable = 'NO'
                    ) THEN
                        ALTER TABLE price_catalog_entries
                        ALTER COLUMN procedure_id DROP NOT NULL;
                    END IF;
                END $$;
            `);

            // Indexes for self-contained columns
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_procedure_idx
                    ON price_catalog_entries (procedure_id)
                    WHERE procedure_id IS NOT NULL
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_name_idx
                    ON price_catalog_entries (name)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_slug_idx
                    ON price_catalog_entries (slug)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_category_idx
                    ON price_catalog_entries (category)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_active_idx
                    ON price_catalog_entries (is_active)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_archived_idx
                    ON price_catalog_entries (is_archived)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_price_list_only_idx
                    ON price_catalog_entries (is_price_list_only)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_entries_display_order_idx
                    ON price_catalog_entries (display_order)
            `);

            // Doctor overrides table
            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_doctor_overrides (
                    id SERIAL PRIMARY KEY,
                    price_catalog_entry_id INTEGER NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
                    procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
                    name TEXT,
                    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
                    price DECIMAL(10, 2) NOT NULL,
                    price_text TEXT,
                    pricing_config JSONB,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Ensure new columns exist on doctor overrides
            await query(`
                ALTER TABLE price_catalog_doctor_overrides
                ADD COLUMN IF NOT EXISTS price_catalog_entry_id INTEGER,
                ADD COLUMN IF NOT EXISTS name TEXT
            `);

            // Backfill price_catalog_entry_id
            await query(`
                UPDATE price_catalog_doctor_overrides pcdo
                SET price_catalog_entry_id = pce.id
                FROM price_catalog_entries pce
                WHERE pcdo.procedure_id = pce.procedure_id
                  AND pcdo.price_catalog_entry_id IS NULL
                  AND pce.procedure_id IS NOT NULL
            `);

            // Backfill name from procedures
            await query(`
                UPDATE price_catalog_doctor_overrides pcdo
                SET name = p.name
                FROM procedures p
                WHERE pcdo.procedure_id = p.id
                  AND pcdo.name IS NULL
            `);

            // Make procedure_id nullable on doctor overrides
            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM information_schema.columns
                        WHERE table_schema = 'public'
                          AND table_name = 'price_catalog_doctor_overrides'
                          AND column_name = 'procedure_id'
                          AND is_nullable = 'NO'
                    ) THEN
                        ALTER TABLE price_catalog_doctor_overrides
                        ALTER COLUMN procedure_id DROP NOT NULL;
                    END IF;
                END $$;
            `);

            // FK for price_catalog_entry_id
            await query(`
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1
                        FROM pg_constraint
                        WHERE conname = 'price_catalog_doctor_overrides_entry_fk'
                    ) THEN
                        ALTER TABLE price_catalog_doctor_overrides
                        ADD CONSTRAINT price_catalog_doctor_overrides_entry_fk
                        FOREIGN KEY (price_catalog_entry_id)
                        REFERENCES price_catalog_entries(id)
                        ON DELETE CASCADE;
                    END IF;
                END $$;
            `);

            // Set price_catalog_entry_id NOT NULL once backfilled
            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM information_schema.columns
                        WHERE table_schema = 'public'
                          AND table_name = 'price_catalog_doctor_overrides'
                          AND column_name = 'price_catalog_entry_id'
                          AND is_nullable = 'YES'
                    )
                    AND NOT EXISTS (
                        SELECT 1
                        FROM price_catalog_doctor_overrides
                        WHERE price_catalog_entry_id IS NULL
                    ) THEN
                        ALTER TABLE price_catalog_doctor_overrides
                        ALTER COLUMN price_catalog_entry_id SET NOT NULL;
                    END IF;
                END $$;
            `);

            // Indexes for doctor overrides
            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_entry_unique_idx
                    ON price_catalog_doctor_overrides (staff_id, price_catalog_entry_id)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_entry_idx
                    ON price_catalog_doctor_overrides (price_catalog_entry_id)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_procedure_idx
                    ON price_catalog_doctor_overrides (procedure_id)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_idx
                    ON price_catalog_doctor_overrides (staff_id)
            `);
        })().catch((error) => {
            storageReadyPromise = null;
            throw error;
        });
    }

    await storageReadyPromise;
}

/**
 * Ensure price catalog tables are ready.
 * After decoupling, this only ensures storage without syncing from procedures.
 */
export async function ensurePriceCatalogReady() {
    await ensurePriceCatalogStorage();
}
