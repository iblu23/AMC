import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const aiConfigRoot = path.join(repoRoot, 'ai-config');

const copies = [
  ['docs', 'ai-docs'],
  ['platform/amc-agents', 'amc-agents'],
  ['platform/amc-context', 'amc-context'],
  ['platform/amc-memory', 'amc-memory'],
  ['platform/amc-systems', 'amc-systems'],
  ['platform/skills', 'skills'],
  ['ide/cursor/rules', '.cursor/rules'],
  ['ide/agents/skills', '.agents/skills'],
  ['ide/claude', '.claude'],
  ['ide/continue', '.continue'],
  ['ide/kilocode/rules', '.kilocode/rules'],
  ['ide/opencode', '.opencode'],
  ['github/copilot-instructions.md', '.github/copilot-instructions.md'],
  ['github/agents', '.github/agents'],
  ['github/prompts', '.github/prompts'],
  ['github/skills', '.github/skills'],
  ['agents/AGENTS.md', 'AGENTS.md'],
  ['agents/CLAUDE.md', 'CLAUDE.md'],
  ['agents/AMC_AGENT.md', 'AMC_AGENT.md'],
  ['agents/AMC_LANGCHAIN_SUBSYSTEM_MAP.md', 'AMC_LANGCHAIN_SUBSYSTEM_MAP.md'],
  ['prompts/AI_SYSTEM_PROMPT.md', 'AI_SYSTEM_PROMPT.md'],
  ['prompts/AI_WRITING_SKILLS.md', 'AI_WRITING_SKILLS.md'],
  ['prompts/AI_CHATBOT.md', 'AI_CHATBOT.md'],
  ['rules/AMCrules', '.AMCrules'],
  ['rules/blackboxrules', '.blackboxrules'],
  ['rules/windsurfrules', '.windsurfrules'],
];

const ignoredNames = new Set(['node_modules', '.git']);

async function copyAdapter(sourceRel, targetRel) {
  const source = path.join(aiConfigRoot, sourceRel);
  const target = path.join(repoRoot, targetRel);

  await rm(target, { recursive: true, force: true });
  await mkdir(path.dirname(target), { recursive: true });
  await cp(source, target, {
    recursive: true,
    force: true,
    errorOnExist: false,
    filter: (src) => !ignoredNames.has(path.basename(src)),
  });
  process.stdout.write(`Synced ${targetRel} <- ai-config/${sourceRel}\n`);
}

async function main() {
  for (const [sourceRel, targetRel] of copies) {
    await copyAdapter(sourceRel, targetRel);
  }
}

main().catch((error) => {
  process.stderr.write(`Failed to sync ai-config adapters: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
