import { db, query } from '@/db/drizzle';
import {
    priceCatalogEntries,
    priceManagerAdditionalCostLabelOptions,
    priceManagerCategoryOptions,
    priceManagerProcedureNameOptions,
    procedures,
} from '@/db/schema';
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';

let storageReadyPromise: Promise<void> | null = null;

const priceManagerCategoryOptionSelect = {
    id: priceManagerCategoryOptions.id,
    name: priceManagerCategoryOptions.name,
    order_index: priceManagerCategoryOptions.orderIndex,
    created_at: sql<string>`${priceManagerCategoryOptions.createdAt}::text`.as('created_at'),
    updated_at: sql<string>`${priceManagerCategoryOptions.updatedAt}::text`.as('updated_at'),
};

const priceManagerProcedureNameOptionSelect = {
    id: priceManagerProcedureNameOptions.id,
    name: priceManagerProcedureNameOptions.name,
    procedure_id: priceManagerProcedureNameOptions.procedureId,
    created_at: sql<string>`${priceManagerProcedureNameOptions.createdAt}::text`.as('created_at'),
    updated_at: sql<string>`${priceManagerProcedureNameOptions.updatedAt}::text`.as('updated_at'),
};

const priceManagerAdditionalCostLabelOptionSelect = {
    id: priceManagerAdditionalCostLabelOptions.id,
    name: priceManagerAdditionalCostLabelOptions.name,
    order_index: priceManagerAdditionalCostLabelOptions.orderIndex,
    created_at: sql<string>`${priceManagerAdditionalCostLabelOptions.createdAt}::text`.as(
        'created_at'
    ),
    updated_at: sql<string>`${priceManagerAdditionalCostLabelOptions.updatedAt}::text`.as(
        'updated_at'
    ),
};

async function getNextCategoryOrderIndex() {
    const [row] = await db
        .select({
            next_order:
                sql<number>`COALESCE(MAX(${priceManagerCategoryOptions.orderIndex}), -1) + 1`.as(
                    'next_order'
                ),
        })
        .from(priceManagerCategoryOptions);

    return Number(row?.next_order ?? 0);
}

async function getNextAdditionalCostLabelOrderIndex() {
    const [row] = await db
        .select({
            next_order:
                sql<number>`COALESCE(MAX(${priceManagerAdditionalCostLabelOptions.orderIndex}), -1) + 1`.as(
                    'next_order'
                ),
        })
        .from(priceManagerAdditionalCostLabelOptions);

    return Number(row?.next_order ?? 0);
}

