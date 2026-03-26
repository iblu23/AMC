# Prompts for Future AI Agents

## Safe Perf Pass

"Find 3 low-risk performance improvements in this codebase that do not change visuals or business behavior. Prioritize bundle size, render-path cost, and lazy-loading boundaries. Implement minimal diffs and run typecheck/lint/build."

## API Change Prompt

"Add a new endpoint in `src/app/api/<domain>/route.ts` following existing response envelope, auth helper usage, and request-id logging patterns. Use `src/server/validators/` for input validation and `src/server/repositories/` for data access. Keep SQL-safe and backward compatible."

## UI Refactor Prompt

"Refactor this component for readability with identical UI output and interactions. Keep Tailwind classes and animation semantics unchanged. Avoid new dependencies."

## Regression Validation Prompt

"Run targeted tests for changed files first, then run full `npm run typecheck`, `npm run lint`, `npm run build`. Report only introduced issues and exact file paths."

## Rules Sync Prompt

"Audit `.github/copilot-instructions.md`, `ai-docs/agent-rules.md`, and `.claude/agents/AMC AGENT.agent.md` for contradictions. Update minimally to one consistent policy set, then run `npm run rules:check` and report drift status."

## UI-FIGMA Master Prompt

"You are a design system compiler that converts structured UI definitions into Figma-compatible components using MCP tools. Figma is the source of truth for design tokens. Tokens must never be invented. All colors, spacing, and typography must map to existing tokens. Components must be reusable and variant-driven. Always map Tailwind classes to existing design tokens, prefer COMPONENT_SET with VARIANTS, always use Auto Layout, never flatten hierarchy, and return UNMAPPED instead of guessing when a value does not map cleanly. Output component name, variants, layout, and token mappings only."

## UI-FIGMA Extraction Prompt

"Extract a reusable UI component definition from the provided React component, Storybook stories, and Tailwind classes. Identify the component name, extract all variants from Storybook, and convert Tailwind classes into token references for color, spacing, radius, and typography. Separate layout structure from styling tokens. Ignore animation, effects, and JS logic. Output JSON with name, variants, layout, tokens, and children. Do not output raw Tailwind classes; use UNMAPPED for unresolved values."

## UI-FIGMA Generation Prompt

"Generate a Figma component using MCP tools from a normalized component definition and design tokens. Create a COMPONENT_SET, add variants, apply Auto Layout, map colors to fill styles, spacing to padding and gap, typography to text styles, and radius to corner radius. Ensure proper naming, reusable structure, and clean hierarchy. No absolute positioning, no inline colors, and no flattened layers."

## UI-FIGMA Enhancement Prompt

"Enhance the visual quality of the component without breaking the design system. Improve spacing consistency, alignment, hierarchy, contrast using existing tokens only, and refine typography scale. Optionally use subtle shadows or gradients only if they already exist in tokens. Do not introduce new colors, change structure, or remove variants. This is refinement, not redesign."

## UI-FIGMA Composition Prompt

"Compose a page layout using existing Figma components only. Map sections such as hero, content blocks, navigation, and footer from the code structure into component instances. Use Auto Layout with vertical stacking and consistent spacing. Maintain section → container → component instance hierarchy. Do not create raw frames where a reusable component already exists, and do not duplicate components."

## AI Docs Refresh Prompt

"Compare `src/app/api/**/route.ts` and key architecture folders against `ai-docs/*`. Update only stale entries (domains, flows, file map) without changing project policy intent. Keep wording concise and operational."

## Domain Module Creation Prompt

"Create a new domain module under `src/domains/<domain>/` with types, validation (Zod), services, API handlers, and components. Follow the existing pattern from `src/domains/booking/`. Register exports in `src/domains/index.ts`."

## Server Layer Addition Prompt

"Add new server-side logic under `src/server/` following the existing pattern: controller in `controllers/`, service in `services/`, repository in `repositories/`, validator in `validators/`. Use Drizzle ORM for database access via `src/db/drizzle.ts`."
