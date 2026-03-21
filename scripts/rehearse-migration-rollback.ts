#!/usr/bin/env tsx

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { Pool } from 'pg';

config({ path: '.env.local' });
config();

type JournalEntry = {
    idx: number;
    tag: string;
};

const repoRoot = process.cwd();
const journalPath = path.join(repoRoot, 'drizzle', 'meta', '_journal.json');
const rollbackDir = path.join(repoRoot, 'db', 'migrations', 'rollbacks');
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error('DATABASE_URL is required for rollback rehearsal');
}

function parseVerificationTargets(
    content: string,
    label: 'verify-absent' | 'verify-present'
): string[] {
    const match = content.match(new RegExp(`^--\\s*${label}:\\s*(.+)$`, 'm'));
    if (!match) {
        return [];
    }

    return match[1]
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
}

async function readLatestMigration(): Promise<JournalEntry> {
    const raw = await fs.readFile(journalPath, 'utf8');
    const parsed = JSON.parse(raw) as { entries?: JournalEntry[] };
    const latest = parsed.entries?.at(-1);

    if (!latest || latest.idx === 0) {
        throw new Error('No non-baseline migration found for rollback rehearsal');
    }

    return latest;
}

async function assertTableState(
    pool: Pool,
    tableName: string,
    shouldExist: boolean
): Promise<void> {
    const { rows } = await pool.query<{ relation: string | null }>(
        'SELECT to_regclass($1) AS relation',
        [`public.${tableName}`]
    );

    const exists = rows[0]?.relation !== null;
    if (exists !== shouldExist) {
        throw new Error(
            shouldExist
                ? `Expected table ${tableName} to exist after rollback rehearsal`
                : `Expected table ${tableName} to be removed by rollback rehearsal`
        );
    }
}

async function main(): Promise<void> {
    const latest = await readLatestMigration();
    const rollbackPath = path.join(rollbackDir, `${latest.tag}.sql`);
    const rollbackSql = await fs.readFile(rollbackPath, 'utf8');
    const verifyAbsent = parseVerificationTargets(rollbackSql, 'verify-absent');
    const verifyPresent = parseVerificationTargets(rollbackSql, 'verify-present');
    const pool = new Pool({ connectionString: databaseUrl });

    try {
        await pool.query(rollbackSql);

        for (const tableName of verifyAbsent) {
            await assertTableState(pool, tableName, false);
        }

        for (const tableName of verifyPresent) {
            await assertTableState(pool, tableName, true);
        }

        console.log(`Rollback rehearsal passed for ${latest.tag}.`);
    } finally {
        await pool.end();
    }
}

void main();
