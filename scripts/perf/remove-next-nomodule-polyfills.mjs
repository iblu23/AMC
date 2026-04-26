#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const NEXT_DIR = path.join(ROOT, '.next');
const BUILD_MANIFEST_PATH = path.join(NEXT_DIR, 'build-manifest.json');
const LEGACY_POLYFILL_PATTERN = /^static\/chunks\/polyfills(?:-[\w-]+)?\.js$/;
const TEXT_ASSET_EXTENSIONS = new Set(['.html', '.js', '.json']);

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function collectTextAssets(dirPath) {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await collectTextAssets(fullPath)));
        } else if (entry.isFile() && TEXT_ASSET_EXTENSIONS.has(path.extname(entry.name))) {
            files.push(fullPath);
        }
    }

    return files;
}

function removeLegacyPolyfillReferences(source) {
    return source
        .replace(/polyfillFiles:\s*\[\s*['"]static\/chunks\/polyfills(?:-[\w-]+)?\.js['"]\s*\]/g, 'polyfillFiles:[]')
        .replace(/"polyfillFiles"\s*:\s*\[\s*"static\/chunks\/polyfills(?:-[\w-]+)?\.js"\s*\]/g, '"polyfillFiles":[]')
        .replace(
            /<script\b(?=[^>]*\bnoModule(?:=(?:""|{true}))?)(?=[^>]*\/_next\/static\/chunks\/polyfills(?:-[\w-]+)?\.js(?:\?[^"]*)?)[^>]*><\/script>/g,
            ''
        );
}

async function main() {
    if (!(await fileExists(BUILD_MANIFEST_PATH))) {
        console.log('[remove-next-nomodule-polyfills] Skipped: .next/build-manifest.json not found.');
        return;
    }

    const manifest = JSON.parse(await fs.readFile(BUILD_MANIFEST_PATH, 'utf8'));
    const originalPolyfillFiles = Array.isArray(manifest.polyfillFiles)
        ? manifest.polyfillFiles
        : [];
    const legacyPolyfillFiles = originalPolyfillFiles.filter((file) =>
        LEGACY_POLYFILL_PATTERN.test(file)
    );

    if (legacyPolyfillFiles.length === 0) {
        console.log('[remove-next-nomodule-polyfills] No legacy nomodule polyfills found.');
        return;
    }

    manifest.polyfillFiles = originalPolyfillFiles.filter(
        (file) => !legacyPolyfillFiles.includes(file)
    );
    await fs.writeFile(BUILD_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

    let removedFiles = 0;
    for (const relativePath of legacyPolyfillFiles) {
        const absolutePath = path.join(NEXT_DIR, relativePath);
        try {
            await fs.rm(absolutePath);
            removedFiles += 1;
        } catch (error) {
            if (error?.code !== 'ENOENT') {
                throw error;
            }
        }
    }

    let patchedAssets = 0;
    const textAssets = await collectTextAssets(NEXT_DIR);
    for (const assetPath of textAssets) {
        const source = await fs.readFile(assetPath, 'utf8');
        const nextSource = removeLegacyPolyfillReferences(source);
        if (nextSource !== source) {
            await fs.writeFile(assetPath, nextSource);
            patchedAssets += 1;
        }
    }

    console.log(
        `[remove-next-nomodule-polyfills] Removed ${removedFiles} legacy polyfill file(s); patched ${patchedAssets} build asset(s).`
    );
}

main().catch((error) => {
    console.error('[remove-next-nomodule-polyfills] Failed:', error);
    process.exitCode = 1;
});
