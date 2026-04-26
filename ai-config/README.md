# AI Configuration

This directory is the canonical home for development-time AI, agent, prompt, IDE, and generated meta assets. Production application code must not import from `ai-config/`.

## Layout

- `docs/` contains the former `ai-docs/` planning, audit, architecture, and design pipeline documents.
- `github/` contains Copilot instructions, GitHub agent definitions, prompts, and skills.
- `ide/` contains Cursor, Claude, Continue, Kilocode, OpenCode, and workspace agent skill configuration.
- `platform/` contains the in-repo agent platform, memory, context, systems, and skill-routing metadata.
- `prompts/` contains root AI prompt templates.
- `rules/` contains root-level agent rule files.
- `generated/` contains generated reports, summaries, plans, and graph analysis outputs.

## Compatibility Adapters

Some tools only discover configuration from fixed paths such as `.cursor/rules`, `.agents/skills`, `.github/copilot-instructions.md`, `.claude`, `.continue`, `.kilocode`, and `.opencode`. Those locations are generated adapters.

After changing canonical files in `ai-config/`, run:

```sh
npm run ai-config:sync
```

The sync command copies canonical files back to the required tool-specific locations and keeps legacy entrypoints available without making them the source of truth.
