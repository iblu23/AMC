import { query } from '@/db/drizzle';

let storageReadyPromise: Promise<void> | null = null;
let proceduresArchivedColumnPromise: Promise<boolean> | null = null;

async function hasProceduresArchivedColumn(): Promise<boolean> {
    if (!proceduresArchivedColumnPromise) {
        proceduresArchivedColumnPromise = query<{ exists: boolean }>(
            `SELECT EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = 'procedures'
                  AND column_name = 'is_archived'
            ) as exists`
        )
            .then((result) => Boolean(result.rows[0]?.exists))
            .catch((error) => {
                proceduresArchivedColumnPromise = null;
                throw error;
            });
    }

    return proceduresArchivedColumnPromise;
}

export async function ensurePriceCatalogStorage() {
    if (!storageReadyPromise) {
        storageReadyPromise = (async () => {
            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_entries (
                    id SERIAL PRIMARY KEY,
                    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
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
            await query(`
                ALTER TABLE price_catalog_entries
                ADD COLUMN IF NOT EXISTS is_price_list_only INTEGER NOT NULL DEFAULT 0
            `);
            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_entries_procedure_unique_idx
                    ON price_catalog_entries (procedure_id)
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

            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_doctor_overrides (
                    id SERIAL PRIMARY KEY,
                    price_catalog_entry_id INTEGER NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
                    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
                    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
                    price DECIMAL(10, 2) NOT NULL,
                    price_text TEXT,
                    pricing_config JSONB,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await query(`
                ALTER TABLE price_catalog_doctor_overrides
                ADD COLUMN IF NOT EXISTS price_catalog_entry_id INTEGER
            `);
            await query(`
                UPDATE price_catalog_doctor_overrides pcdo
                SET price_catalog_entry_id = pce.id
                FROM price_catalog_entries pce
                WHERE pcdo.procedure_id = pce.procedure_id
                  AND pcdo.price_catalog_entry_id IS NULL
            `);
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
            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_entry_unique_idx
                    ON price_catalog_doctor_overrides (staff_id, price_catalog_entry_id)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_entry_idx
                    ON price_catalog_doctor_overrides (price_catalog_entry_id)
            `);
            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_unique_idx
                    ON price_catalog_doctor_overrides (staff_id, procedure_id)
            `);
            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_entry_procedure_idx
                    ON price_catalog_doctor_overrides (price_catalog_entry_id, procedure_id)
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

export async function syncPriceCatalogEntriesFromProcedures() {
    await ensurePriceCatalogStorage();

    const hasArchivedColumn = await hasProceduresArchivedColumn();
    const archivedExpression = hasArchivedColumn ? 'COALESCE(p.is_archived, 0)' : '0';
    const archivedDiffCondition = hasArchivedColumn
        ? 'OR pce.is_archived IS DISTINCT FROM COALESCE(p.is_archived, 0)'
        : '';

    await query(`
        INSERT INTO price_catalog_entries (
            procedure_id,
            price,
            price_text,
            pricing_config,
            is_active,
            is_archived,
            is_price_list_only,
            display_order,
            created_at,
            updated_at
        )
        SELECT
            p.id,
            p.price,
            p.price_text,
            p.pricing_config,
            p.is_active,
            ${archivedExpression},
            0,
            COALESCE(p.order_index, 0),
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        FROM procedures p
        LEFT JOIN price_catalog_entries pce ON pce.procedure_id = p.id
        WHERE pce.procedure_id IS NULL
    `);

    await query(`
        UPDATE price_catalog_entries AS pce
        SET price = p.price,
            price_text = p.price_text,
            pricing_config = p.pricing_config,
            is_active = CASE
                WHEN COALESCE(pce.is_price_list_only, 0) = 1 THEN pce.is_active
                ELSE p.is_active
            END,
            is_archived = ${archivedExpression},
            display_order = COALESCE(p.order_index, 0),
            updated_at = CURRENT_TIMESTAMP
        FROM procedures p
        WHERE pce.procedure_id = p.id
          AND (
              pce.price IS DISTINCT FROM p.price
              OR pce.price_text IS DISTINCT FROM p.price_text
              OR pce.pricing_config IS DISTINCT FROM p.pricing_config
              OR (
                  COALESCE(pce.is_price_list_only, 0) <> 1
                  AND pce.is_active IS DISTINCT FROM p.is_active
              )
              ${archivedDiffCondition}
              OR pce.display_order IS DISTINCT FROM COALESCE(p.order_index, 0)
          )
    `);
}

export async function syncPriceCatalogDoctorOverridesFromLegacy() {
    await ensurePriceCatalogStorage();

    await query(`
        INSERT INTO price_catalog_doctor_overrides (
            price_catalog_entry_id,
            procedure_id,
            staff_id,
            price,
            price_text,
            pricing_config,
            created_at,
            updated_at
        )
        SELECT
            pce.id,
            dpp.procedure_id,
            dpp.staff_id,
            dpp.price,
            dpp.price_text,
            dpp.pricing_config,
            COALESCE(dpp.created_at, CURRENT_TIMESTAMP),
            COALESCE(dpp.updated_at, CURRENT_TIMESTAMP)
        FROM doctor_procedure_prices dpp
        INNER JOIN price_catalog_entries pce ON pce.procedure_id = dpp.procedure_id
        LEFT JOIN price_catalog_doctor_overrides pcdo
            ON pcdo.staff_id = dpp.staff_id
           AND pcdo.procedure_id = dpp.procedure_id
        WHERE pcdo.id IS NULL
    `);
}

export async function ensurePriceCatalogReady() {
    await syncPriceCatalogEntriesFromProcedures();
    await syncPriceCatalogDoctorOverridesFromLegacy();
}

export async function mirrorPriceCatalogEntryToLegacyProcedure(input: {
    procedureId: number;
    price: number;
    priceText: string | null;
    pricingConfig: unknown;
}) {
    await query(
        `UPDATE procedures
         SET price = $1,
             price_text = $2,
             pricing_config = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [
            input.price,
            input.priceText,
            input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
            input.procedureId,
        ]
    );
}

export async function upsertLegacyDoctorPriceOverride(input: {
    procedureId: number;
    staffId: number;
    price: number;
    priceText: string | null;
    pricingConfig: unknown;
}) {
    await query(
        `INSERT INTO doctor_procedure_prices (
            procedure_id,
            staff_id,
            price,
            price_text,
            pricing_config,
            created_at,
            updated_at
         )
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT (staff_id, procedure_id)
         DO UPDATE SET
            price = EXCLUDED.price,
            price_text = EXCLUDED.price_text,
            pricing_config = EXCLUDED.pricing_config,
            updated_at = CURRENT_TIMESTAMP`,
        [
            input.procedureId,
            input.staffId,
            input.price,
            input.priceText,
            input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
        ]
    );
}

export async function deleteLegacyDoctorPriceOverride(input: {
    procedureId: number;
    staffId: number;
}) {
    await query('DELETE FROM doctor_procedure_prices WHERE procedure_id = $1 AND staff_id = $2', [
        input.procedureId,
        input.staffId,
    ]);
}
