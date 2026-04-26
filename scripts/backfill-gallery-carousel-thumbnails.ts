import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { config } from 'dotenv';
import { and, asc, eq, isNull, or } from 'drizzle-orm';
import {
    createGalleryCarouselThumbnailBuffer,
    uploadManagedImageBuffer,
} from '@/server/services/imageUploadProcessing';

config({ path: '.env.local' });
config();

type GalleryRow = {
    id: number;
    sectionKey: string;
    filename: string | null;
    originalName: string | null;
    url: string;
    originalUrl: string | null;
    webpUrl: string | null;
    thumbnailUrl: string | null;
};

function hasFlag(flag: string): boolean {
    return process.argv.includes(flag);
}

function readOption(name: string): string | undefined {
    const index = process.argv.indexOf(name);
    return index >= 0 ? process.argv[index + 1] : undefined;
}

function sanitizeBaseName(value: string): string {
    return value
        .replace(/\.[a-z0-9]+$/i, '')
        .normalize('NFKD')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
}

async function loadImageSource(src: string): Promise<Buffer> {
    if (src.startsWith('/')) {
        const normalized = path.posix.normalize(src);
        if (normalized.includes('..')) {
            throw new Error(`Invalid local source path: ${src}`);
        }

        return readFile(path.join(process.cwd(), 'public', normalized.replace(/^\/+/, '')));
    }

    const response = await fetch(src, {
        signal: AbortSignal.timeout(10_000),
        headers: {
            Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*;q=0.8',
        },
    });

    if (!response.ok) {
        throw new Error(`Unable to fetch source image (${response.status})`);
    }

    return Buffer.from(await response.arrayBuffer());
}

function buildThumbnailFilename(row: GalleryRow): string {
    const baseName =
        sanitizeBaseName(row.filename || row.originalName || `gallery-photo-${row.id}`) ||
        `gallery-photo-${row.id}`;

    return `${baseName}-${row.id}-thumb.webp`;
}

async function main() {
    const [{ db }, { gallerySectionPhotos }] = await Promise.all([
        import('@/db/drizzle'),
        import('@/db/schema'),
    ]);
    const dryRun = hasFlag('--dry-run');
    const force = hasFlag('--force');
    const sectionKey = readOption('--section');
    const limit = Number.parseInt(readOption('--limit') || '0', 10);

    const whereClause = force
        ? sectionKey
            ? eq(gallerySectionPhotos.sectionKey, sectionKey)
            : undefined
        : sectionKey
          ? and(
                eq(gallerySectionPhotos.sectionKey, sectionKey),
                or(
                    isNull(gallerySectionPhotos.thumbnailUrl),
                    eq(gallerySectionPhotos.thumbnailUrl, '')
                )
            )
          : or(
                isNull(gallerySectionPhotos.thumbnailUrl),
                eq(gallerySectionPhotos.thumbnailUrl, '')
            );

    const baseQuery = db
        .select({
            id: gallerySectionPhotos.id,
            sectionKey: gallerySectionPhotos.sectionKey,
            filename: gallerySectionPhotos.filename,
            originalName: gallerySectionPhotos.originalName,
            url: gallerySectionPhotos.url,
            originalUrl: gallerySectionPhotos.originalUrl,
            webpUrl: gallerySectionPhotos.webpUrl,
            thumbnailUrl: gallerySectionPhotos.thumbnailUrl,
        })
        .from(gallerySectionPhotos)
        .orderBy(asc(gallerySectionPhotos.id));

    const rows = await (whereClause ? baseQuery.where(whereClause) : baseQuery).limit(
        limit > 0 ? limit : 10_000
    );

    if (rows.length === 0) {
        console.log('No gallery photos require thumbnail backfill.');
        return;
    }

    console.log(
        `Processing ${rows.length} gallery photos${dryRun ? ' (dry run)' : ''}${force ? ' with force' : ''}.`
    );

    let processed = 0;
    let skipped = 0;
    let failed = 0;

    for (const row of rows as GalleryRow[]) {
        const sourceUrl = row.originalUrl || row.webpUrl || row.url;

        if (!sourceUrl) {
            skipped += 1;
            console.warn(`Skipping row ${row.id}: missing source URL.`);
            continue;
        }

        try {
            const sourceBuffer = await loadImageSource(sourceUrl);
            const thumbnailBuffer = await createGalleryCarouselThumbnailBuffer(sourceBuffer);
            const thumbnailFilename = buildThumbnailFilename(row);

            if (dryRun) {
                processed += 1;
                console.log(
                    `[dry-run] row=${row.id} section=${row.sectionKey} -> ${thumbnailFilename}`
                );
                continue;
            }

            const uploaded = await uploadManagedImageBuffer({
                filename: thumbnailFilename,
                buffer: thumbnailBuffer,
                contentType: 'image/webp',
            });

            await db
                .update(gallerySectionPhotos)
                .set({ thumbnailUrl: uploaded.publicUrl })
                .where(eq(gallerySectionPhotos.id, row.id));

            processed += 1;
            console.log(`Updated row ${row.id} -> ${uploaded.publicUrl}`);
        } catch (error) {
            failed += 1;
            console.error(`Failed for row ${row.id}:`, error);
        }
    }

    console.log(
        `Backfill complete. processed=${processed} skipped=${skipped} failed=${failed}${dryRun ? ' (dry run)' : ''}`
    );
}

main().catch((error) => {
    console.error('Gallery thumbnail backfill failed.', error);
    process.exitCode = 1;
});
