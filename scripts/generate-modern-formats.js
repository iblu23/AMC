/**
 * Generate WebP and AVIF variants for all images in public/
 * These are used by the <OptimizedImage> component's <picture> element.
 * 
 * Usage: node scripts/generate-modern-formats.js
 */
import sharp from 'sharp';
import { readdir, stat, access } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const DIRS = [
    path.join(ROOT, 'public/Gallery'),
    path.join(ROOT, 'public/images'),
    path.join(ROOT, 'public/icons'),
];

const QUALITY = { webp: 82, avif: 50 };
const EXCLUDE = ['node_modules', '.git', 'dist'];

let created = 0;
let skipped = 0;

async function fileExists(p) {
    try { await access(p); return true; } catch { return false; }
}

async function processFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (!['.jpg', '.jpeg', '.png'].includes(ext)) return;

    const base = filePath.replace(/\.(jpg|jpeg|png)$/i, '');

    // Generate WebP
    const webpPath = base + '.webp';
    if (!(await fileExists(webpPath))) {
        try {
            await sharp(filePath).webp({ quality: QUALITY.webp, effort: 6 }).toFile(webpPath);
            const s = await stat(webpPath);
            console.log(`  ✅ WebP: ${path.basename(webpPath)} (${(s.size / 1024).toFixed(1)}KB)`);
            created++;
        } catch (e) {
            console.warn(`  ⚠️  WebP failed: ${path.basename(filePath)} — ${e.message}`);
        }
    } else {
        skipped++;
    }

    // Generate AVIF
    const avifPath = base + '.avif';
    if (!(await fileExists(avifPath))) {
        try {
            await sharp(filePath).avif({ quality: QUALITY.avif, effort: 4 }).toFile(avifPath);
            const s = await stat(avifPath);
            console.log(`  ✅ AVIF: ${path.basename(avifPath)} (${(s.size / 1024).toFixed(1)}KB)`);
            created++;
        } catch (e) {
            console.warn(`  ⚠️  AVIF failed: ${path.basename(filePath)} — ${e.message}`);
        }
    } else {
        skipped++;
    }
}

async function walkDir(dir) {
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }

    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!EXCLUDE.includes(entry.name)) await walkDir(full);
        } else {
            await processFile(full);
        }
    }
}

async function main() {
    console.log('🖼️  Generating modern image formats (WebP + AVIF)...\n');

    for (const dir of DIRS) {
        if (await fileExists(dir)) {
            console.log(`📁 ${path.relative(ROOT, dir)}/`);
            await walkDir(dir);
        }
    }

    console.log(`\n✨ Done! Created: ${created}, Skipped (already exist): ${skipped}`);
}

main().catch(console.error);
