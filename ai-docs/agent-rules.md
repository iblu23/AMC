# Agent Rules: AI-Docs First

Purpose: ensure all agents consult the concise AI optimization docs first.

## Mandatory Reading Order
ALWAYS read `ai-docs/*` files in this order:
1. `architecture.md`, 2. `file-map.md`, 3. `api-map.md`, 4. `components.md`, 5. `dependencies.md`, 6. `flows.md`, 7. `glossary.md`, 8. `prompts.md`.

## Rules
- Treat docs as authoritative context.
- Only re-scan code if info is missing or docs are outdated.
- Keep docs updated after architecture-level changes.
- Refer to `.agents/rules.md` and `.agents/workflows/` for technical standards.

## Stack Guardrails
- Next.js 15, React 19, TypeScript strict.
- `next-intl` (localPrefix: always).
- Drizzle ORM (`src/db/*`).
- `src/domains/**` for encapsulated logic.

## Usage
Confirm which `ai-docs/*` files you read in your response. Priority: AI docs > code exploration.
