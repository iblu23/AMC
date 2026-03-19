#!/usr/bin/env node
/**
 * Run the additional costs required/counts_toward_max migration.
 * Adds columns to price_catalog_additional_costs for min/max auto-selection logic.
 *
 * Usage: npm run db:migrate-additional-costs
 * Or: node scripts/run-additional-costs-migration.js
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
    process.env.POSTGRES_URL;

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
    const sqlPath = path.join(__dirname, 'add-additional-costs-required-counts-toward-max.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await pool.query(sql);
    console.log('Migration completed: required and counts_toward_max columns added to price_catalog_additional_costs.');
}

main()
    .catch((err) => {
        console.error('Migration failed:', err.message);
        process.exit(1);
    })
    .finally(() => pool.end());
