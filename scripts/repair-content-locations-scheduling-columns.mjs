#!/usr/bin/env node
/**
 * Idempotent repair: adds content_locations.scheduled_publish_at and auto_expire_at
 * when migrations 0035/0057 were not applied. Safe to run multiple times.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import dotenv from 'dotenv';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(root, '.env.local') });
dotenv.config({ path: join(root, '.env') });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    console.error('DATABASE_URL is not set');
    process.exit(1);
}

const sql = readFileSync(
    join(root, 'drizzle/0062_content_locations_scheduling_columns.sql'),
    'utf8'
);

const client = new pg.Client({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes('localhost') ? undefined : { rejectUnauthorized: false },
});

try {
    await client.connect();
    await client.query(sql);
    const verify = await client.query(
        `SELECT column_name FROM information_schema.columns
         WHERE table_name = 'content_locations'
           AND column_name IN ('scheduled_publish_at', 'auto_expire_at')
         ORDER BY column_name`
    );
    console.log(
        'content_locations scheduling columns:',
        verify.rows.map((r) => r.column_name).join(', ') || '(none)'
    );
} catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
} finally {
    await client.end();
}
