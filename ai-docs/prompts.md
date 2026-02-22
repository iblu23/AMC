# Prompts for Future AI Agents

## Safe Perf Pass
"Find 3 low-risk performance improvements in this codebase that do not change visuals or business behavior. Prioritize bundle size, render-path cost, and lazy-loading boundaries. Implement minimal diffs and run typecheck/lint/build."

## API Change Prompt
"Add a new endpoint in `src/app/api/<domain>/route.ts` following existing response envelope, auth helper usage, and request-id logging patterns. Keep SQL-safe and backward compatible."

## UI Refactor Prompt
"Refactor this component for readability with identical UI output and interactions. Keep Tailwind classes and animation semantics unchanged. Avoid new dependencies."

## Regression Validation Prompt
"Run targeted tests for changed files first, then run full `npm run typecheck`, `npm run lint`, `npm run build`. Report only introduced issues and exact file paths."
