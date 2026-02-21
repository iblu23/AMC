#!/usr/bin/env node
/**
 * Migrate local image URLs in production DB to Cloudflare R2.
 *
 * Reads all rows from gallery_section_photos, section_backgrounds, and staff
 * that have local /uploads/, /Gallery/, or /team/ URLs, uploads the files to R2,
 * and updates the DB with the new R2 public URLs.
 *
 * Usage: node scripts/migrate-local-to-r2.js [--dry-run]
 */

import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { execFileSync } from 'child_process';

neonConfig.webSocketConstructor = ws;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '..', 'public');

const DRY_RUN = process.argv.includes('--dry-run');

// R2 config
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET = process.env.R2_BUCKET;
const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
const DATABASE_URL = process.env.DATABASE_URL || process.env.data_DATABASE_URL;

if (!DATABASE_URL) {
    console.error('DATABASE_URL not set');
    process.exit(1);
}
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_URL) {
    console.error('R2 env vars not fully set');
    process.exit(1);
}

// --- SigV4 signing (same as upload.js) ---
function sha256Hex(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
}
function hmacSha256(key, data) {
    return crypto.createHmac('sha256', key).update(data).digest();
}
function hmacSha256Hex(key, data) {
    return crypto.createHmac('sha256', key).update(data).digest('hex');
}

function sigV4Sign(method, url, headers, bodyBuffer) {
    const now = new Date();
    const dateStamp = now
        .toISOString()
        .replace(/[:-]|\.\d{3}/g, '')
        .slice(0, 8);
    const amzDate =
        now
            .toISOString()
            .replace(/[:-]|\.\d{3}/g, '')
            .slice(0, 15) + 'Z';
    const region = 'auto';
    const service = 's3';
    const payloadHash = bodyBuffer
        ? sha256Hex(bodyBuffer)
        : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    const signedHeaders = {
        ...headers,
        'x-amz-date': amzDate,
        'x-amz-content-sha256': payloadHash,
    };
    const canonicalHeaders =
        Object.entries(signedHeaders)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k.toLowerCase()}:${v.trim()}`)
            .join('\n') + '\n';
    const signedHeaderNames = Object.keys(signedHeaders)
        .sort()
        .map((k) => k.toLowerCase())
        .join(';');
    const parsedUrl = new URL(url);
    const canonicalRequest = [
        method,
        parsedUrl.pathname,
        parsedUrl.searchParams.toString(),
        canonicalHeaders,
        signedHeaderNames,
        payloadHash,
    ].join('\n');
    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
        'AWS4-HMAC-SHA256',
        amzDate,
        credentialScope,
        sha256Hex(canonicalRequest),
    ].join('\n');
    const kDate = hmacSha256(`AWS4${R2_SECRET_ACCESS_KEY}`, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, service);
    const signingKey = hmacSha256(kService, 'aws4_request');
    const signature = hmacSha256Hex(signingKey, stringToSign);
    const authorization = `AWS4-HMAC-SHA256 Credential=${R2_ACCESS_KEY_ID}/${credentialScope}, SignedHeaders=${signedHeaderNames}, Signature=${signature}`;
    return { ...signedHeaders, Authorization: authorization };
}

async function r2Upload(key, filePath) {
    const bodyBuffer = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeMap = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.avif': 'image/avif',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
    };
    const contentType = mimeMap[ext] || 'application/octet-stream';
    const hostname = `${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
    const url = `https://${hostname}/${R2_BUCKET}/${key}`;
    const headers = {
        Host: hostname,
        'Content-Type': contentType,
        'Content-Length': String(bodyBuffer.length),
    };
    const signedHeaders = sigV4Sign('PUT', url, headers, bodyBuffer);

    const tmpFile = `/tmp/r2-migrate-${crypto.randomBytes(8).toString('hex')}`;
    fs.writeFileSync(tmpFile, bodyBuffer);
    try {
        const args = ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-X', 'PUT'];
        for (const [k, v] of Object.entries(signedHeaders)) {
            args.push('-H', `${k}: ${v}`);
        }
        args.push('--data-binary', `@${tmpFile}`, url);
        const result = execFileSync('curl', args, { timeout: 60000 }).toString().trim();
        const statusCode = parseInt(result, 10);
        if (statusCode < 200 || statusCode >= 300)
            throw new Error(`R2 PUT ${key} failed: HTTP ${statusCode}`);
        return `${R2_PUBLIC_URL}/${key}`;
    } finally {
        try {
            fs.unlinkSync(tmpFile);
        } catch {
            /* ignore cleanup errors */
        }
    }
}

function resolveLocalPath(dbUrl) {
    // Strip query string
    const clean = dbUrl.split('?')[0];
    // Try public/<path>
    const candidate = path.join(publicDir, clean.replace(/^\//, ''));
    if (fs.existsSync(candidate)) return candidate;
    return null;
}

function isLocalUrl(url) {
    return (
        url &&
        !url.startsWith('http') &&
        (url.startsWith('/uploads/') ||
            url.startsWith('/Gallery/') ||
            url.startsWith('/team/') ||
            url.startsWith('/media/') ||
            url.startsWith('/icons/') ||
            url.startsWith('/images/'))
    );
}

async function main() {
    const pool = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
    let uploaded = 0,
        skipped = 0,
        failed = 0;

    async function migrateTable(tableName, urlColumn, idColumn = 'id', extraWhere = '') {
        const where = extraWhere ? `WHERE ${extraWhere}` : '';
        const { rows } = await pool.query(
            `SELECT ${idColumn}, ${urlColumn} FROM ${tableName} ${where} ORDER BY ${idColumn}`
        );
        console.log(`\n--- ${tableName} (${rows.length} rows) ---`);

        for (const row of rows) {
            const oldUrl = row[urlColumn];
            if (!isLocalUrl(oldUrl)) {
                continue;
            }

            const localPath = resolveLocalPath(oldUrl);
            if (!localPath) {
                console.log(`  SKIP ${row[idColumn]}: file not found locally for ${oldUrl}`);
                skipped++;
                continue;
            }

            // Build R2 key preserving the path structure
            const r2Key = oldUrl.replace(/^\//, '');

            if (DRY_RUN) {
                console.log(`  DRY ${row[idColumn]}: ${oldUrl} -> ${R2_PUBLIC_URL}/${r2Key}`);
                uploaded++;
                continue;
            }

            try {
                const newUrl = await r2Upload(r2Key, localPath);
                await pool.query(
                    `UPDATE ${tableName} SET ${urlColumn} = $1 WHERE ${idColumn} = $2`,
                    [newUrl, row[idColumn]]
                );
                console.log(`  OK  ${row[idColumn]}: ${oldUrl} -> ${newUrl}`);
                uploaded++;
            } catch (e) {
                console.error(`  ERR ${row[idColumn]}: ${e.message}`);
                failed++;
            }
        }
    }

    try {
        await migrateTable('gallery_section_photos', 'url');
        await migrateTable('section_backgrounds', 'url');
        await migrateTable('staff', 'image_url');
        // profiles_media was empty but include for completeness
        await migrateTable('profiles_media', 'url');
    } finally {
        await pool.end();
    }

    console.log(`\n=== Migration ${DRY_RUN ? '(DRY RUN) ' : ''}complete ===`);
    console.log(`Uploaded: ${uploaded}, Skipped: ${skipped}, Failed: ${failed}`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
