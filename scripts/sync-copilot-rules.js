import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const args = process.argv.slice(2);

const hasFlag = (flag) => args.includes(flag);
const getOptionValue = (flag, fallback) => {
  const index = args.findIndex((arg) => arg === flag);
  if (index === -1 || index === args.length - 1) {
    return fallback;
  }
  return args[index + 1];
};

const sourcePath = path.resolve(
  repoRoot,
  getOptionValue('--source', '.github/copilot-instructions.md'),
);

const targetPath = path.resolve(
  getOptionValue('--target', path.join(process.env.HOME || '~', '.kilocode/rules/amc.md')),
);

const run = async () => {
  const source = await readFile(sourcePath, 'utf8');

  if (hasFlag('--check')) {
    let target = '';
    try {
      target = await readFile(targetPath, 'utf8');
    } catch {
      process.stderr.write(`Rules file missing: ${targetPath}\n`);
      process.exitCode = 1;
      return;
    }

    if (target !== source) {
      process.stderr.write(
        `Rules drift detected. Run: npm run rules:sync\nSource: ${sourcePath}\nTarget: ${targetPath}\n`,
      );
      process.exitCode = 1;
      return;
    }

    process.stdout.write(`Rules file is up to date: ${targetPath}\n`);
    return;
  }

  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, source, 'utf8');
  process.stdout.write(`Synced rules to: ${targetPath}\n`);
};

run().catch((error) => {
  process.stderr.write(`Failed to sync rules: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});