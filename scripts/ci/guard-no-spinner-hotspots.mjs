#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = process.cwd();
const TARGETS = [
    'src/components/booking',
    'src/components/documents',
    'src/components/images',
    'src/components/international',
    'src/components/OurCenter',
    'src/components/ConsultationPage.tsx',
    'src/components/FeaturedGallery.tsx',
    'src/components/BookingWidget.tsx',
    'src/components/UnifiedPriceList.tsx',
    'src/components/CurrencySelector.tsx',
    'src/components/CertificationsModal.tsx',
    'src/app/[locale]/(marketing)/aktualnosci/_client.tsx',
    'src/app/[locale]/(marketing)/zespol/_client.tsx',
];

const SOURCE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx']);
const SPINNER_REGEX = /animate-spin|Loader2/g;

function walkFiles(path) {
    const abs = join(ROOT, path);
    const stats = statSync(abs);
    if (stats.isFile()) return [path];

    const entries = readdirSync(abs, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        const rel = join(path, entry.name);
        if (entry.isDirectory()) {
            files.push(...walkFiles(rel));
            continue;
        }

        if (!SOURCE_EXT.has(extname(entry.name))) continue;
        files.push(rel);
    }

    return files;
}

const offenders = [];
for (const target of TARGETS) {
    const files = walkFiles(target);
    for (const file of files) {
        const content = readFileSync(join(ROOT, file), 'utf8');
        const lines = content.split('\n');
        lines.forEach((line, idx) => {
            if (SPINNER_REGEX.test(line)) {
                offenders.push(`${file}:${idx + 1}`);
            }
            SPINNER_REGEX.lastIndex = 0;
        });
    }
}

if (offenders.length > 0) {
    console.error(
        'Spinner regression guard failed. Replace spinner loaders with skeleton placeholders in monitored hotspots.'
    );
    for (const offender of offenders) {
        console.error(` - ${offender}`);
    }
    process.exit(1);
}

console.log('Spinner regression guard passed.');
