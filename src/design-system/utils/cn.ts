/**
 * @file src/design-system/utils/cn.ts
 * @description Class-name merge utility for the design system.
 *
 * Uses only `clsx` (already a project dependency). If `tailwind-merge` is
 * added to the project in the future, swap out the implementation here.
 */

import { clsx, type ClassValue } from 'clsx';

/**
 * Merges class values, filtering falsy entries.
 * Drop-in compatible with the shadcn/ui `cn()` convention.
 */
export function cn(...inputs: ClassValue[]): string {
    return clsx(inputs);
}
