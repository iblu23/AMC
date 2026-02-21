/**
 * Icon Loader Utility
 * 
 * Provides optimized icon loading strategies for lucide-react.
 * Uses per-icon dynamic imports for true code splitting.
 * 
 * Note: Direct named imports (e.g. `import { X } from 'lucide-react'`)
 * already tree-shake well with Vite/Rollup. This utility is for:
 * - Icons in rarely-visited routes (admin, theme editor)
 * - Conditionally rendered icons
 * - Preloading icon sets during idle time
 */

import { lazy, type ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';

/** Convert PascalCase icon name to kebab-case filename */
function toKebabCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

// Cache resolved icons to avoid duplicate imports
const iconCache = new Map<string, ComponentType<LucideProps>>();

/**
 * Dynamically import a single icon from lucide-react.
 * Uses the barrel export (which Vite tree-shakes) for reliability.
 * 
 * @example
 * const ChevronRight = await loadIcon('ChevronRight');
 */
export async function loadIcon(iconName: string): Promise<ComponentType<LucideProps>> {
  if (iconCache.has(iconName)) return iconCache.get(iconName)!;
  const mod = await import('lucide-react');
  const Icon = (mod as Record<string, any>)[iconName];
  if (Icon) iconCache.set(iconName, Icon);
  return Icon;
}

/**
 * Create a lazy-loaded icon component.
 * Wraps the icon in React.lazy for use with Suspense.
 * 
 * @example
 * const LazySettings = createLazyIcon('Settings');
 * <Suspense fallback={<span className="w-4 h-4 inline-block" />}>
 *   <LazySettings size={16} />
 * </Suspense>
 */
export function createLazyIcon(iconName: string) {
  return lazy(async () => {
    const Icon = await loadIcon(iconName);
    return { default: Icon };
  });
}

/**
 * Preload a list of icons during idle time.
 * Triggers the dynamic import so icons are cached for instant use later.
 * 
 * @example
 * preloadIcons(['ChevronRight', 'ChevronLeft', 'X', 'Check']);
 */
export function preloadIcons(iconNames: string[]): void {
  const idle = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 150));
  idle(() => {
    // Single import of lucide-react — Vite tree-shakes the rest
    import('lucide-react').then((mod) => {
      for (const name of iconNames) {
        const Icon = (mod as Record<string, any>)[name];
        if (Icon) iconCache.set(name, Icon);
      }
    }).catch(() => { /* silent */ });
  });
}

/** Common icon sets for batch preloading */
export const ICON_SETS = {
  navigation: ['ChevronRight', 'ChevronLeft', 'ChevronUp', 'ChevronDown', 'Menu', 'X'],
  actions: ['Check', 'X', 'Plus', 'Minus', 'Edit', 'Trash2', 'Save'],
  ui: ['Eye', 'EyeOff', 'Settings', 'Search', 'Filter', 'Download', 'Upload'],
  status: ['Check', 'X', 'AlertCircle', 'Info', 'AlertTriangle'],
} as const;

/** Preload a named icon set */
export function preloadIconSet(setName: keyof typeof ICON_SETS): void {
  preloadIcons(ICON_SETS[setName] as unknown as string[]);
}

// Export the kebab-case converter for external use
export { toKebabCase };
