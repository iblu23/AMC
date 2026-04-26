import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const aiConfigRoot = path.join(repoRoot, 'ai-config');
const rulesDir = path.join(aiConfigRoot, 'ide', 'cursor', 'rules');
const outDir = path.join(aiConfigRoot, 'ide', 'kilocode', 'rules');

/** @param {string} raw */
function stripFrontmatter(raw) {
  if (!raw.startsWith('---\n')) {
    return raw.trimStart();
  }
  const close = raw.indexOf('\n---\n', 4);
  if (close === -1) {
    return raw.trimStart();
  }
  return raw.slice(close + 5).replace(/^\uFEFF?/, '').trimStart();
}

/** @param {string} rel */
async function readRule(rel) {
  const p = path.join(rulesDir, rel);
  const body = await readFile(p, 'utf8');
  return stripFrontmatter(body).trimEnd();
}

async function buildSecurityMd() {
  const parts = [
    ['API route handlers', 'amc-security-api.mdc'],
    ['Server domain and auth', 'amc-security-server.mdc'],
    ['Edge and platform config', 'amc-security-edge.mdc'],
    ['Shared libraries', 'amc-security-lib.mdc'],
  ];
  const sections = await Promise.all(
    parts.map(async ([title, file]) => {
      const content = await readRule(file);
      return `## ${title}\n\n${content}`;
    }),
  );
  return `# Security Mode\n\n${sections.join('\n\n')}\n`;
}

async function main() {
  const copilotPath = path.join(aiConfigRoot, 'github', 'copilot-instructions.md');
  const copilot = await readFile(copilotPath, 'utf8');

  await mkdir(outDir, { recursive: true });

  await writeFile(path.join(outDir, 'amc.md'), copilot, 'utf8');

  const codeBody = await readRule('amc-mode-code.mdc');
  let deliveryBody = await readFile(path.join(rulesDir, 'amc-delivery-standards.mdc'), 'utf8').then(stripFrontmatter);
  deliveryBody = deliveryBody.replace(/^# [^\n]+\n+/, '').trim();
  const codeMd = `${codeBody.trimEnd()}\n\n## Delivery standards\n\n${deliveryBody}\n`;
  await writeFile(path.join(outDir, 'code.md'), codeMd, 'utf8');

  const pairs = [
    ['architect.md', 'amc-mode-architect.mdc'],
    ['debug.md', 'amc-mode-debug.mdc'],
    ['review.md', 'amc-mode-review.mdc'],
    ['design.md', 'amc-mode-design.mdc'],
    ['performance.md', 'amc-mode-performance.mdc'],
  ];
  for (const [outName, srcName] of pairs) {
    const text = await readRule(srcName);
    await writeFile(path.join(outDir, outName), `${text}\n`, 'utf8');
  }

  await writeFile(path.join(outDir, 'security.md'), await buildSecurityMd(), 'utf8');

  const orchParts = await Promise.all(
    [
      ['Orchestrator registry', 'amc-orchestrator-registry.mdc'],
      ['Orchestrator doc sync', 'amc-orchestrator-doc-sync.mdc'],
      ['Orchestrator runtime', 'amc-orchestrator-runtime.mdc'],
    ].map(async ([title, file]) => `## ${title}\n\n${await readRule(file)}`),
  );
  const orchMd = `# Orchestrator alignment (from Cursor rules)\n\n${orchParts.join('\n\n')}\n`;
  await writeFile(path.join(outDir, 'orchestrator-supplement.md'), orchMd, 'utf8');

  process.stdout.write(`Materialized Kilocode rules under: ${outDir}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
