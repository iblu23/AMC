#!/usr/bin/env node
/**
 * Backfill price_manager_additional_cost_label_options from existing price catalog data.
 * Run once for backwards compatibility when labels like "Znieczulenie ogólne" exist in
 * price_catalog_entries.additional_costs or price_catalog_additional_costs but not in
 * the options table.
 *
 * Usage: npm run db:backfill-cost-labels
 */

import pg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env.local') });

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

const pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl:
        DATABASE_URL?.includes('localhost') || DATABASE_URL?.includes('127.0.0.1')
            ? false
            : { rejectUnauthorized: false },
});

async function main() {
    if (!DATABASE_URL) {
        throw new Error('DATABASE_URL is not set');
    }
    const sqlPath = path.join(__dirname, 'add-additional-cost-label-options.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await pool.query(sql);
    console.log('Backfill completed: additional cost labels synced from existing entries.');
}

main()
    .catch((err) => {
        console.error('Backfill failed:', err.message);
        process.exit(1);
    })
    .finally(() => pool.end());
