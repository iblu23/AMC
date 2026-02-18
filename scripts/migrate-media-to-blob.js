import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import db from '../server/config/database.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');
const publicRoot = path.join(projectRoot, 'public');

const isDryRun = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
//  R2 client
// ---------------------------------------------------------------------------
function buildR2Client() {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    if (!accountId || !accessKeyId || !secretAccessKey) {
        throw new Error(
            'R2 credentials missing. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY.'
        );
    }
    return new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId, secretAccessKey },
    });
}

function r2PublicUrl(key) {
    const base = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
    if (base) return `${base}/${key}`;
    const accountId = process.env.R2_ACCOUNT_ID;
    const bucket = process.env.R2_BUCKET;
    return `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`;
}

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

async function migrateTarget({ table, idColumn, urlColumn }, r2Client) {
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

        const key = normalizeUrlPath(url);
        const fileBuffer = fs.readFileSync(localFilePath);
        const bucket = process.env.R2_BUCKET;

        await r2Client.send(
            new PutObjectCommand({
                Bucket: bucket,
                Key: key,
                Body: fileBuffer,
                ContentLength: fileBuffer.length,
            })
        );

        const newUrl = r2PublicUrl(key);
        await db.query(`UPDATE ${table} SET ${urlColumn} = $1 WHERE ${idColumn} = $2`, [
            newUrl,
            id,
        ]);

        result.migrated += 1;
        console.log(`[OK] ${table}.${urlColumn} id=${id} migrated -> ${newUrl}`);
    }

    return result;
}

async function main() {
    if (!isDryRun && (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !process.env.R2_BUCKET)) {
        throw new Error(
            'R2 credentials required. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET before running migration.'
        );
    }

    const r2Client = isDryRun ? null : buildR2Client();

    console.log(
        `Starting legacy media migration (${isDryRun ? 'DRY RUN' : 'LIVE'}) from local /uploads|/media to Cloudflare R2...`
    );

    const summaries = [];
    for (const target of TARGETS) {
        summaries.push(await migrateTarget(target, r2Client));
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
