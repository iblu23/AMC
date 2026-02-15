import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { put } from '@vercel/blob';
import db from '../server/config/database.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');
const publicRoot = path.join(projectRoot, 'public');

const isDryRun = process.argv.includes('--dry-run');

const TARGETS = [
    { table: 'images', idColumn: 'id', urlColumn: 'url' },
    { table: 'gallery_section_photos', idColumn: 'id', urlColumn: 'url' },
    { table: 'section_backgrounds', idColumn: 'id', urlColumn: 'url' },
    { table: 'staff', idColumn: 'id', urlColumn: 'image_url' },
    { table: 'news', idColumn: 'id', urlColumn: 'image_url' },
    { table: 'services', idColumn: 'id', urlColumn: 'image_url' },
    { table: 'procedures', idColumn: 'id', urlColumn: 'image_url' },
    { table: 'specialties', idColumn: 'id', urlColumn: 'image_url' },
    { table: 'specialties', idColumn: 'id', urlColumn: 'panel_image_url' },
];

function isLegacyMediaUrl(url) {
    return typeof url === 'string' && (url.startsWith('/uploads/') || url.startsWith('/media/'));
}

function normalizeUrlPath(url) {
    return url.split('?')[0].replace(/^\/+/, '');
}

function toLocalFilePath(url) {
    return path.join(publicRoot, normalizeUrlPath(url));
}

async function migrateTarget({ table, idColumn, urlColumn }) {
    const result = {
        table,
        urlColumn,
        total: 0,
        migrated: 0,
        missing: 0,
        skipped: 0,
    };

    const { rows } = await db.query(
        `
        SELECT ${idColumn} AS id, ${urlColumn} AS url
        FROM ${table}
        WHERE ${urlColumn} LIKE '/uploads/%' OR ${urlColumn} LIKE '/media/%'
    `
    );

    result.total = rows.length;

    if (rows.length === 0) {
        return result;
    }

    for (const row of rows) {
        const { id, url } = row;

        if (!isLegacyMediaUrl(url)) {
            result.skipped += 1;
            continue;
        }

        const localFilePath = toLocalFilePath(url);
        if (!fs.existsSync(localFilePath)) {
            result.missing += 1;
            console.warn(`[MISSING] ${table}.${urlColumn} id=${id} -> ${url}`);
            continue;
        }

        if (isDryRun) {
            result.migrated += 1;
            console.log(`[DRY-RUN] ${table}.${urlColumn} id=${id} would be migrated`);
            continue;
        }

        const blobPath = normalizeUrlPath(url);
        const blob = await put(blobPath, fs.readFileSync(localFilePath), {
            access: 'public',
            addRandomSuffix: false,
        });

        await db.query(`UPDATE ${table} SET ${urlColumn} = $1 WHERE ${idColumn} = $2`, [
            blob.url,
            id,
        ]);

        result.migrated += 1;
        console.log(`[OK] ${table}.${urlColumn} id=${id} migrated -> ${blob.url}`);
    }

    return result;
}

async function main() {
    if (!isDryRun && !process.env.BLOB_READ_WRITE_TOKEN) {
        throw new Error('BLOB_READ_WRITE_TOKEN is required. Set it before running migration.');
    }

    console.log(
        `Starting legacy media migration (${isDryRun ? 'DRY RUN' : 'LIVE'}) from local /uploads|/media to Blob URLs...`
    );

    const summaries = [];
    for (const target of TARGETS) {
        summaries.push(await migrateTarget(target));
    }

    const totals = summaries.reduce(
        (acc, item) => {
            acc.total += item.total;
            acc.migrated += item.migrated;
            acc.missing += item.missing;
            acc.skipped += item.skipped;
            return acc;
        },
        { total: 0, migrated: 0, missing: 0, skipped: 0 }
    );

    console.log('\nMigration summary:');
    for (const item of summaries) {
        console.log(
            `- ${item.table}.${item.urlColumn}: total=${item.total}, migrated=${item.migrated}, missing=${item.missing}, skipped=${item.skipped}`
        );
    }

    console.log(
        `\nTOTAL: total=${totals.total}, migrated=${totals.migrated}, missing=${totals.missing}, skipped=${totals.skipped}`
    );

    if (totals.missing > 0) {
        console.warn('Some records were skipped because files are missing in local public/.');
    }
}

main()
    .catch((error) => {
        console.error('Migration failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.end();
    });
