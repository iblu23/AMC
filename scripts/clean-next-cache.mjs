import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const DIRECTORIES_TO_CLEAN = ['.next', '.next-dev'];
const RETRYABLE_ERROR_CODES = new Set(['EBUSY', 'EAGAIN', 'ENOTEMPTY', 'EPERM']);
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 400;

function sleep(delayMs) {
    return new Promise((resolve) => setTimeout(resolve, delayMs));
}

async function removeDirectory(targetPath) {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
        try {
            await fs.rm(targetPath, { recursive: true, force: true, maxRetries: 0 });
            return;
        } catch (error) {
            if (error && typeof error === 'object' && 'code' in error) {
                const errorCode = String(error.code);

                if (errorCode === 'ENOENT') {
                    return;
                }

                if (attempt < MAX_RETRIES && RETRYABLE_ERROR_CODES.has(errorCode)) {
                    await sleep(RETRY_DELAY_MS * (attempt + 1));
                    continue;
                }
            }

            throw error;
        }
    }
}

async function main() {
    const rootDirectory = process.cwd();

    for (const directory of DIRECTORIES_TO_CLEAN) {
        const targetPath = path.join(rootDirectory, directory);
        await removeDirectory(targetPath);
        console.log(`cleaned ${directory}`);
    }
}

main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Failed to clean Next.js build directories: ${message}`);
    process.exitCode = 1;
});
