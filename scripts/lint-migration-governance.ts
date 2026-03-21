#!/usr/bin/env tsx

import { promises as fs } from 'node:fs';
import path from 'node:path';

type JournalEntry = {
    idx: number;
    tag: string;
};

const repoRoot = process.cwd();
const drizzleDir = path.join(repoRoot, 'drizzle');
const journalPath = path.join(drizzleDir, 'meta', '_journal.json');
const rollbackDir = path.join(repoRoot, 'db', 'migrations', 'rollbacks');
const runtimeScanRoots = [
    path.join(repoRoot, 'src'),
    path.join(repoRoot, 'lib'),
    path.join(repoRoot, 'middleware.ts'),
];

const migrationFilePattern = /^\d{4}_[a-z0-9]+(?:_[a-z0-9]+)*\.sql$/;
const runtimeDdlPattern =
    /\b(?:CREATE|ALTER|DROP|TRUNCATE)\s+(?:TABLE|INDEX|TYPE|SCHEMA)\b|\bCREATE\s+UNIQUE\s+INDEX\b/i;

async function exists(targetPath: string): Promise<boolean> {
    try {
        await fs.access(targetPath);
        return true;
    } catch {
        return false;
    }
}

async function listSqlFiles(directory: string): Promise<string[]> {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    return entries
        .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
        .map((entry) => entry.name)
        .sort();
}

async function collectRuntimeFiles(targetPath: string): Promise<string[]> {
    const stats = await fs.stat(targetPath);

    if (stats.isFile()) {
        return [targetPath];
    }

    const entries = await fs.readdir(targetPath, { withFileTypes: true });
    const files = await Promise.all(
        entries.map(async (entry) => {
            const entryPath = path.join(targetPath, entry.name);
            if (entry.isDirectory()) {
                if (['__tests__', '__mocks__'].includes(entry.name)) {
                    return [];
                }

                return collectRuntimeFiles(entryPath);
            }

            if (!/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
                return [];
            }

            if (/\.(test|spec)\.(ts|tsx|js|jsx)$/.test(entry.name)) {
                return [];
            }

            return [entryPath];
        })
    );

    return files.flat();
}

async function readJournalEntries(): Promise<JournalEntry[]> {
    const raw = await fs.readFile(journalPath, 'utf8');
    const parsed = JSON.parse(raw) as { entries?: JournalEntry[] };
    return parsed.entries ?? [];
}

async function main(): Promise<void> {
    const errors: string[] = [];
    const sqlFiles = await listSqlFiles(drizzleDir);

    for (const fileName of sqlFiles) {
        if (!migrationFilePattern.test(fileName)) {
            errors.push(`Migration file ${fileName} does not match NNNN_snake_case.sql naming.`);
        }
    }

    const journalEntries = await readJournalEntries();

    for (const entry of journalEntries) {
        const migrationFile = `${entry.tag}.sql`;
        if (!sqlFiles.includes(migrationFile)) {
            errors.push(`Journal entry ${entry.tag} is missing ${migrationFile} in drizzle/.`);
        }
    }

    const latestEntry = journalEntries.at(-1);
    if (latestEntry && latestEntry.idx > 0) {
        const rollbackPath = path.join(rollbackDir, `${latestEntry.tag}.sql`);
        if (!(await exists(rollbackPath))) {
            errors.push(
                `Latest migration ${latestEntry.tag} is missing rollback file db/migrations/rollbacks/${latestEntry.tag}.sql.`
            );
        }
    }

    const runtimeFiles = (
        await Promise.all(
            runtimeScanRoots.filter(Boolean).map((target) => collectRuntimeFiles(target))
        )
    ).flat();

    for (const filePath of runtimeFiles) {
        const content = await fs.readFile(filePath, 'utf8');
        if (runtimeDdlPattern.test(content)) {
            errors.push(
                `Runtime DDL detected in ${path.relative(repoRoot, filePath)}. Move schema changes into drizzle/ migrations.`
            );
        }
    }

    if (errors.length > 0) {
        console.error('Migration governance checks failed:');
        for (const issue of errors) {
            console.error(`- ${issue}`);
        }
        process.exitCode = 1;
        return;
    }

    console.log('Migration governance checks passed.');
}

void main();
