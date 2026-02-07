/**
 * Bundle Budget Enforcement
 * 
 * Checks production build output against size budgets.
 * Run after build: node scripts/bundle-budget.js
 * 
 * Exit code 1 if any budget is exceeded (for CI integration).
 */
import { readdir, stat } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_JS = path.resolve(__dirname, '..', 'dist', 'assets', 'js');
const DIST_CSS = path.resolve(__dirname, '..', 'dist', 'assets', 'css');

// Budget thresholds (raw bytes, not gzipped)
const BUDGETS = {
    // No single JS chunk should exceed this (except known exceptions)
    maxChunkSize: 300 * 1024,       // 300 KB
    // Total JS bundle size (all lazy chunks combined)
    maxTotalJS: 4000 * 1024,        // 4 MB (includes three.js ~678KB)
    // Total CSS
    maxTotalCSS: 500 * 1024,        // 500 KB
    // Initial load chunks (index + react-core + react-dom + vendor + framer-motion + router)
    maxInitialLoad: 1000 * 1024,    // 1 MB (only loaded on first visit)
    // Known exceptions for per-chunk limit (inherently large libs)
    exceptions: ['three-', 'react-three-', 'vendor-'],
};

const INITIAL_CHUNKS = ['index-', 'react-core-', 'react-dom-', 'vendor-', 'framer-motion-', 'react-router-'];

async function getFiles(dir) {
    try {
        const entries = await readdir(dir);
        const files = [];
        for (const entry of entries) {
            const full = path.join(dir, entry);
            const s = await stat(full);
            if (s.isFile()) files.push({ name: entry, size: s.size, path: full });
        }
        return files;
    } catch {
        return [];
    }
}

function isException(name) {
    return BUDGETS.exceptions.some(e => name.startsWith(e));
}

function isInitialChunk(name) {
    return INITIAL_CHUNKS.some(prefix => name.startsWith(prefix));
}

function formatKB(bytes) {
    return (bytes / 1024).toFixed(1) + ' KB';
}

async function main() {
    const jsFiles = await getFiles(DIST_JS);
    const cssFiles = await getFiles(DIST_CSS);

    if (jsFiles.length === 0) {
        console.error('❌ No JS files found in dist/assets/js/. Run build first.');
        process.exit(1);
    }

    const violations = [];
    let totalJS = 0;
    let totalCSS = 0;
    let initialLoad = 0;

    console.log('📊 Bundle Budget Report\n');
    console.log('─'.repeat(70));
    console.log(`${'Chunk'.padEnd(45)} ${'Size'.padStart(10)} ${'Status'.padStart(10)}`);
    console.log('─'.repeat(70));

    // Check JS chunks
    for (const file of jsFiles.sort((a, b) => b.size - a.size)) {
        totalJS += file.size;
        if (isInitialChunk(file.name)) initialLoad += file.size;

        const overBudget = file.size > BUDGETS.maxChunkSize && !isException(file.name);
        const status = overBudget ? '⚠️  OVER' : '✅';

        console.log(`${file.name.padEnd(45)} ${formatKB(file.size).padStart(10)} ${status.padStart(10)}`);

        if (overBudget) {
            violations.push(`${file.name}: ${formatKB(file.size)} exceeds ${formatKB(BUDGETS.maxChunkSize)} limit`);
        }
    }

    console.log('─'.repeat(70));

    // Check CSS
    for (const file of cssFiles) {
        totalCSS += file.size;
    }

    // Summary
    console.log('\n📦 Summary:');
    console.log(`  JS chunks: ${jsFiles.length}`);
    console.log(`  Total JS:  ${formatKB(totalJS)} / ${formatKB(BUDGETS.maxTotalJS)} ${totalJS > BUDGETS.maxTotalJS ? '⚠️  OVER' : '✅'}`);
    console.log(`  Total CSS: ${formatKB(totalCSS)} / ${formatKB(BUDGETS.maxTotalCSS)} ${totalCSS > BUDGETS.maxTotalCSS ? '⚠️  OVER' : '✅'}`);
    console.log(`  Initial:   ${formatKB(initialLoad)} / ${formatKB(BUDGETS.maxInitialLoad)} ${initialLoad > BUDGETS.maxInitialLoad ? '⚠️  OVER' : '✅'}`);

    if (totalJS > BUDGETS.maxTotalJS) violations.push(`Total JS ${formatKB(totalJS)} exceeds ${formatKB(BUDGETS.maxTotalJS)}`);
    if (totalCSS > BUDGETS.maxTotalCSS) violations.push(`Total CSS ${formatKB(totalCSS)} exceeds ${formatKB(BUDGETS.maxTotalCSS)}`);
    if (initialLoad > BUDGETS.maxInitialLoad) violations.push(`Initial load ${formatKB(initialLoad)} exceeds ${formatKB(BUDGETS.maxInitialLoad)}`);

    if (violations.length > 0) {
        console.log(`\n❌ ${violations.length} budget violation(s):`);
        violations.forEach(v => console.log(`   • ${v}`));
        process.exit(1);
    } else {
        console.log('\n✅ All budgets passed!');
    }
}

main().catch(console.error);