export async function ensurePriceCatalogStorage() {
    if (!storageReadyPromise) {
        storageReadyPromise = (async () => {
            // Create the self-contained price_catalog_entries table
            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_entries (
                    id SERIAL PRIMARY KEY,
                    procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
                    procedure_name TEXT,
                    name TEXT NOT NULL,
                    slug TEXT,
                    category TEXT,
                    subcategory TEXT,
                    short_description TEXT,
                    description TEXT,
                    additional_fields JSONB,
                    additional_costs JSONB,
                    duration TEXT,
                    duration_minutes INTEGER,
                    image_url TEXT,
                    exact_price DECIMAL(10, 2),
                    price_range_min DECIMAL(10, 2),
                    price_range_max DECIMAL(10, 2),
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
                ADD COLUMN IF NOT EXISTS procedure_name TEXT,
                ADD COLUMN IF NOT EXISTS slug TEXT,
                ADD COLUMN IF NOT EXISTS category TEXT,
                ADD COLUMN IF NOT EXISTS subcategory TEXT,
                ADD COLUMN IF NOT EXISTS short_description TEXT,
                ADD COLUMN IF NOT EXISTS description TEXT,
                ADD COLUMN IF NOT EXISTS additional_fields JSONB,
                ADD COLUMN IF NOT EXISTS additional_costs JSONB,
                ADD COLUMN IF NOT EXISTS duration TEXT,
                ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
                ADD COLUMN IF NOT EXISTS image_url TEXT,
                ADD COLUMN IF NOT EXISTS exact_price DECIMAL(10, 2),
                ADD COLUMN IF NOT EXISTS price_range_min DECIMAL(10, 2),
                ADD COLUMN IF NOT EXISTS price_range_max DECIMAL(10, 2),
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
                            procedure_name = COALESCE(pce.procedure_name, p.name),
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
                            procedure_name = COALESCE(pce.procedure_name, p.name),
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

            await query(`
                UPDATE price_catalog_entries
                SET procedure_name = name
                WHERE procedure_name IS NULL
                  AND name IS NOT NULL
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

            // Dedicated additional fields table (one row per field)
            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_additional_fields (
                    id SERIAL PRIMARY KEY,
                    price_catalog_entry_id INTEGER NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
                    field_key TEXT NOT NULL,
                    field_value TEXT NOT NULL,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_additional_fields_entry_idx
                    ON price_catalog_additional_fields (price_catalog_entry_id)
            `);

            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_additional_fields_entry_key_unique_idx
                    ON price_catalog_additional_fields (price_catalog_entry_id, field_key)
            `);

            // Dedicated additional costs table (one row per cost)
            await query(`
                CREATE TABLE IF NOT EXISTS price_catalog_additional_costs (
                    id SERIAL PRIMARY KEY,
                    price_catalog_entry_id INTEGER NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
                    label TEXT NOT NULL,
                    amount DECIMAL(10, 2) NOT NULL,
                    amount_mode TEXT NOT NULL DEFAULT 'exact',
                    amount_min DECIMAL(10, 2),
                    amount_max DECIMAL(10, 2),
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            await query(`
                CREATE INDEX IF NOT EXISTS price_catalog_additional_costs_entry_idx
                    ON price_catalog_additional_costs (price_catalog_entry_id)
            `);

            // Ensure required/counts_toward_max columns exist (for min/max selection logic)
            await query(`
                ALTER TABLE price_catalog_additional_costs
                ADD COLUMN IF NOT EXISTS amount_mode TEXT,
                ADD COLUMN IF NOT EXISTS amount_min DECIMAL(10, 2),
                ADD COLUMN IF NOT EXISTS amount_max DECIMAL(10, 2),
                ADD COLUMN IF NOT EXISTS required INTEGER NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS counts_toward_max INTEGER NOT NULL DEFAULT 0
            `);

            await query(`
                UPDATE price_catalog_additional_costs
                SET amount_mode = COALESCE(NULLIF(amount_mode, ''), 'exact')
                WHERE amount_mode IS NULL OR amount_mode = ''
            `);

            // Backfill additional_fields JSONB into dedicated rows (idempotent)
            await query(`
                INSERT INTO price_catalog_additional_fields (
                    price_catalog_entry_id,
                    field_key,
                    field_value,
                    sort_order,
                    created_at,
                    updated_at
                )
                SELECT
                    pce.id,
                    jf.key,
                    jf.value,
                    ROW_NUMBER() OVER (PARTITION BY pce.id ORDER BY jf.key) - 1,
                    NOW(),
                    NOW()
                FROM price_catalog_entries pce
                CROSS JOIN LATERAL jsonb_each_text(
                    CASE
                        WHEN jsonb_typeof(pce.additional_fields) = 'object' THEN pce.additional_fields
                        ELSE '{}'::jsonb
                    END
                ) AS jf(key, value)
                ON CONFLICT (price_catalog_entry_id, field_key) DO NOTHING
            `);

            // Backfill additional_costs JSONB into dedicated rows when table has no rows for entry
            await query(`
                INSERT INTO price_catalog_additional_costs (
                    price_catalog_entry_id,
                    label,
                    amount,
                    amount_mode,
                    amount_min,
                    amount_max,
                    sort_order,
                    created_at,
                    updated_at
                )
                SELECT
                    pce.id,
                    elem->>'label',
                    COALESCE(
                        NULLIF(elem->>'amount', '')::numeric,
                        NULLIF(elem->>'amountMin', '')::numeric,
                        0
                    ),
                    CASE
                        WHEN LOWER(COALESCE(elem->>'amountMode', '')) = 'range'
                             OR elem ? 'amountMin'
                             OR elem ? 'amountMax'
                        THEN 'range'
                        ELSE 'exact'
                    END,
                    NULLIF(elem->>'amountMin', '')::numeric,
                    NULLIF(elem->>'amountMax', '')::numeric,
                    elem_ord - 1,
                    NOW(),
                    NOW()
                FROM price_catalog_entries pce
                CROSS JOIN LATERAL jsonb_array_elements(
                    CASE
                        WHEN jsonb_typeof(pce.additional_costs) = 'array' THEN pce.additional_costs
                        ELSE '[]'::jsonb
                    END
                ) WITH ORDINALITY AS je(elem, elem_ord)
                WHERE COALESCE(elem->>'label', '') <> ''
                  AND NOT EXISTS (
                    SELECT 1
                    FROM price_catalog_additional_costs existing
                    WHERE existing.price_catalog_entry_id = pce.id
                  )
            `);

            await query(`
                WITH expanded_json_costs AS (
                    SELECT
                        pce.id AS price_catalog_entry_id,
                        (elem_ord - 1) AS sort_order,
                        CASE
                            WHEN LOWER(COALESCE(elem->>'amountMode', '')) = 'range'
                                 OR elem ? 'amountMin'
                                 OR elem ? 'amountMax'
                            THEN 'range'
                            ELSE 'exact'
                        END AS amount_mode,
                        NULLIF(elem->>'amountMin', '')::numeric AS amount_min,
                        NULLIF(elem->>'amountMax', '')::numeric AS amount_max
                    FROM price_catalog_entries pce
                    CROSS JOIN LATERAL jsonb_array_elements(
                        CASE
                            WHEN jsonb_typeof(pce.additional_costs) = 'array' THEN pce.additional_costs
                            ELSE '[]'::jsonb
                        END
                    ) WITH ORDINALITY AS je(elem, elem_ord)
                )
                UPDATE price_catalog_additional_costs pac
                SET
                    amount_mode = COALESCE(expanded_json_costs.amount_mode, pac.amount_mode, 'exact'),
                    amount_min = COALESCE(expanded_json_costs.amount_min, pac.amount_min),
                    amount_max = COALESCE(expanded_json_costs.amount_max, pac.amount_max),
                    amount = CASE
                        WHEN COALESCE(expanded_json_costs.amount_mode, pac.amount_mode, 'exact') = 'range'
                             AND COALESCE(expanded_json_costs.amount_min, pac.amount_min) IS NOT NULL
                        THEN COALESCE(expanded_json_costs.amount_min, pac.amount_min)
                        ELSE pac.amount
                    END,
                    updated_at = CURRENT_TIMESTAMP
                FROM expanded_json_costs
                WHERE pac.price_catalog_entry_id = expanded_json_costs.price_catalog_entry_id
                  AND pac.sort_order = expanded_json_costs.sort_order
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

            // Persistent dropdown options for price manager
            await query(`
                CREATE TABLE IF NOT EXISTS price_manager_category_options (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    order_index INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            await query(`
                CREATE TABLE IF NOT EXISTS price_manager_procedure_name_options (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    procedure_id INTEGER REFERENCES procedures(id) ON DELETE CASCADE,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Legacy-schema compatibility for metadata option tables
            await query(`
                ALTER TABLE price_manager_category_options
                ADD COLUMN IF NOT EXISTS name TEXT,
                ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            `);

            await query(`
                ALTER TABLE price_manager_procedure_name_options
                ADD COLUMN IF NOT EXISTS name TEXT,
                ADD COLUMN IF NOT EXISTS procedure_id INTEGER REFERENCES procedures(id) ON DELETE CASCADE,
                ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            `);

            // Remove malformed and duplicate values before creating unique indexes
            await query(`
                DELETE FROM price_manager_category_options
                WHERE name IS NULL OR LENGTH(TRIM(name)) = 0
            `);

            await query(`
                WITH ranked AS (
                    SELECT
                        id,
                        ROW_NUMBER() OVER (
                            PARTITION BY LOWER(name)
                            ORDER BY id ASC
                        ) AS rn
                    FROM price_manager_category_options
                )
                DELETE FROM price_manager_category_options
                WHERE id IN (
                    SELECT id
                    FROM ranked
                    WHERE rn > 1
                )
            `);

            await query(`
                DELETE FROM price_manager_procedure_name_options
                WHERE name IS NULL OR LENGTH(TRIM(name)) = 0
            `);

            await query(`
                WITH ranked AS (
                    SELECT
                        id,
                        ROW_NUMBER() OVER (
                            PARTITION BY LOWER(name), COALESCE(procedure_id, 0)
                            ORDER BY id ASC
                        ) AS rn
                    FROM price_manager_procedure_name_options
                )
                DELETE FROM price_manager_procedure_name_options
                WHERE id IN (
                    SELECT id
                    FROM ranked
                    WHERE rn > 1
                )
            `);

            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_manager_category_options_name_unique_idx
                    ON price_manager_category_options (LOWER(name))
            `);

            await query(`
                CREATE INDEX IF NOT EXISTS price_manager_category_options_order_idx
                    ON price_manager_category_options (order_index)
            `);

            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_manager_procedure_name_options_name_proc_unique_idx
                    ON price_manager_procedure_name_options (LOWER(name), COALESCE(procedure_id, 0))
            `);

            await query(`
                CREATE INDEX IF NOT EXISTS price_manager_procedure_name_options_procedure_idx
                    ON price_manager_procedure_name_options (procedure_id)
            `);

            // Backfill category options from current data
            await query(`
                INSERT INTO price_manager_category_options (name)
                SELECT DISTINCT TRIM(category)
                FROM price_catalog_entries
                WHERE category IS NOT NULL AND LENGTH(TRIM(category)) > 0
                ON CONFLICT (LOWER(name)) DO NOTHING
            `);

            await query(`
                INSERT INTO price_manager_category_options (name)
                SELECT DISTINCT TRIM(category)
                FROM procedures
                WHERE category IS NOT NULL AND LENGTH(TRIM(category)) > 0
                ON CONFLICT (LOWER(name)) DO NOTHING
            `);

            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM price_manager_category_options
                        HAVING COUNT(*) > 1
                           AND COUNT(DISTINCT order_index) = 1
                           AND MIN(order_index) = 0
                    ) THEN
                        WITH ranked AS (
                            SELECT
                                id,
                                ROW_NUMBER() OVER (ORDER BY LOWER(name) ASC, id ASC) - 1 AS next_order
                            FROM price_manager_category_options
                        )
                        UPDATE price_manager_category_options AS pmco
                        SET order_index = ranked.next_order,
                            updated_at = CURRENT_TIMESTAMP
                        FROM ranked
                        WHERE pmco.id = ranked.id;
                    END IF;
                END $$;
            `);

            // Backfill procedure-name options from current data
            await query(`
                INSERT INTO price_manager_procedure_name_options (name, procedure_id)
                SELECT DISTINCT TRIM(name), NULL::INTEGER
                FROM price_catalog_entries
                WHERE name IS NOT NULL AND LENGTH(TRIM(name)) > 0
                ON CONFLICT (LOWER(name), COALESCE(procedure_id, 0)) DO NOTHING
            `);

            await query(`
                INSERT INTO price_manager_procedure_name_options (name, procedure_id)
                SELECT DISTINCT TRIM(name), id
                FROM procedures
                WHERE name IS NOT NULL AND LENGTH(TRIM(name)) > 0
                ON CONFLICT (LOWER(name), COALESCE(procedure_id, 0)) DO NOTHING
            `);

            // Persistent dropdown options for additional-cost labels
            await query(`
                CREATE TABLE IF NOT EXISTS price_manager_additional_cost_label_options (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    order_index INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            `);

            await query(`
                ALTER TABLE price_manager_additional_cost_label_options
                ADD COLUMN IF NOT EXISTS name TEXT,
                ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            `);

            await query(`
                DELETE FROM price_manager_additional_cost_label_options
                WHERE name IS NULL OR LENGTH(TRIM(name)) = 0
            `);

            await query(`
                WITH ranked AS (
                    SELECT
                        id,
                        ROW_NUMBER() OVER (
                            PARTITION BY LOWER(name)
                            ORDER BY id ASC
                        ) AS rn
                    FROM price_manager_additional_cost_label_options
                )
                DELETE FROM price_manager_additional_cost_label_options
                WHERE id IN (
                    SELECT id FROM ranked WHERE rn > 1
                )
            `);

            await query(`
                CREATE UNIQUE INDEX IF NOT EXISTS price_manager_additional_cost_label_options_name_unique_idx
                    ON price_manager_additional_cost_label_options (LOWER(name))
            `);

            await query(`
                CREATE INDEX IF NOT EXISTS price_manager_additional_cost_label_options_order_idx
                    ON price_manager_additional_cost_label_options (order_index)
            `);

            // Backfill additional-cost labels from existing JSONB data (WHERE NOT EXISTS for compat)
            await query(`
                INSERT INTO price_manager_additional_cost_label_options (name, order_index, created_at, updated_at)
                SELECT DISTINCT TRIM(cost_item->>'label'), 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                FROM price_catalog_entries,
                     LATERAL jsonb_array_elements(
                         CASE
                             WHEN jsonb_typeof(additional_costs) = 'array' THEN additional_costs
                             ELSE '[]'::jsonb
                         END
                     ) AS cost_item
                WHERE cost_item->>'label' IS NOT NULL
                  AND LENGTH(TRIM(cost_item->>'label')) > 0
                  AND NOT EXISTS (
                      SELECT 1 FROM price_manager_additional_cost_label_options o
                      WHERE LOWER(TRIM(o.name)) = LOWER(TRIM(cost_item->>'label'))
                  )
            `);

            // Backfill from dedicated additional-costs table
            try {
                await query(`
                    INSERT INTO price_manager_additional_cost_label_options (name, order_index, created_at, updated_at)
                    SELECT DISTINCT TRIM(pac.label), 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                    FROM price_catalog_additional_costs pac
                    WHERE pac.label IS NOT NULL
                      AND LENGTH(TRIM(pac.label)) > 0
                      AND NOT EXISTS (
                          SELECT 1 FROM price_manager_additional_cost_label_options o
                          WHERE LOWER(TRIM(o.name)) = LOWER(TRIM(pac.label))
                      )
                `);
            } catch {
                /* table may not exist yet */
            }

            await query(`
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM price_manager_additional_cost_label_options
                        HAVING COUNT(*) > 1
                           AND COUNT(DISTINCT order_index) = 1
                           AND MIN(order_index) = 0
                    ) THEN
                        WITH ranked AS (
                            SELECT
                                id,
                                ROW_NUMBER() OVER (ORDER BY LOWER(name) ASC, id ASC) - 1 AS next_order
                            FROM price_manager_additional_cost_label_options
                        )
                        UPDATE price_manager_additional_cost_label_options AS t
                        SET order_index = ranked.next_order,
                            updated_at = CURRENT_TIMESTAMP
                        FROM ranked
                        WHERE t.id = ranked.id;
                    END IF;
                END $$;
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

export async function upsertPriceManagerCategoryOption(category: string | null | undefined) {
    await ensurePriceCatalogReady();

    const normalized = category?.trim();
    if (!normalized) return;

    const existing = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .where(sql`LOWER(${priceManagerCategoryOptions.name}) = LOWER(${normalized})`)
        .limit(1);

    if (existing[0]) {
        await db
            .update(priceManagerCategoryOptions)
            .set({ updatedAt: new Date() })
            .where(eq(priceManagerCategoryOptions.id, existing[0].id));
        return;
    }

    await db.insert(priceManagerCategoryOptions).values({
        name: normalized,
        orderIndex: await getNextCategoryOrderIndex(),
    });
}

export async function upsertPriceManagerProcedureNameOption(input: {
    name: string | null | undefined;
    procedureId?: number | null;
}) {
    await ensurePriceCatalogReady();

    const normalizedName = input.name?.trim();
    if (!normalizedName) return;

    const normalizedProcedureId =
        typeof input.procedureId === 'number' && Number.isInteger(input.procedureId)
            ? input.procedureId
            : null;

    const existing = await db
        .select({ id: priceManagerProcedureNameOptions.id })
        .from(priceManagerProcedureNameOptions)
        .where(
            and(
                sql`LOWER(${priceManagerProcedureNameOptions.name}) = LOWER(${normalizedName})`,
                sql`COALESCE(${priceManagerProcedureNameOptions.procedureId}, 0) = ${normalizedProcedureId ?? 0}`
            )
        )
        .limit(1);

    if (existing[0]) {
        await db
            .update(priceManagerProcedureNameOptions)
            .set({ updatedAt: new Date() })
            .where(eq(priceManagerProcedureNameOptions.id, existing[0].id));
        return;
    }

    await db.insert(priceManagerProcedureNameOptions).values({
        name: normalizedName,
        procedureId: normalizedProcedureId,
    });
}

export async function removePriceManagerProcedureNameOptionsByProcedureIds(procedureIds: number[]) {
    await ensurePriceCatalogReady();

    const normalizedIds = procedureIds.filter((id) => Number.isInteger(id) && id > 0);
    if (normalizedIds.length === 0) return;

    await db
        .delete(priceManagerProcedureNameOptions)
        .where(inArray(priceManagerProcedureNameOptions.procedureId, normalizedIds));
}

export async function listPriceManagerDropdownOptions(): Promise<{
    categories: string[];
    procedureNames: string[];
    procedureOptions: Array<{
        id: number;
        name: string;
        slug: string;
        category: string | null;
        subcategory: string | null;
        duration_minutes: number | null;
        is_active: boolean;
    }>;
    additionalCostLabels: string[];
}> {
    await ensurePriceCatalogReady();

    const [
        categoriesResult,
        namesResult,
        procedureOptionsResult,
        priceCatalogNamesResult,
        costLabelsFromOptions,
        costLabelsFromCatalog,
    ] = await Promise.all([
        db
            .select({ name: priceManagerCategoryOptions.name })
            .from(priceManagerCategoryOptions)
            .orderBy(
                asc(priceManagerCategoryOptions.orderIndex),
                sql`LOWER(${priceManagerCategoryOptions.name}) ASC`
            ),
        db
            .selectDistinct({
                name: sql<string>`LOWER(${priceManagerProcedureNameOptions.name})`.as('name'),
            })
            .from(priceManagerProcedureNameOptions)
            .orderBy(sql`LOWER(${priceManagerProcedureNameOptions.name}) ASC`),
        db
            .select({
                id: procedures.id,
                name: procedures.name,
                slug: procedures.slug,
                category: procedures.category,
                subcategory: procedures.subcategory,
                duration_minutes: procedures.durationMinutes,
                is_active: procedures.isActive,
            })
            .from(procedures)
            .where(eq(procedures.isArchived, 0))
            .orderBy(sql`LOWER(${procedures.name}) ASC`, asc(procedures.id)),
        query<{ name: string }>(
            `SELECT DISTINCT LOWER(TRIM(candidate.name)) AS name
                 FROM (
                     SELECT COALESCE(procedure_name, '') AS name
                     FROM price_catalog_entries
                     WHERE is_archived = 0
                     UNION ALL
                     SELECT COALESCE(name, '') AS name
                     FROM price_catalog_entries
                     WHERE is_archived = 0
                 ) AS candidate
                 WHERE candidate.name <> ''
                 ORDER BY LOWER(TRIM(candidate.name)) ASC`
        ),
        db
            .select({ name: priceManagerAdditionalCostLabelOptions.name })
            .from(priceManagerAdditionalCostLabelOptions)
            .orderBy(
                asc(priceManagerAdditionalCostLabelOptions.orderIndex),
                sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) ASC`
            ),
        // Backwards compat: include labels from actual price entries (JSONB + normalized table)
        query<{ name: string }>(
            `SELECT DISTINCT TRIM(lbl.label) AS name
                 FROM (
                     SELECT cost_item->>'label' AS label
                     FROM price_catalog_entries,
                          LATERAL jsonb_array_elements(
                              CASE WHEN jsonb_typeof(additional_costs) = 'array'
                                   THEN additional_costs ELSE '[]'::jsonb END
                          ) AS cost_item
                     WHERE cost_item->>'label' IS NOT NULL
                       AND LENGTH(TRIM(cost_item->>'label')) > 0
                     UNION
                     SELECT pac.label
                     FROM price_catalog_additional_costs pac
                     WHERE pac.label IS NOT NULL AND LENGTH(TRIM(pac.label)) > 0
                 ) AS lbl(label)
                 WHERE lbl.label IS NOT NULL AND LENGTH(TRIM(lbl.label)) > 0
                 ORDER BY LOWER(TRIM(lbl.label)) ASC`
        ),
    ]);

    const optionsSet = new Set(costLabelsFromOptions.map((r) => r.name.trim().toLowerCase()));
    const fromCatalog = costLabelsFromCatalog.rows
        .map((r) => r.name.trim())
        .filter((n) => n && !optionsSet.has(n.toLowerCase()));
    const additionalCostLabels = [...costLabelsFromOptions.map((r) => r.name), ...fromCatalog];

    const procedureNameSet = new Set<string>();
    for (const row of namesResult) {
        const normalized = row.name.trim();
        if (normalized) {
            procedureNameSet.add(normalized);
        }
    }
    for (const row of priceCatalogNamesResult.rows) {
        const normalized = row.name.trim();
        if (normalized) {
            procedureNameSet.add(normalized);
        }
    }
    for (const row of procedureOptionsResult) {
        const normalized = row.name.trim();
        if (normalized) {
            procedureNameSet.add(normalized);
        }
    }

    return {
        categories: categoriesResult.map((row) => row.name),
        procedureNames: [...procedureNameSet].sort((left, right) =>
            left.localeCompare(right, 'pl', { sensitivity: 'base' })
        ),
        procedureOptions: procedureOptionsResult.map((row) => ({
            id: row.id,
            name: row.name,
            slug: row.slug,
            category: row.category,
            subcategory: row.subcategory,
            duration_minutes: row.duration_minutes,
            is_active: row.is_active === 1,
        })),
        additionalCostLabels,
    };
}

// ─── Category CRUD ─────────────

export interface PriceManagerCategoryOption {
    id: number;
    name: string;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export async function listPriceManagerCategories(): Promise<PriceManagerCategoryOption[]> {
    await ensurePriceCatalogReady();

    return db
        .select(priceManagerCategoryOptionSelect)
        .from(priceManagerCategoryOptions)
        .orderBy(
            asc(priceManagerCategoryOptions.orderIndex),
            sql`LOWER(${priceManagerCategoryOptions.name}) ASC`
        );
}

export async function createPriceManagerCategory(
    name: string
): Promise<PriceManagerCategoryOption> {
    await ensurePriceCatalogReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Category name is required');
    }

    const existing = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .where(sql`LOWER(${priceManagerCategoryOptions.name}) = LOWER(${trimmed})`)
        .limit(1);

    if (existing.length > 0) {
        throw new Error('Category with this name already exists');
    }

    const result = await db
        .insert(priceManagerCategoryOptions)
        .values({
            name: trimmed,
            orderIndex: await getNextCategoryOrderIndex(),
        })
        .returning(priceManagerCategoryOptionSelect);

    return result[0];
}

export async function updatePriceManagerCategory(
    id: number,
    name: string
): Promise<PriceManagerCategoryOption> {
    await ensurePriceCatalogReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Category name is required');
    }

    const duplicate = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .where(
            and(
                sql`LOWER(${priceManagerCategoryOptions.name}) = LOWER(${trimmed})`,
                ne(priceManagerCategoryOptions.id, id)
            )
        )
        .limit(1);

    if (duplicate.length > 0) {
        throw new Error('Another category with this name already exists');
    }

    const oldRow = await db
        .select({ name: priceManagerCategoryOptions.name })
        .from(priceManagerCategoryOptions)
        .where(eq(priceManagerCategoryOptions.id, id))
        .limit(1);

    if (oldRow.length === 0) {
        throw new Error('Category not found');
    }

    const oldName = oldRow[0].name;

    const result = await db
        .update(priceManagerCategoryOptions)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(eq(priceManagerCategoryOptions.id, id))
        .returning(priceManagerCategoryOptionSelect);

    if (result.length === 0) {
        throw new Error('Category not found');
    }

    await db
        .update(priceCatalogEntries)
        .set({ category: trimmed, updatedAt: new Date() })
        .where(sql`LOWER(${priceCatalogEntries.category}) = LOWER(${oldName})`);

    return result[0];
}

export async function deletePriceManagerCategory(id: number): Promise<void> {
    await ensurePriceCatalogReady();

    const result = await db
        .delete(priceManagerCategoryOptions)
        .where(eq(priceManagerCategoryOptions.id, id))
        .returning({ id: priceManagerCategoryOptions.id });

    if (result.length === 0) {
        throw new Error('Category not found');
    }
}

export async function reorderPriceManagerCategories(
    ids: number[]
): Promise<PriceManagerCategoryOption[]> {
    await ensurePriceCatalogReady();

    const normalizedIds = ids.filter((id) => Number.isInteger(id) && id > 0);
    if (normalizedIds.length === 0 || normalizedIds.length !== ids.length) {
        throw new Error('Invalid category order payload');
    }

    const uniqueIds = new Set(normalizedIds);
    if (uniqueIds.size !== normalizedIds.length) {
        throw new Error('Category order contains duplicates');
    }

    const existing = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .orderBy(
            asc(priceManagerCategoryOptions.orderIndex),
            sql`LOWER(${priceManagerCategoryOptions.name}) ASC`
        );

    const existingIds = existing.map((row) => row.id);
    if (existingIds.length !== normalizedIds.length) {
        throw new Error('Category order does not match current categories');
    }

    const existingSet = new Set(existingIds);
    if (!normalizedIds.every((id) => existingSet.has(id))) {
        throw new Error('Category order contains unknown category id');
    }

    for (let index = 0; index < normalizedIds.length; index += 1) {
        await db
            .update(priceManagerCategoryOptions)
            .set({ orderIndex: index, updatedAt: new Date() })
            .where(eq(priceManagerCategoryOptions.id, normalizedIds[index]));
    }

    return listPriceManagerCategories();
}

// ─── Procedure Name CRUD ─────────────

export interface PriceManagerProcedureNameOption {
    id: number;
    name: string;
    procedure_id: number | null;
    created_at: string;
    updated_at: string;
}

export async function listPriceManagerProcedureNames(): Promise<PriceManagerProcedureNameOption[]> {
    await ensurePriceCatalogReady();

    return db
        .select(priceManagerProcedureNameOptionSelect)
        .from(priceManagerProcedureNameOptions)
        .orderBy(sql`LOWER(${priceManagerProcedureNameOptions.name}) ASC`);
}

export async function createPriceManagerProcedureName(
    name: string,
    procedureId: number | null = null
): Promise<PriceManagerProcedureNameOption> {
    await ensurePriceCatalogReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Procedure name is required');
    }

    const normalizedProcedureId =
        typeof procedureId === 'number' && Number.isInteger(procedureId) ? procedureId : null;

    const existing = await db
        .select({ id: priceManagerProcedureNameOptions.id })
        .from(priceManagerProcedureNameOptions)
        .where(
            and(
                sql`LOWER(${priceManagerProcedureNameOptions.name}) = LOWER(${trimmed})`,
                sql`COALESCE(${priceManagerProcedureNameOptions.procedureId}, 0) = ${normalizedProcedureId ?? 0}`
            )
        )
        .limit(1);

    if (existing.length > 0) {
        throw new Error('Procedure name already exists');
    }

    const result = await db
        .insert(priceManagerProcedureNameOptions)
        .values({ name: trimmed, procedureId: normalizedProcedureId })
        .returning(priceManagerProcedureNameOptionSelect);

    return result[0];
}

export async function updatePriceManagerProcedureName(
    id: number,
    name: string
): Promise<PriceManagerProcedureNameOption> {
    await ensurePriceCatalogReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Procedure name is required');
    }

    const oldRow = await db
        .select({
            name: priceManagerProcedureNameOptions.name,
            procedure_id: priceManagerProcedureNameOptions.procedureId,
        })
        .from(priceManagerProcedureNameOptions)
        .where(eq(priceManagerProcedureNameOptions.id, id))
        .limit(1);

    if (oldRow.length === 0) {
        throw new Error('Procedure name option not found');
    }

    const procedureId = oldRow[0].procedure_id;
    const oldName = oldRow[0].name;

    const duplicate = await db
        .select({ id: priceManagerProcedureNameOptions.id })
        .from(priceManagerProcedureNameOptions)
        .where(
            and(
                sql`LOWER(${priceManagerProcedureNameOptions.name}) = LOWER(${trimmed})`,
                sql`COALESCE(${priceManagerProcedureNameOptions.procedureId}, 0) = ${procedureId ?? 0}`,
                ne(priceManagerProcedureNameOptions.id, id)
            )
        )
        .limit(1);

    if (duplicate.length > 0) {
        throw new Error('Another procedure name with this value already exists');
    }

    const result = await db
        .update(priceManagerProcedureNameOptions)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(eq(priceManagerProcedureNameOptions.id, id))
        .returning(priceManagerProcedureNameOptionSelect);

    await db
        .update(priceCatalogEntries)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(sql`LOWER(${priceCatalogEntries.name}) = LOWER(${oldName})`);

    return result[0];
}

export async function deletePriceManagerProcedureName(id: number): Promise<void> {
    await ensurePriceCatalogReady();

    const result = await db
        .delete(priceManagerProcedureNameOptions)
        .where(eq(priceManagerProcedureNameOptions.id, id))
        .returning({ id: priceManagerProcedureNameOptions.id });

    if (result.length === 0) {
        throw new Error('Procedure name option not found');
    }
}

// ─── Additional Cost Label CRUD ─────────────

export interface PriceManagerAdditionalCostLabelOption {
    id: number;
    name: string;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export async function listPriceManagerAdditionalCostLabels(): Promise<
    PriceManagerAdditionalCostLabelOption[]
> {
    await ensurePriceCatalogReady();

    return db
        .select(priceManagerAdditionalCostLabelOptionSelect)
        .from(priceManagerAdditionalCostLabelOptions)
        .orderBy(
            asc(priceManagerAdditionalCostLabelOptions.orderIndex),
            sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) ASC`
        );
}

export async function createPriceManagerAdditionalCostLabel(
    name: string
): Promise<PriceManagerAdditionalCostLabelOption> {
    await ensurePriceCatalogReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Additional cost label is required');
    }

    // Get-or-create: return existing if label already exists (backwards compat with existing entries)
    const existing = await db
        .select(priceManagerAdditionalCostLabelOptionSelect)
        .from(priceManagerAdditionalCostLabelOptions)
        .where(sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) = LOWER(${trimmed})`)
        .limit(1);

    if (existing.length > 0) {
        return existing[0];
    }

    const result = await db
        .insert(priceManagerAdditionalCostLabelOptions)
        .values({
            name: trimmed,
            orderIndex: await getNextAdditionalCostLabelOrderIndex(),
        })
        .returning(priceManagerAdditionalCostLabelOptionSelect);

    return result[0];
}

export async function updatePriceManagerAdditionalCostLabel(
    id: number,
    name: string
): Promise<PriceManagerAdditionalCostLabelOption> {
    await ensurePriceCatalogReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Additional cost label is required');
    }

    const duplicate = await db
        .select({ id: priceManagerAdditionalCostLabelOptions.id })
        .from(priceManagerAdditionalCostLabelOptions)
        .where(
            and(
                sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) = LOWER(${trimmed})`,
                ne(priceManagerAdditionalCostLabelOptions.id, id)
            )
        )
        .limit(1);

    if (duplicate.length > 0) {
        throw new Error('Another additional cost label with this name already exists');
    }

    const result = await db
        .update(priceManagerAdditionalCostLabelOptions)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(eq(priceManagerAdditionalCostLabelOptions.id, id))
        .returning(priceManagerAdditionalCostLabelOptionSelect);

    if (result.length === 0) {
        throw new Error('Additional cost label not found');
    }

    return result[0];
}

export async function deletePriceManagerAdditionalCostLabel(id: number): Promise<void> {
    await ensurePriceCatalogReady();

    const result = await db
        .delete(priceManagerAdditionalCostLabelOptions)
        .where(eq(priceManagerAdditionalCostLabelOptions.id, id))
        .returning({ id: priceManagerAdditionalCostLabelOptions.id });

    if (result.length === 0) {
        throw new Error('Additional cost label not found');
    }
}

export async function upsertPriceManagerAdditionalCostLabelOption(
    name: string | null | undefined
): Promise<void> {
    await ensurePriceCatalogReady();

    const normalized = name?.trim();
    if (!normalized) return;

    const existing = await db
        .select({ id: priceManagerAdditionalCostLabelOptions.id })
        .from(priceManagerAdditionalCostLabelOptions)
        .where(sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) = LOWER(${normalized})`)
        .limit(1);

    if (existing[0]) {
        await db
            .update(priceManagerAdditionalCostLabelOptions)
            .set({ updatedAt: new Date() })
            .where(eq(priceManagerAdditionalCostLabelOptions.id, existing[0].id));
        return;
    }

    await db.insert(priceManagerAdditionalCostLabelOptions).values({
        name: normalized,
        orderIndex: await getNextAdditionalCostLabelOrderIndex(),
    });
}
