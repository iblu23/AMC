import { readdir, readFile } from 'node:fs/promises';
import { stat } from 'node:fs/promises';
import path from 'node:path';

/**
 * @param {string} rootDir
 * @returns {Promise<string[]>} Absolute file paths.
 */
export async function walkFiles(rootDir) {
    const out = [];
    const ignoredDirNames = new Set([
        '.git',
        'node_modules',
        '.next',
        '.turbo',
        'dist',
        'build',
        'coverage',
        'playwright-report',
        'test-results',
        '.asset-cas',
        '_optimized',
    ]);

    async function walk(dir) {
        const items = await readdir(dir, { withFileTypes: true });
        for (const item of items) {
            const abs = path.join(dir, item.name);
            if (item.isDirectory()) {
                if (ignoredDirNames.has(item.name)) {
                    continue;
                }
                await walk(abs);
            } else if (item.isFile()) {
                out.push(abs);
            }
        }
    }

    await walk(rootDir);
    out.sort((a, b) => a.localeCompare(b));
    return out;
}

/**
 * @param {string[]} roots
 * @param {string[]} excludeSubpaths
 * @returns {Promise<string[]>}
 */
export async function walkFilesInRoots(roots, excludeSubpaths = []) {
    const all = [];
    for (const root of roots) {
        const files = await walkFiles(root);
        for (const filePath of files) {
            const normalized = toPosix(filePath);
            const excluded = excludeSubpaths.some((pattern) => normalized.includes(pattern));
            if (!excluded) all.push(filePath);
        }
    }
    return all.sort((a, b) => a.localeCompare(b));
}

/**
 * @param {string[]} filePaths
 * @param {string} rootDir
 */
export async function readAssets(filePaths, rootDir) {
    return Promise.all(
        filePaths.map(async (sourcePath) => {
            const content = await readFile(sourcePath);
            const relativePath = path.relative(rootDir, sourcePath).split(path.sep).join('/');
            const ext = path.extname(sourcePath).toLowerCase();
            return { sourcePath, relativePath, ext, content };
        })
    );
}

/**
 * @param {string[]} filePaths
 * @param {string[]} roots
 */
export async function readAssetsForRoots(filePaths, roots) {
    return Promise.all(
        filePaths.map(async (sourcePath) => {
            const content = await readFile(sourcePath);
            const ext = path.extname(sourcePath).toLowerCase();
            const relativePath = toRelativeForRoots(sourcePath, roots);
            return { sourcePath, relativePath, ext, content, bytes: content.byteLength };
        })
    );
}

/**
 * @param {string} workspaceRoot
 * @returns {Promise<string[]>}
 */
export async function discoverTextFiles(workspaceRoot) {
    const scopedRoots = ['src', 'public', 'scripts', 'ai-docs', 'docs'].map((entry) =>
        path.join(workspaceRoot, entry)
    );
    const all = await walkFilesInRoots(
        scopedRoots.filter((entry) => entry && entry.length > 0),
        ['public/_optimized']
    );
    const exts = new Set(['.ts', '.tsx', '.js', '.jsx', '.md', '.json', '.css', '.scss', '.html']);
    const textCandidates = all.filter((filePath) => exts.has(path.extname(filePath).toLowerCase()));
    const result = [];
    for (const filePath of textCandidates) {
        try {
            const info = await stat(filePath);
            if (info.size <= 2 * 1024 * 1024) {
                result.push(filePath);
            }
        } catch {
            continue;
        }
    }
    return result;
}

/**
 * @param {string} input
 */
export function toPosix(input) {
    return input.split(path.sep).join('/');
}

/**
 * @param {string} sourcePath
 * @param {string[]} roots
 */
function toRelativeForRoots(sourcePath, roots) {
    for (const root of roots) {
        if (sourcePath.startsWith(root)) {
            return toPosix(path.relative(root, sourcePath));
        }
    }
    return toPosix(sourcePath);
}
