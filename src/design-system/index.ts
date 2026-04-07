/**
 * @file src/design-system/index.ts
 * @description Top-level public barrel for the AMC Design System.
 *
 * Import via the `@/design-system` path alias (requires tsconfig.json update).
 *
 * Boundary rules:
 *  - This module MUST NOT import from `src/features`, `src/app`, `src/server`.
 *  - Consumers (features, pages) import from here — never from deep paths.
 *
 * @example
 * import { GlassPanel, Button, ScrollReveal, VisuallyHidden } from '@/design-system';
 */

// ─── Tokens ───────────────────────────────────────────────────────────────────
export * from './tokens';

// ─── Components ───────────────────────────────────────────────────────────────
export * from './components';

// ─── Primitives ───────────────────────────────────────────────────────────────
export * from './primitives';

// ─── Motion ───────────────────────────────────────────────────────────────────
export * from './motion';

// ─── Accessibility ────────────────────────────────────────────────────────────
export * from './a11y';
