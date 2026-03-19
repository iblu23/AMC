#!/usr/bin/env node
/**
 * Run migration for additional costs range columns.
 * Adds amount_mode, amount_min, amount_max and backfills data.
 *
 * Usage:
 *   node scripts/run-additional-costs-range-migration.js
 */

import pg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env.local') });

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;

const pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl:
        DATABASE_URL?.includes('localhost') || DATABASE_URL?.includes('127.0.0.1')
            ? false
            : { rejectUnauthorized: false },
});

async function main() {
    if (!DATABASE_URL) {
        throw new Error('DATABASE_URL is not set. Set it in .env or .env.local');
    }

    const sqlPath = path.join(__dirname, 'add-additional-costs-range-columns.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    await pool.query(sql);

    console.log(
        'Migration completed: amount_mode, amount_min and amount_max configured for price_catalog_additional_costs.'
    );
}

main()
    .catch((error) => {
        console.error('Migration failed:', error.message);
        process.exit(1);
    })
    .finally(() => pool.end());
