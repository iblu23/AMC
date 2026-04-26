# Reduce Unused JavaScript by 310 KiB

This guide turns the Lighthouse "Reduce unused JavaScript" finding into a repeatable workflow for AMC. The current budget target is to remove, defer, or split at least **310 KiB** of route-loaded JavaScript from the affected page.

## 1. Tree-Shaking

Goal: make sure code that is imported but unused can be removed by the production compiler.

Implementation checklist:

1. Prefer direct named imports from ESM packages.
2. Avoid barrel imports when the barrel re-exports many modules with side effects.
3. Keep app modules side-effect free unless they intentionally inject CSS or initialize runtime behavior.
4. Preserve CSS as side-effectful in `package.json`.
5. Verify Webpack production optimization keeps `usedExports`, `sideEffects`, and module concatenation enabled.

Next.js/Webpack configuration used in this repo:

```ts
// next.config.ts
webpack(config, { isServer, dev }) {
    if (!isServer) {
        config.optimization = config.optimization || {};
        config.optimization.usedExports = true;
        config.optimization.concatenateModules = true;
        config.optimization.sideEffects = true;
    }

    return config;
}
```

Package metadata used to preserve CSS while allowing dead-code elimination:

```json
{
    "sideEffects": ["*.css", "**/*.css"]
}
```

Import patterns:

```ts
// Good: ESM named import, eligible for tree-shaking.
import { ChevronRight } from 'lucide-react';

// Better for libraries with weak tree-shaking or large barrels.
import ChevronRight from 'lucide-react/dist/esm/icons/chevron-right';

// Avoid: pulls broad namespaces and makes used exports harder to prove.
import * as Icons from 'lucide-react';
```

Rollup/Vite equivalent:

```ts
// vite.config.ts
export default defineConfig({
    build: {
        sourcemap: true,
        rollupOptions: {
            treeshake: {
                moduleSideEffects: 'no-external',
                propertyReadSideEffects: false,
            },
        },
    },
});
```

Tools:

- `npm run analyze` for Next bundle analyzer.
- `npm run analyze:deep` for source-map-explorer output when source maps are enabled.
- `npm run analyze:unused-js` to rank Lighthouse unused-JS offenders.

## 2. Dependency Audit

Goal: find packages whose loaded cost is larger than the user value they provide on the route.

Workflow:

1. Run `npm run analyze:unused-js` to identify the biggest wasted scripts in the latest Lighthouse report.
2. Run `npm run analyze:deep` to map large chunks back to package/module names.
3. Check candidate packages in Bundlephobia before replacing or adding dependencies.
4. Replace broad packages only when the route actually loads them and the replacement reduces shipped JS.
5. Lock the improvement with `npm run size-check` and Lighthouse before/after numbers.

Common substitutions:

| Heavy pattern | Prefer |
| --- | --- |
| `moment` | `Intl.DateTimeFormat`, `date-fns` single-function imports, or `Temporal` when available |
| `lodash` root import | Native array/object methods or per-function ESM imports |
| broad icon barrels | direct icon subpath imports or Next `modularizeImports` |
| full charting libraries | route-level dynamic import or SVG/CSS for simple charts |
| `axios` on simple client calls | `fetch` with a typed helper |
| client-side schema validation for static data | server validation plus typed props |

Example dependency audit commands:

```bash
npm run analyze:unused-js
npm run analyze:deep
npx --yes bundlephobia-cli framer-motion lucide-react three
npm ls framer-motion lucide-react three
```

## 3. Bundle Analysis

Goal: map the 310 KiB target to exact files and owners.

Step-by-step:

1. Capture a Lighthouse report for the affected route.
2. Run `npm run analyze:unused-js -- --target-kb 310`.
3. Open `.next/analyze/unused-js-summary.md` and take the target cut set.
4. Run `npm run analyze:deep`.
5. Open `.next/analyze/source-map-explorer.html` and inspect each chunk in the cut set.
6. For each module, choose one action: remove, replace, move to server, lazy-load, or keep with justification.

Webpack Bundle Analyzer path:

```bash
npm run analyze
open .next/analyze/bundle-treemap.html
```

source-map-explorer path:

```bash
npm run analyze:deep
open .next/analyze/source-map-explorer.html
```

The custom unused-JS summary script writes:

```text
.next/analyze/unused-js-summary.json
.next/analyze/unused-js-summary.md
```

## 4. Lazy Loading

Goal: keep JavaScript off the initial route until it is visible, interacted with, or genuinely needed.

React route/component split:

```tsx
import { lazy, Suspense } from 'react';

const HeavyPanel = lazy(() => import('./HeavyPanel'));

export function Page() {
    return (
        <Suspense fallback={null}>
            <HeavyPanel />
        </Suspense>
    );
}
```

Next.js client component split:

```tsx
import dynamic from 'next/dynamic';

const HeavyPanel = dynamic(() => import('./HeavyPanel'), {
    ssr: false,
    loading: () => null,
});
```

Intersection-triggered rendering:

```tsx
function DeferredSection() {
    const ref = useRef<HTMLDivElement | null>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!ref.current) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry?.isIntersecting) {
                setVisible(true);
                observer.disconnect();
            }
        }, { rootMargin: '240px 0px' });

        observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);

    return <div ref={ref}>{visible ? <HeavyPanel /> : null}</div>;
}
```

Vue async component equivalent:

```ts
import { defineAsyncComponent } from 'vue';

export const HeavyPanel = defineAsyncComponent(() => import('./HeavyPanel.vue'));
```

Dynamic analytics import:

```ts
function trackLater() {
    void import('@/lib/analytics/priceListTracking').then(({ trackPriceListSearch }) => {
        trackPriceListSearch('query', 42);
    });
}
```

## Execution Plan

1. Baseline: run Lighthouse on `/pl/cennik`, then `npm run analyze:unused-js -- --target-kb 310`.
2. Identify: open `.next/analyze/unused-js-summary.md` and assign owners to the target cut set.
3. Inspect: run `npm run analyze:deep` and map the largest chunks in source-map-explorer.
4. Tree-shake: replace namespace/barrel imports and confirm CSS side effects are preserved.
5. Defer: dynamic-import below-fold UI, WebGL, analytics, observability, and admin-only code.
6. Replace: use Bundlephobia/source-map-explorer before swapping dependencies.
7. Verify: run `npm run typecheck`, `npm run lint`, `npm run build`, `npm run size-check`, and Lighthouse.
8. Accept: the Lighthouse unused-JS total must drop by at least 310 KiB with no LCP/INP regression.

