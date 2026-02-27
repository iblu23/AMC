# Agent Rules: AI-Docs First

Purpose: ensure all agents consult the concise AI optimization docs first.

## Mandatory Reading Order

ALWAYS read `ai-docs/*` files in this order:

1. `architecture.md` - System architecture overview
2. `file-map.md` - File locations and purposes
3. `api-map.md` - API endpoints and data flow
4. `components.md` - Component hierarchy
5. `dependencies.md` - Key dependencies and why chosen
6. `flows.md` - Critical workflows and processes
7. `glossary.md` - Terminology and conventions
8. `prompts.md` - Common interaction patterns
9. `roadmap.md` - Comprehensive roadmap for code exploration (READ THIS FOR NEW TASKS)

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

## Quick Start

For any new development task, start with:

1. Read `ai-docs/roadmap.md` for the complete picture
2. Then read the specific docs needed for your task
3. Only then explore the actual code

This approach reduces context requirements and improves comprehension speed.
