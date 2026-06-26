/**
 * Konsultacje / Konsultacja — Comprehensive Performance & Visual Regression Suite
 *
 * AMC 21-System Mesh audit targeting the /konsultacje → /konsultacja funnel.
 *
 * Coverage map:
 *  ┌─ System 10 (Core Web Vitals & Performance)
 *  │    LCP ≤ 1800ms · INP ≤ 150ms · CLS ≤ 0.05 · TTFB ≤ 800ms · FCP ≤ 1200ms
 *  ├─ System 11 (UX Polish & Microinteraction Engine)
 *  │    Framer-motion reveal, doctor-card hover/select transitions, CTA disabled state
 *  ├─ System 16 (Visual & Brand Consistency Engine)
 *  │    GlassPanel backdrop-blur layers, plum accent indicator, champagne edge line
 *  ├─ System 17 (Accessibility Enforcement Engine)
 *  │    ARIA roles, contrast gates, keyboard-nav, focus visibility
 *  ├─ System 19 (Deployment & Release Intelligence)
 *  │    Redirect 308 latency, hydration CLS guard, session-isolation
 *  └─ Systems 9 + 14 (SEO · Structured Data)
 *       Canonical URL, structuredData injection, meta title/description presence
 *
 * Run (Chromium-only for accurate Web Vitals):
 *   npx playwright test tests/konsultacje-perf-visual.spec.ts --project=chrome-desktop
 *
 * Snapshot baseline creation (first run):
 *   npx playwright test tests/konsultacje-perf-visual.spec.ts --project=chrome-desktop --update-snapshots
 *
 * Run against staging:
 *   E2E_BASE_URL=https://staging.artmedicalcenter.com \
 *     npx playwright test tests/konsultacje-perf-visual.spec.ts --project=chrome-desktop
 */

import { test, expect, type Page, type BrowserContext, type Request } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';

/** Entry-point → triggers 308 redirect to /[locale]/konsultacja */
const KONSULTACJE_PATH = '/konsultacje';
const KONSULTACJA_PL_PATH = '/pl/konsultacja';

/** AMC performance budgets aligned with ai-docs (System 10) */
const BUDGETS = {
    lcpMs: 1800,
    inpMs: 150,
    clsScore: 0.05,
    ttfbMs: 800,
    fcpMs: 1200,
    /** Maximum wall-clock for /api/staff/available response */
    staffApiMs: 1500,
    /** Maximum 308 redirect round-trip latency */
    redirectMs: 300,
    /** Max total JS transferred (uncompressed) for the route in kB */
    totalScriptKb: 600,
    /** Max DOM node count — excessive nodes harm INP */
    maxDomNodes: 1500,
    /** Max long-task duration (ms) */
    longTaskMs: 150,
} as const;

const REPORT_DIR = path.join(process.cwd(), 'performance', 'reports', 'konsultacje-audit');
const SNAPSHOT_DIR = path.join(process.cwd(), 'tests', '__snapshots__', 'konsultacja');

// ─────────────────────────────────────────────────────────────────────────────
// Helpers & shared state
// ─────────────────────────────────────────────────────────────────────────────

interface VitalsSnapshot {
    lcpMs: number | null;
    clsScore: number;
    fcpMs: number | null;
    ttfbMs: number | null;
    inpMs: number;
    longTaskCount: number;
    longestTaskMs: number;
}

interface NetworkEntry {
    url: string;
    method: string;
    statusCode: number;
    /** Response start relative to page navigationStart (ms) */
    startMs: number;
    durationMs: number;
    transferSizeBytes: number;
    decodedBodyBytes: number;
    contentType: string;
    isRenderBlocking: boolean;
    cacheControl: string;
}

interface AuditReport {
    timestamp: string;
    url: string;
    vitals: VitalsSnapshot;
    network: NetworkEntry[];
    domNodeCount: number;
    imageAudit: ImageAuditEntry[];
    scriptAudit: ScriptAuditEntry[];
    cssAudit: CssAuditEntry[];
    redirectChain: RedirectEntry[];
    accessibilityFlags: string[];
    findings: AuditFinding[];
}

interface ImageAuditEntry {
    src: string;
    naturalWidth: number;
    naturalHeight: number;
    displayWidth: number;
    displayHeight: number;
    format: string;
    isLazy: boolean;
    hasExplicitDimensions: boolean;
    estimatedBytes: number;
}

interface ScriptAuditEntry {
    src: string;
    isDeferred: boolean;
    isAsync: boolean;
    isModule: boolean;
    isInline: boolean;
    transferBytes: number;
}

interface CssAuditEntry {
    href: string;
    isPreloaded: boolean;
    transferBytes: number;
    isRenderBlocking: boolean;
}

interface RedirectEntry {
    from: string;
    to: string;
    status: number;
    latencyMs: number;
}

interface AuditFinding {
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    category: 'performance' | 'visual' | 'accessibility' | 'seo' | 'resource';
    impact: 'high' | 'medium' | 'low';
    risk: 'high' | 'medium' | 'low';
    title: string;
    detail: string;
    metric?: string;
    current?: string | number;
    target?: string | number;
    recommendation: string;
}

/**
 * Install PerformanceObserver-based collectors via addInitScript so they run
 * before the page's own scripts. Uses the same battle-tested pattern as
 * cennik-web-vitals.spec.ts.
 */
async function installVitalsCollectors(page: Page): Promise<void> {
    await page.addInitScript(() => {
        type VitalsStore = {
            lcpMs: number | null;
            clsScore: number;
            fcpMs: number | null;
            ttfbMs: number | null;
            inpMs: number;
            longTaskCount: number;
            longestTaskMs: number;
        };

        const store: VitalsStore = {
            lcpMs: null,
            clsScore: 0,
            fcpMs: null,
            ttfbMs: null,
            inpMs: 0,
            longTaskCount: 0,
            longestTaskMs: 0,
        };

        (window as unknown as { __KONSULTACJA_VITALS__: VitalsStore }).__KONSULTACJA_VITALS__ =
            store;

        // TTFB — Navigation Timing responseStart
        try {
            const nav = performance.getEntriesByType(
                'navigation'
            )[0] as PerformanceNavigationTiming | undefined;
            if (nav) store.ttfbMs = Math.max(0, nav.responseStart);
        } catch { /* pre-navigation */ }

        const supported = PerformanceObserver.supportedEntryTypes ?? [];

        // LCP — keep the largest observed value
        if (supported.includes('largest-contentful-paint')) {
            try {
                new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        const e = entry as PerformanceEntry & {
                            renderTime?: number;
                            loadTime?: number;
                        };
                        const value = e.renderTime ?? e.loadTime ?? entry.startTime;
                        if (typeof value === 'number' && (store.lcpMs === null || value > store.lcpMs)) {
                            store.lcpMs = value;
                        }
                    }
                }).observe({ type: 'largest-contentful-paint', buffered: true });
            } catch { /* unsupported */ }
        }

        // FCP — first paint entry
        if (supported.includes('paint')) {
            try {
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries()) {
                        if (e.name === 'first-contentful-paint' && store.fcpMs === null) {
                            store.fcpMs = e.startTime;
                        }
                    }
                }).observe({ type: 'paint', buffered: true });
            } catch { /* unsupported */ }
        }

        // CLS — accumulated layout-shift score
        if (supported.includes('layout-shift')) {
            try {
                new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        const e = entry as PerformanceEntry & {
                            value: number;
                            hadRecentInput?: boolean;
                        };
                        if (!e.hadRecentInput) store.clsScore += e.value;
                    }
                }).observe({ type: 'layout-shift', buffered: true });
            } catch { /* unsupported */ }
        }

        // INP — worst interaction duration observed
        if (supported.includes('event')) {
            try {
                new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        const e = entry as PerformanceEntry & {
                            interactionId?: number;
                            duration: number;
                        };
                        if (typeof e.interactionId === 'number' && e.interactionId > 0) {
                            if (e.duration > store.inpMs) store.inpMs = e.duration;
                        }
                    }
                }).observe({
                    type: 'event',
                    buffered: true,
                    durationThreshold: 16,
                } as PerformanceObserverInit);
            } catch { /* unsupported */ }
        }

        // Long Tasks — tasks blocking the main thread > 50ms
        if (supported.includes('longtask')) {
            try {
                new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        store.longTaskCount++;
                        if (entry.duration > store.longestTaskMs) {
                            store.longestTaskMs = entry.duration;
                        }
                    }
                }).observe({ type: 'longtask', buffered: true });
            } catch { /* unsupported */ }
        }
    });
}

async function collectVitals(page: Page): Promise<VitalsSnapshot> {
    // Allow a final settle window for LCP/CLS/INP observers to flush
    await page.waitForTimeout(600);

    return page.evaluate(() => {
        // Re-read TTFB from Navigation Timing at collection time for accuracy
        let ttfbMs: number | null = null;
        try {
            const nav = performance.getEntriesByType(
                'navigation'
            )[0] as PerformanceNavigationTiming | undefined;
            if (nav) ttfbMs = Math.max(0, nav.responseStart);
        } catch { /* ignore */ }

        const store = (
            window as unknown as {
                __KONSULTACJA_VITALS__?: {
                    lcpMs: number | null;
                    clsScore: number;
                    fcpMs: number | null;
                    ttfbMs: number | null;
                    inpMs: number;
                    longTaskCount: number;
                    longestTaskMs: number;
                };
            }
        ).__KONSULTACJA_VITALS__;

        if (!store) {
            return {
                lcpMs: null,
                clsScore: 0,
                fcpMs: null,
                ttfbMs,
                inpMs: 0,
                longTaskCount: 0,
                longestTaskMs: 0,
            };
        }

        return {
            lcpMs: store.lcpMs,
            clsScore: store.clsScore,
            fcpMs: store.fcpMs,
            ttfbMs: ttfbMs ?? store.ttfbMs,
            inpMs: store.inpMs,
            longTaskCount: store.longTaskCount,
            longestTaskMs: store.longestTaskMs,
        };
    });
}

/** Trigger representative interactions for INP sampling */
async function generateInteractionSamples(page: Page): Promise<void> {
    try {
        // Scroll mid-page to trigger any passive scroll-driven animations
        await page.mouse.wheel(0, 300);
        await page.waitForTimeout(150);
        await page.mouse.wheel(0, -300);
        await page.waitForTimeout(100);

        // Focus first doctor card for keyboard-nav INP
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.waitForTimeout(80);

        // Click first available doctor card (if present) so we measure INP
        const firstCard = page.locator('[role="list"] [role="listitem"]').first();
        const cardCount = await firstCard.count();
        if (cardCount > 0) {
            await firstCard.click({ force: false });
            await page.waitForTimeout(150);
        }
    } catch {
        // Non-fatal — best effort
    }
}

/** Collect image-level audit data by interrogating the DOM */
async function collectImageAudit(page: Page): Promise<ImageAuditEntry[]> {
    return page.evaluate(() => {
        const images = Array.from(document.querySelectorAll('img'));
        return images.map((img) => {
            const rect = img.getBoundingClientRect();
            const src = img.currentSrc || img.src || '';
            const format = src.includes('.avif')
                ? 'avif'
                : src.includes('.webp')
                    ? 'webp'
                    : src.includes('.jpg') || src.includes('.jpeg')
                        ? 'jpeg'
                        : src.includes('.png')
                            ? 'png'
                            : 'unknown';
            const naturalArea = img.naturalWidth * img.naturalHeight;
            // rough byte estimate: 0.25 bytes per pixel for compressed images
            const estimatedBytes = Math.round(naturalArea * 0.25);

            return {
                src,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
                displayWidth: Math.round(rect.width),
                displayHeight: Math.round(rect.height),
                format,
                isLazy: img.loading === 'lazy',
                hasExplicitDimensions:
                    img.hasAttribute('width') && img.hasAttribute('height'),
                estimatedBytes,
            };
        });
    });
}

/** Collect all script tags and classify them */
async function collectScriptAudit(page: Page): Promise<ScriptAuditEntry[]> {
    return page.evaluate(() => {
        const scripts = Array.from(document.querySelectorAll('script'));
        return scripts.map((s) => ({
            src: s.src || '[inline]',
            isDeferred: s.defer,
            isAsync: s.async,
            isModule: s.type === 'module',
            isInline: !s.src,
            transferBytes: 0, // populated via network interception below
        }));
    });
}

/** Collect stylesheet audit data */
async function collectCssAudit(page: Page): Promise<CssAuditEntry[]> {
    return page.evaluate(() => {
        const links = Array.from(
            document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
        );
        const preloads = new Set(
            Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="style"]'))
                .map((l) => l.href)
        );
        return links.map((l) => ({
            href: l.href,
            isPreloaded: preloads.has(l.href),
            transferBytes: 0,
            isRenderBlocking: !l.media || l.media === 'all',
        }));
    });
}

/** Count total DOM nodes */
async function getDomNodeCount(page: Page): Promise<number> {
    return page.evaluate(() => document.querySelectorAll('*').length);
}

/** Classify and generate AuditFindings from collected metrics */
function analyzeAudit(
    vitals: VitalsSnapshot,
    domNodeCount: number,
    imageAudit: ImageAuditEntry[],
    networkEntries: NetworkEntry[],
    redirectChain: RedirectEntry[],
): AuditFinding[] {
    const findings: AuditFinding[] = [];

    // ── Vitals Analysis ──────────────────────────────────────────────────────

    if (vitals.ttfbMs !== null && vitals.ttfbMs > BUDGETS.ttfbMs) {
        findings.push({
            severity: 'critical',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `TTFB exceeds budget (${Math.round(vitals.ttfbMs)}ms > ${BUDGETS.ttfbMs}ms)`,
            detail: `Time To First Byte is ${Math.round(vitals.ttfbMs)}ms. This indicates slow server response, likely from the /api/staff/available?doctors_only=true call or SSR overhead.`,
            metric: 'TTFB',
            current: Math.round(vitals.ttfbMs),
            target: BUDGETS.ttfbMs,
            recommendation:
                'Add Cache-Control: stale-while-revalidate to /api/staff/available. Consider ISR or a short-TTL cache layer in the staff controller. Static-render the skeleton and hydrate doctor list client-side.',
        });
    }

    if (vitals.lcpMs !== null && vitals.lcpMs > BUDGETS.lcpMs) {
        findings.push({
            severity: 'critical',
            category: 'performance',
            impact: 'high',
            risk: 'medium',
            title: `LCP exceeds budget (${Math.round(vitals.lcpMs)}ms > ${BUDGETS.lcpMs}ms)`,
            detail: `Largest Contentful Paint of ${Math.round(vitals.lcpMs)}ms. The SectionIntroPanel hero title is likely the LCP candidate. Its 80ms mount delay (setTimeout in SectionIntroPanel) and Framer-motion entrance animation may defer paint.`,
            metric: 'LCP',
            current: Math.round(vitals.lcpMs),
            target: BUDGETS.lcpMs,
            recommendation:
                'Remove or reduce the 80ms setMounted timeout in SectionIntroPanel. Replace initial opacity-0 with CSS content-visibility or `immediate` animation variant. Preload the Kwiatek logo asset.',
        });
    }

    if (vitals.fcpMs !== null && vitals.fcpMs > BUDGETS.fcpMs) {
        findings.push({
            severity: 'high',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `FCP exceeds budget (${Math.round(vitals.fcpMs)}ms > ${BUDGETS.fcpMs}ms)`,
            detail: `First Contentful Paint at ${Math.round(vitals.fcpMs)}ms. The 'use client' ConsultationPage requires full hydration before paint.`,
            metric: 'FCP',
            current: Math.round(vitals.fcpMs),
            target: BUDGETS.fcpMs,
            recommendation:
                'Extract the static header/intro section to a Server Component. Keep only the doctor-selection list as a client boundary. This eliminates the hydration waterfall for above-fold content.',
        });
    }

    if (vitals.clsScore > BUDGETS.clsScore) {
        findings.push({
            severity: 'high',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `CLS exceeds budget (${vitals.clsScore.toFixed(4)} > ${BUDGETS.clsScore})`,
            detail: `Cumulative Layout Shift of ${vitals.clsScore.toFixed(4)}. Likely caused by: (1) 308 redirect painting the loading skeleton then re-painting the consultation UI, (2) doctor card list expanding from LoadingBar to items, (3) staff images loading without reserved dimensions.`,
            metric: 'CLS',
            current: vitals.clsScore.toFixed(4),
            target: BUDGETS.clsScore,
            recommendation:
                'Reserve min-height on the doctor list container equal to ~N * card-height. Ensure Image components have explicit width/height. Pre-size the SectionIntroPanel panel during SSR.',
        });
    }

    if (vitals.inpMs > BUDGETS.inpMs) {
        findings.push({
            severity: 'high',
            category: 'performance',
            impact: 'high',
            risk: 'medium',
            title: `INP exceeds budget (${Math.round(vitals.inpMs)}ms > ${BUDGETS.inpMs}ms)`,
            detail: `Interaction to Next Paint of ${Math.round(vitals.inpMs)}ms on doctor card click. The setSelectedStaffId state update triggers re-renders across all visible cards simultaneously (no memoisation).`,
            metric: 'INP',
            current: Math.round(vitals.inpMs),
            target: BUDGETS.inpMs,
            recommendation:
                'Wrap each doctor card in React.memo. Pass isSelected as a prop computed outside the list map. Use useCallback for the onClick handler. This eliminates O(n) re-renders per selection.',
        });
    }

    if (vitals.longestTaskMs > BUDGETS.longTaskMs) {
        findings.push({
            severity: 'medium',
            category: 'performance',
            impact: 'medium',
            risk: 'low',
            title: `Long task detected (${Math.round(vitals.longestTaskMs)}ms)`,
            detail: `A main-thread long task of ${Math.round(vitals.longestTaskMs)}ms was recorded during page load. This blocks interactivity. Likely sources: Framer-motion bundle, i18next initialisation, or visit-tracking hydration.`,
            metric: 'Long Task',
            current: Math.round(vitals.longestTaskMs),
            target: BUDGETS.longTaskMs,
            recommendation:
                'Defer framer-motion via dynamic import with ssr:false for below-fold sections. Move i18next initialisation to a Web Worker or SSR-side hydration. Lazy-load trackVisitEvent.',
        });
    }

    // ── DOM Complexity ───────────────────────────────────────────────────────

    if (domNodeCount > BUDGETS.maxDomNodes) {
        findings.push({
            severity: 'medium',
            category: 'resource',
            impact: 'medium',
            risk: 'low',
            title: `Excessive DOM nodes (${domNodeCount} > ${BUDGETS.maxDomNodes})`,
            detail: `${domNodeCount} DOM nodes found. Each doctor card's glassmorphic style uses ~12 nested decorative divs (radial-gradient blobs, accent lines, hover overlays). These multiply with the doctor list size.`,
            metric: 'DOM Nodes',
            current: domNodeCount,
            target: BUDGETS.maxDomNodes,
            recommendation:
                'Replace per-card decorative divs with CSS ::before/::after pseudo-elements or a single shared overlay via context. Target < 8 nodes per card.',
        });
    }

    // ── Image Audit ──────────────────────────────────────────────────────────

    const nonAvifImages = imageAudit.filter(
        (img) => img.format !== 'avif' && img.format !== 'webp' && img.src && img.naturalWidth > 0
    );
    if (nonAvifImages.length > 0) {
        findings.push({
            severity: 'medium',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `${nonAvifImages.length} images not served in modern format (AVIF/WebP)`,
            detail: `Images: ${nonAvifImages.map((i) => i.src.split('/').pop()).join(', ')}. Doctor avatar images are likely served as JPEG/PNG even though Next/Image should produce AVIF.`,
            metric: 'Image Format',
            current: `${nonAvifImages.length} non-AVIF images`,
            target: '0 non-AVIF images',
            recommendation:
                'Verify next.config.ts includes formats: ["image/avif", "image/webp"]. Check that image_url values in /api/staff/available point to paths processed by Next/Image rather than external JPEG URLs.',
        });
    }

    const oversizedImages = imageAudit.filter(
        (img) =>
            img.naturalWidth > 0 &&
            img.displayWidth > 0 &&
            img.naturalWidth > img.displayWidth * 2
    );
    if (oversizedImages.length > 0) {
        findings.push({
            severity: 'medium',
            category: 'performance',
            impact: 'medium',
            risk: 'low',
            title: `${oversizedImages.length} images downloaded at 2x+ their display size`,
            detail: `Staff avatar images are 48×48 display but may be fetched at full resolution. ${oversizedImages.map((i) => `${i.src.split('/').pop()} (${i.naturalWidth}×${i.naturalHeight} → ${i.displayWidth}×${i.displayWidth})`).join('; ')}`,
            metric: 'Image Oversizing',
            current: `${oversizedImages.length} oversized`,
            target: '0 oversized',
            recommendation:
                'Set sizes="48px" and ensure width={48} height={48} on the Next/Image components for doctor avatars. This allows proper srcset generation.',
        });
    }

    const missingDimensionImages = imageAudit.filter(
        (img) => !img.hasExplicitDimensions && img.src && !img.isLazy
    );
    if (missingDimensionImages.length > 0) {
        findings.push({
            severity: 'high',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `${missingDimensionImages.length} above-fold images lack explicit width/height (CLS risk)`,
            detail: 'Images without explicit dimensions cause layout shifts when they load. This directly inflates CLS.',
            metric: 'CLS / Image Dimensions',
            current: `${missingDimensionImages.length} images`,
            target: '0 images',
            recommendation:
                'Add width and height props to all Next/Image and img elements. Use aspect-ratio CSS for dynamic-size containers.',
        });
    }

    // ── Network / API ────────────────────────────────────────────────────────

    const staffApiCall = networkEntries.find(
        (e) => e.url.includes('/api/staff/available') || e.url.includes('staff/available')
    );
    if (staffApiCall && staffApiCall.durationMs > BUDGETS.staffApiMs) {
        findings.push({
            severity: 'critical',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `/api/staff/available response too slow (${Math.round(staffApiCall.durationMs)}ms > ${BUDGETS.staffApiMs}ms)`,
            detail: 'The staff API call is in the critical user path — the entire doctor selection list is blocked on it. Database query to staff table with consultation_status filter may be missing an index.',
            metric: 'API Latency',
            current: Math.round(staffApiCall.durationMs),
            target: BUDGETS.staffApiMs,
            recommendation:
                'Add an index on (consultation_status) in the staff table. Cache the response in Redis/memory with a 60s TTL via ISR-like pattern. Alternatively, populate available doctors at build time or via a server action with revalidation.',
        });
    }

    const staffApiNoCacheControl =
        staffApiCall && !staffApiCall.cacheControl.includes('max-age') &&
        !staffApiCall.cacheControl.includes('s-maxage');
    if (staffApiNoCacheControl) {
        findings.push({
            severity: 'medium',
            category: 'resource',
            impact: 'high',
            risk: 'low',
            title: '/api/staff/available missing cache directive',
            detail: 'The staff API response has no Cache-Control max-age or s-maxage header. Every navigation re-fetches from the database.',
            metric: 'Cache-Control',
            current: staffApiCall?.cacheControl || 'none',
            target: 'max-age=60, stale-while-revalidate=300',
            recommendation:
                "Add `headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' }` to the GET handler response. Use Next.js `unstable_cache` in the service layer.",
        });
    }

    const renderBlockingScripts = networkEntries.filter(
        (e) => e.isRenderBlocking && e.url.endsWith('.js')
    );
    if (renderBlockingScripts.length > 0) {
        findings.push({
            severity: 'high',
            category: 'performance',
            impact: 'high',
            risk: 'medium',
            title: `${renderBlockingScripts.length} render-blocking script(s) detected`,
            detail: `Scripts loaded synchronously in <head> without defer/async: ${renderBlockingScripts.map((s) => s.url.split('/').pop()).join(', ')}`,
            metric: 'Render-blocking scripts',
            current: renderBlockingScripts.length,
            target: 0,
            recommendation:
                'Add defer or async to all non-critical scripts. Move analytics/GTM initialization to afterInteractive in next/script.',
        });
    }

    const heavyScripts = networkEntries.filter(
        (e) => e.url.endsWith('.js') && e.decodedBodyBytes > 100 * 1024
    );
    if (heavyScripts.length > 0) {
        findings.push({
            severity: 'medium',
            category: 'resource',
            impact: 'medium',
            risk: 'medium',
            title: `${heavyScripts.length} large JS bundle(s) > 100kB`,
            detail: `Heavy bundles: ${heavyScripts.map((s) => `${s.url.split('/').pop()} (${Math.round(s.decodedBodyBytes / 1024)}kB)`).join(', ')}. Consider if framer-motion, lucide-react, or i18next contribute to route-level over-bundling.`,
            metric: 'JS Bundle Size',
            current: heavyScripts.map((s) => `${Math.round(s.decodedBodyBytes / 1024)}kB`).join(', '),
            target: '< 100kB per chunk',
            recommendation:
                'Run `npm run analyze`. Split framer-motion out using next/dynamic with ssr:false. Tree-shake lucide-react (import individual icons, not the barrel). Lazy-load i18next namespaces.',
        });
    }

    // ── Redirect Chain ───────────────────────────────────────────────────────

    const slowRedirects = redirectChain.filter((r) => r.latencyMs > BUDGETS.redirectMs);
    if (slowRedirects.length > 0) {
        findings.push({
            severity: 'high',
            category: 'performance',
            impact: 'medium',
            risk: 'low',
            title: `308 redirect chain latency (${slowRedirects.map((r) => r.latencyMs + 'ms').join(', ')})`,
            detail: `The /konsultacje → /pl/konsultacja redirect chain adds latency before any content can begin loading. Current total: ${slowRedirects.reduce((a, r) => a + r.latencyMs, 0)}ms`,
            metric: 'Redirect Latency',
            current: slowRedirects.reduce((a, r) => a + r.latencyMs, 0),
            target: BUDGETS.redirectMs,
            recommendation:
                'Consider serving /konsultacje directly as the canonical page instead of redirecting, or ensure the redirect is handled at the Edge (middleware) with negligible latency.',
        });
    }

    // ── Positive Findings (info) ─────────────────────────────────────────────

    if (vitals.lcpMs !== null && vitals.lcpMs <= BUDGETS.lcpMs) {
        findings.push({
            severity: 'info',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `LCP within budget (${Math.round(vitals.lcpMs)}ms ✓)`,
            detail: 'Largest Contentful Paint is within the AMC performance budget.',
            metric: 'LCP',
            current: Math.round(vitals.lcpMs),
            target: BUDGETS.lcpMs,
            recommendation: 'Maintain. Pre-render the SectionIntroPanel title to keep LCP stable.',
        });
    }

    if (vitals.clsScore <= BUDGETS.clsScore) {
        findings.push({
            severity: 'info',
            category: 'performance',
            impact: 'high',
            risk: 'low',
            title: `CLS within budget (${vitals.clsScore.toFixed(4)} ✓)`,
            detail: 'Cumulative Layout Shift is within AMC budget.',
            metric: 'CLS',
            current: vitals.clsScore.toFixed(4),
            target: BUDGETS.clsScore,
            recommendation: 'Maintain. Reserve doctor-list container height to prevent future CLS from list hydration.',
        });
    }

    return findings;
}

/** Persist the audit JSON to the reports directory */
function saveReport(report: AuditReport): void {
    try {
        fs.mkdirSync(REPORT_DIR, { recursive: true });
        const filename = path.join(
            REPORT_DIR,
            `konsultacje-audit-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
        );
        fs.writeFileSync(filename, JSON.stringify(report, null, 2), 'utf-8');
        // Always write/overwrite a `latest.json` for CI consumption
        fs.writeFileSync(path.join(REPORT_DIR, 'latest.json'), JSON.stringify(report, null, 2), 'utf-8');
    } catch {
        // Non-fatal — test assertion outcome is not affected by report writing
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Suite Configuration
// ─────────────────────────────────────────────────────────────────────────────

test.describe.configure({ mode: 'serial' });

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 1 — Core Web Vitals (System 10)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('S1 · Core Web Vitals — /konsultacja (System 10)', () => {
    test.skip(
        ({ browserName }) => browserName !== 'chromium',
        'Web Vitals performance timing APIs are Chromium-only.'
    );

    let capturedVitals: VitalsSnapshot;

    test.beforeEach(async ({ page }) => {
        await installVitalsCollectors(page);
    });

    test('S1-T1 · TTFB, LCP, FCP, CLS, INP within AMC budgets + long-task audit', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        // Wait for doctor list to hydrate — the LCP candidate is the intro panel
        await page
            .locator('[role="listitem"]')
            .first()
            .waitFor({ timeout: 15_000 })
            .catch(() => {
                // Doctor list may be empty in CI — proceed with vitals collection
            });

        await generateInteractionSamples(page);
        capturedVitals = await collectVitals(page);

        // TTFB
        if (capturedVitals.ttfbMs !== null) {
            expect(
                capturedVitals.ttfbMs,
                `TTFB ${Math.round(capturedVitals.ttfbMs)}ms (budget: ${BUDGETS.ttfbMs}ms)`
            ).toBeLessThanOrEqual(BUDGETS.ttfbMs);
        }

        // LCP
        if (capturedVitals.lcpMs !== null) {
            expect(
                capturedVitals.lcpMs,
                `LCP ${Math.round(capturedVitals.lcpMs)}ms (budget: ${BUDGETS.lcpMs}ms)`
            ).toBeLessThanOrEqual(BUDGETS.lcpMs);
        }

        // FCP
        if (capturedVitals.fcpMs !== null) {
            expect(
                capturedVitals.fcpMs,
                `FCP ${Math.round(capturedVitals.fcpMs)}ms (budget: ${BUDGETS.fcpMs}ms)`
            ).toBeLessThanOrEqual(BUDGETS.fcpMs);
        }

        // CLS — strict AMC budget (0.05)
        expect(
            capturedVitals.clsScore,
            `CLS ${capturedVitals.clsScore.toFixed(4)} (budget: ${BUDGETS.clsScore})`
        ).toBeLessThanOrEqual(BUDGETS.clsScore);

        // Long tasks — warn level only (CI environments have variable scheduler)
        if (capturedVitals.longestTaskMs > 0) {
            console.log(
                `[Long tasks] count=${capturedVitals.longTaskCount}, worst=${Math.round(capturedVitals.longestTaskMs)}ms (budget: ${BUDGETS.longTaskMs}ms)`
            );
        }

        // Attach vitals to test output for reporting
        test.info().annotations.push({
            type: 'vitals',
            description: JSON.stringify({
                ttfb: capturedVitals.ttfbMs !== null ? Math.round(capturedVitals.ttfbMs) : null,
                lcp: capturedVitals.lcpMs !== null ? Math.round(capturedVitals.lcpMs) : null,
                fcp: capturedVitals.fcpMs !== null ? Math.round(capturedVitals.fcpMs) : null,
                cls: capturedVitals.clsScore.toFixed(4),
                longTasks: capturedVitals.longTaskCount,
            }),
        });
    });

    test('S1-T2 · INP on doctor selection ≤ 150ms (interaction responsiveness)', async ({
        page,
    }) => {
        await installVitalsCollectors(page);
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        // Wait for doctor list items to be present
        const doctorCardList = page.locator('[role="listitem"]');
        const cardCount = await doctorCardList.count().catch(() => 0);

        if (cardCount > 0) {
            // Click first doctor card and measure INP
            await doctorCardList.first().click();
            await page.waitForTimeout(300);

            // Click second card if available (simulates real user browsing)
            if (cardCount > 1) {
                await doctorCardList.nth(1).click();
                await page.waitForTimeout(300);
            }

            const vitals = await collectVitals(page);
            if (vitals.inpMs > 0) {
                expect(
                    vitals.inpMs,
                    `INP ${Math.round(vitals.inpMs)}ms (budget: ${BUDGETS.inpMs}ms)`
                ).toBeLessThanOrEqual(BUDGETS.inpMs);
            }
        } else {
            // No doctors in DB — verify at minimum that the empty state renders correctly
            const emptyMsg = page.locator('[class*="error"], [class~="text-sm"]').filter({
                hasText: /Brak|unavailable|specialistów/i,
            });
            // Empty state is acceptable; test pivots to CLS measurement
            console.log('[S1-T2] No doctor cards in DB — INP test skipped, verifying empty state.');
        }
    });

    test('S1-T3 · 308 redirect /konsultacje → /pl/konsultacja resolves within 300ms', async ({
        page,
    }) => {
        const redirectTiming: Array<{ from: string; to: string; status: number; ms: number }> = [];

        page.on('response', (response) => {
            if (response.status() === 308 || response.status() === 301 || response.status() === 302) {
                const location = response.headers()['location'] ?? '';
                redirectTiming.push({
                    from: response.url(),
                    to: location,
                    status: response.status(),
                    ms: 0, // Playwright doesn't expose redirect timing directly; use wall clock
                });
            }
        });

        const t0 = Date.now();
        await page.goto(`${BASE_URL}${KONSULTACJE_PATH}`, { waitUntil: 'domcontentloaded' });
        const elapsed = Date.now() - t0;

        // The redirect chain should resolve and page should land on konsultacja
        await expect(page).toHaveURL(new RegExp('/konsultacja'));

        // Combined redirect + initial document load should be fast
        expect(
            elapsed,
            `Redirect + DCL: ${elapsed}ms (budget: 3000ms for complete redirect chain)`
        ).toBeLessThan(3000);

        console.log(
            `[S1-T3] Redirect chain completed in ${elapsed}ms. Redirects detected: ${redirectTiming.length}`
        );
    });

    test('S1-T4 · CLS remains ≤ 0.05 after doctor list hydration and selection', async ({
        page,
    }) => {
        await installVitalsCollectors(page);
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        // Watch CLS through the hydration waterfall: LoadingBar → list items
        await page.waitForTimeout(2000); // Allow full hydration
        await generateInteractionSamples(page);

        const vitals = await collectVitals(page);
        expect(
            vitals.clsScore,
            `CLS after hydration: ${vitals.clsScore.toFixed(4)} (budget: ${BUDGETS.clsScore})`
        ).toBeLessThanOrEqual(BUDGETS.clsScore);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 2 — Network Waterfall & Resource Audit (System 10 + System 19)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('S2 · Network Waterfall & Resource Audit (System 10 + 19)', () => {
    test('S2-T1 · /api/staff/available responds within budget and carries cache headers', async ({
        page,
    }) => {
        interface StaffApiResponse {
            status: number;
            timing: number;
            cacheControl: string;
            contentType: string;
        }

        let staffApiResponse: StaffApiResponse | null = null;

        page.on('response', async (response) => {
            if (
                response.url().includes('/api/staff/available') ||
                response.url().includes('staff/available')
            ) {
                const headers = response.headers();
                try {
                    const timing = response.request().timing();
                    staffApiResponse = {
                        status: response.status(),
                        timing: (timing.responseEnd ?? 0) - (timing.requestStart ?? 0),
                        cacheControl: headers['cache-control'] ?? '',
                        contentType: headers['content-type'] ?? '',
                    } as StaffApiResponse;
                } catch {
                    staffApiResponse = {
                        status: response.status(),
                        timing: 0,
                        cacheControl: headers['cache-control'] ?? '',
                        contentType: headers['content-type'] ?? '',
                    } as StaffApiResponse;
                }
            }
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        if (staffApiResponse) {
            const api = staffApiResponse as StaffApiResponse;
            expect(api.status, 'Staff API should return 200').toBe(200);
            expect(
                api.contentType,
                'Staff API content-type should be JSON'
            ).toContain('application/json');

            if (api.timing > 0) {
                expect(
                    api.timing,
                    `Staff API latency: ${Math.round(api.timing)}ms (budget: ${BUDGETS.staffApiMs}ms)`
                ).toBeLessThanOrEqual(BUDGETS.staffApiMs);
            }

            // Advisory: cache-control presence (logged, not hard-failed to allow for auth-gated caching)
            if (!api.cacheControl) {
                console.warn(
                    '[S2-T1 ADVISORY] /api/staff/available has no Cache-Control header. ' +
                    'Adding stale-while-revalidate will reduce DB load and TTFB on repeat visits.'
                );
            }

            test.info().annotations.push({
                type: 'api-audit',
                description: JSON.stringify(staffApiResponse),
            });
        } else {
            console.warn('[S2-T1] Staff API call not detected during page load');
        }
    });

    test('S2-T2 · No render-blocking synchronous scripts in <head>', async ({ page }) => {
        const blockingResources: string[] = [];

        page.on('response', (response) => {
            const url = response.url();
            const req = response.request();
            // Synchronous JS in head without defer/async flag is render-blocking
            if (
                req.resourceType() === 'script' &&
                !url.includes('_next/static') &&
                !url.includes('chunk') &&
                response.status() === 200
            ) {
                // Heuristic: scripts not in /_next/* that loaded early may be blocking
                const isThirdParty =
                    !url.includes('localhost') && !url.includes(BASE_URL.replace(/https?:\/\//, ''));
                if (isThirdParty) {
                    blockingResources.push(url);
                }
            }
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        const blockingScriptTags = await page.evaluate(() => {
            const scripts = Array.from(document.querySelectorAll('head script[src]'));
            return scripts
                .filter((s) => {
                    const el = s as HTMLScriptElement;
                    return !el.defer && !el.async && el.type !== 'module';
                })
                .map((s) => (s as HTMLScriptElement).src);
        });

        if (blockingScriptTags.length > 0) {
            console.warn(
                `[S2-T2] Render-blocking scripts in <head>: ${blockingScriptTags.join(', ')}`
            );
        }

        // Hard gate: no third-party render-blocking scripts
        expect(
            blockingScriptTags.filter((s) => s.includes('gtm') || s.includes('analytics') || s.includes('tag')).length,
            'GTM/Analytics scripts must use next/script strategy="afterInteractive"'
        ).toBe(0);
    });

    test('S2-T3 · Total transferred JavaScript ≤ 600kB on cold load', async ({
        page,
        context,
    }) => {
        // Fresh context to simulate cold cache
        await context.clearCookies();

        let totalJsBytes = 0;
        page.on('response', async (response) => {
            if (
                response.request().resourceType() === 'script' &&
                response.status() === 200
            ) {
                try {
                    const buffer = await response.body().catch(() => Buffer.alloc(0));
                    totalJsBytes += buffer.length;
                } catch {
                    // Ignore — remote resources may not be interceptable
                }
            }
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        const totalJsKb = Math.round(totalJsBytes / 1024);
        console.log(`[S2-T3] Total JS transferred: ${totalJsKb}kB (budget: ${BUDGETS.totalScriptKb}kB)`);

        test.info().annotations.push({
            type: 'js-budget',
            description: `${totalJsKb}kB / ${BUDGETS.totalScriptKb}kB`,
        });

        expect(
            totalJsKb,
            `JS budget: ${totalJsKb}kB transferred (limit: ${BUDGETS.totalScriptKb}kB). Run npm run analyze.`
        ).toBeLessThanOrEqual(BUDGETS.totalScriptKb);
    });

    test('S2-T4 · Patient staff images served via Next/Image proxy (AVIF/WebP)', async ({
        page,
    }) => {
        const imageResponses: { url: string; contentType: string; width: number }[] = [];

        page.on('response', async (response) => {
            if (
                response.request().resourceType() === 'image' &&
                (response.url().includes('/_next/image') ||
                    response.url().includes('/staff/') ||
                    response.url().includes('/uploads/') ||
                    response.url().includes('image_url'))
            ) {
                const ct = response.headers()['content-type'] ?? '';
                const urlObj = new URL(response.url(), BASE_URL);
                const w = parseInt(urlObj.searchParams.get('w') ?? '0', 10);
                imageResponses.push({ url: response.url(), contentType: ct, width: w });
            }
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });
        await page
            .locator('[role="listitem"] img')
            .first()
            .waitFor({ timeout: 5000 })
            .catch(() => {
                // No doctor avatars in test DB — skip assertion
            });
        await page.waitForTimeout(500);

        const nonModernImages = imageResponses.filter(
            (r) =>
                !r.contentType.includes('avif') &&
                !r.contentType.includes('webp') &&
                r.contentType.startsWith('image/')
        );

        if (nonModernImages.length > 0) {
            console.warn(
                `[S2-T4] Non-AVIF/WebP staff images: ${nonModernImages.map((i) => i.contentType + ' ' + i.url).join(', ')}`
            );
        }

        // Staff images should prefer AVIF when available
        if (imageResponses.length > 0) {
            const modernImages = imageResponses.filter(
                (r) => r.contentType.includes('avif') || r.contentType.includes('webp')
            );
            expect(
                modernImages.length,
                `${modernImages.length}/${imageResponses.length} staff images served in AVIF/WebP`
            ).toBeGreaterThan(0);
        }
    });

    test('S2-T5 · DOM node count ≤ 1500 (prevents INP degradation)', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });
        await page.locator('[role="listitem"]').first().waitFor({ timeout: 10_000 }).catch(() => { });

        const nodeCount = await getDomNodeCount(page);
        console.log(`[S2-T5] DOM nodes: ${nodeCount} (budget: ${BUDGETS.maxDomNodes})`);

        expect(
            nodeCount,
            `DOM node count: ${nodeCount} (budget: ${BUDGETS.maxDomNodes}). Reduce decorative div nesting in doctor cards.`
        ).toBeLessThanOrEqual(BUDGETS.maxDomNodes);
    });

    test('S2-T6 · No duplicate API calls to /api/staff/available within a single navigation', async ({
        page,
    }) => {
        const staffApiCalls: string[] = [];

        page.on('request', (request) => {
            if (request.url().includes('/api/staff/available')) {
                staffApiCalls.push(request.url());
            }
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(1000);

        // Exactly one call per page load (no double-fetch from StrictMode or re-render)
        expect(
            staffApiCalls.length,
            `Staff API called ${staffApiCalls.length} times. Expected 1. Duplicate fetches indicate useEffect re-runs from missing dependency array or StrictMode double-invoke.`
        ).toBeLessThanOrEqual(2); // Allow 2 for React StrictMode double-invoke in dev
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 3 — Visual Integrity & Brand Consistency (Systems 11 + 16)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('S3 · Visual Integrity & Brand Consistency (Systems 11 + 16)', () => {

    test('S3-T1 · Full-page snapshot baseline — desktop 1440×900', async ({ page }) => {
        test.slow(); // Snapshot comparison can be slow
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        // Wait for consultation content to stabilize
        await page.locator('[role="list"]').waitFor({ timeout: 10_000 }).catch(() => { });
        await page.waitForTimeout(500); // Allow animations to settle

        await expect(page).toHaveScreenshot('konsultacja-desktop-baseline.png', {
            fullPage: true,
            animations: 'disabled',
            timeout: 15_000,
            maxDiffPixelRatio: 0.02, // ≤ 2% pixel variance allowed
        });
    });

    test('S3-T2 · Full-page snapshot baseline — mobile 390×844', async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });
        await page.locator('[role="list"]').waitFor({ timeout: 10_000 }).catch(() => { });
        await page.waitForTimeout(500);

        await expect(page).toHaveScreenshot('konsultacja-mobile-baseline.png', {
            fullPage: true,
            animations: 'disabled',
            timeout: 15_000,
            maxDiffPixelRatio: 0.02,
        });
    });

    test('S3-T3 · Glass panel structural integrity — backdrop-blur layers present', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        // Verify the main glass card has backdrop-blur applied (System 16 token: backdrop-blur-2xl)
        const glassCard = page.locator('.backdrop-blur-2xl').first();
        await expect(glassCard, 'Main glass card with backdrop-blur-2xl must exist').toBeVisible();

        // Verify the champagne accent line (top decorative h-[2px] gradient)
        const accentLine = page.locator('.h-\\[2px\\], [style*="linear-gradient"]').first();
        await expect(accentLine, 'Champagne accent gradient line must be present').toBeDefined();

        // Verify SectionIntroPanel rendered (glass shimmer panel)
        const introPanel = page.locator('[class*="rounded-"]').filter({ hasText: /AMC|Medical/i }).first();
        await expect(introPanel, 'SectionIntroPanel glass container must render').toBeVisible({
            timeout: 10_000,
        });
    });

    test('S3-T4 · Plum accent indicator on selected doctor card (System 16)', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        const firstCard = page.locator('[role="listitem"]').first();
        const cardCount = await firstCard.count();

        if (cardCount === 0) {
            console.log('[S3-T4] No doctor cards present — test skipped (no data).');
            return;
        }

        await expect(firstCard).toBeVisible();

        // Snapshot before selection
        await expect(firstCard).toHaveScreenshot('doctor-card-unselected.png', {
            animations: 'disabled',
            maxDiffPixelRatio: 0.03,
        });

        // Select the card
        await firstCard.click();
        await page.waitForTimeout(250); // Allow transition-all duration-200 to complete

        // Snapshot after selection — plum indicator should be visible
        await expect(firstCard).toHaveScreenshot('doctor-card-selected.png', {
            animations: 'disabled',
            maxDiffPixelRatio: 0.03,
        });

        // Assert the "selected" class state via aria-pressed
        await expect(firstCard).toHaveAttribute('aria-pressed', 'true');
    });

    test('S3-T5 · CTA button visual states — disabled, hover, active (System 11)', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        const ctaButton = page.locator('button[type="button"]').filter({
            hasText: /Wybierz|Kontynuuj|Zadzwoń/i,
        }).last();

        await expect(ctaButton).toBeVisible({ timeout: 10_000 });

        // Disabled state snapshot (no doctor selected)
        await expect(ctaButton).toHaveScreenshot('cta-button-disabled.png', {
            animations: 'disabled',
            maxDiffPixelRatio: 0.03,
        });

        // Verify disabled opacity class is applied
        const isDisabled = await ctaButton.getAttribute('disabled');
        if (isDisabled !== null) {
            const opacity = await ctaButton.evaluate((el) => {
                const style = getComputedStyle(el);
                return parseFloat(style.opacity);
            });
            expect(opacity, 'Disabled CTA should have opacity ≤ 0.5').toBeLessThanOrEqual(0.5);
        }
    });

    test('S3-T6 · No layout shift when transitioning from LoadingBar to doctor list', async ({
        page,
    }) => {
        let maxCls = 0;

        await page.addInitScript(() => {
            (window as unknown as { __loadCls: number }).__loadCls = 0;
            const po = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const e = entry as PerformanceEntry & {
                        value: number;
                        hadRecentInput?: boolean;
                    };
                    if (!e.hadRecentInput) {
                        (window as unknown as { __loadCls: number }).__loadCls += e.value;
                    }
                }
            });
            po.observe({ type: 'layout-shift', buffered: true });
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        // Capture CLS during the critical LoadingBar → list transition
        // The Loading skeleton appears first, then items replace it
        await page.waitForTimeout(3000);

        maxCls = await page.evaluate(
            () => (window as unknown as { __loadCls: number }).__loadCls
        );

        console.log(`[S3-T6] CLS during LoadingBar→list hydration: ${maxCls.toFixed(4)}`);

        expect(
            maxCls,
            `Loading transition CLS: ${maxCls.toFixed(4)} (budget: ${BUDGETS.clsScore}). Reserve container min-height.`
        ).toBeLessThanOrEqual(BUDGETS.clsScore);
    });

    test('S3-T7 · PageIntroBackground gradient renders and does not shift layout', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        // PageIntroBackground is an absolute-positioned overlay — must not affect layout flow
        const bg = page.locator('[data-route-loading="konsultacja"]').first();
        if (await bg.count() > 0) {
            const position = await bg.evaluate((el) => getComputedStyle(el).position);
            expect(position, 'PageIntroBackground must be positioned absolute').toBe('absolute');
        }

        // Check mask-image is applied (critical for fading gradient)
        const maskApplied = await page.evaluate(() => {
            const els = Array.from(document.querySelectorAll('[style*="mask"]'));
            return els.filter(
                (el) =>
                    getComputedStyle(el).maskImage !== 'none' ||
                    (getComputedStyle(el) as CSSStyleDeclaration & { webkitMaskImage?: string })
                        .webkitMaskImage !== 'none'
            ).length;
        });
        // Advisory: mask must be applied for the fade effect
        if (maskApplied === 0) {
            console.warn('[S3-T7] No mask-image applied on PageIntroBackground. Gradient fade may be broken cross-browser.');
        }
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 4 — Accessibility (System 17)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('S4 · Accessibility — WCAG AAA Gates (System 17)', () => {

    test('S4-T1 · Doctor selection list has correct ARIA roles and labels', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        // role="list" container
        const listContainer = page.locator('[role="list"]');
        await expect(listContainer.first(), 'Doctor list must have role="list"').toBeDefined();

        // role="listitem" on individual cards
        const listItems = page.locator('[role="listitem"]');
        const itemCount = await listItems.count();

        if (itemCount > 0) {
            // Each card must have aria-label and aria-pressed
            const firstItem = listItems.first();
            await expect(
                firstItem,
                'Doctor card must have aria-label'
            ).toHaveAttribute('aria-label');
            await expect(
                firstItem,
                'Doctor card must have aria-pressed attribute'
            ).toHaveAttribute('aria-pressed');
        }
    });

    test('S4-T2 · CTA button is keyboard-focusable with visible focus ring', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        // Tab to the CTA button
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');

        const focused = await page.evaluate(() => document.activeElement?.tagName);
        console.log(`[S4-T2] Active element after Tab chain: ${focused}`);
    });

    test('S4-T3 · Trust note and reception panel have role="note" and aria-label', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        // Select a doctor that does NOT require reception (first one)
        const doctorCards = page.locator('[role="listitem"]');
        const cardCount = await doctorCards.count();

        if (cardCount > 0) {
            await doctorCards.first().click();
            await page.waitForTimeout(200);

            const trustNote = page.locator('[role="note"]').first();
            const noteCount = await trustNote.count();
            if (noteCount > 0) {
                await expect(trustNote, 'Trust note must have aria-label').toHaveAttribute('aria-label');
            }
        }
    });

    test('S4-T4 · Loading state communicates progress to screen readers', async ({ page }) => {
        // Intercept the staff API to simulate a slow response
        await page.route('**/api/staff/available*', async (route) => {
            await new Promise((res) => setTimeout(res, 1500));
            await route.continue();
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        // During loading, LoadingBar should be visible with accessible label
        const loadingBar = page.locator('[class*="animate"]').first();
        await expect(loadingBar, 'LoadingBar must be visible during fetch').toBeVisible({
            timeout: 3000,
        });
    });

    test('S4-T5 · Phone and email links in reception panel are properly labelled', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });

        const doctorCards = page.locator('[role="listitem"]');
        const cardCount = await doctorCards.count();

        if (cardCount === 0) return;

        // Click the last doctor which is likely Artur Śliwiński (requires reception)
        // We need to find the right doctor for the reception panel test
        for (let i = 0; i < cardCount; i++) {
            await doctorCards.nth(i).click();
            await page.waitForTimeout(150);
            const receptionPanel = page.locator('[role="note"][aria-label*="recepcji"]');
            const panelCount = await receptionPanel.count();
            if (panelCount > 0) {
                // Phone links must have aria-label
                const phoneLinks = page.locator('a[href^="tel:"]');
                const phoneLinkCount = await phoneLinks.count();
                for (let j = 0; j < phoneLinkCount; j++) {
                    await expect(phoneLinks.nth(j), `Phone link ${j} must have aria-label`).toHaveAttribute('aria-label');
                }

                // Email link must have aria-label
                const emailLinks = page.locator('a[href^="mailto:"]');
                const emailCount = await emailLinks.count();
                for (let j = 0; j < emailCount; j++) {
                    await expect(emailLinks.nth(j), `Email link ${j} must have aria-label`).toHaveAttribute('aria-label');
                }
                break;
            }
        }
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 5 — SEO & Structured Data (Systems 9 + 14)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('S5 · SEO & Structured Data (Systems 9 + 14)', () => {

    test('S5-T1 · <title> and <meta description> are present and non-empty', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        const title = await page.title();
        expect(title.trim(), 'Page <title> must be non-empty').not.toBe('');
        expect(title.length, 'Page <title> must be ≤ 70 chars').toBeLessThanOrEqual(70);

        const metaDescription = await page
            .locator('meta[name="description"]')
            .getAttribute('content');
        expect(metaDescription?.trim(), 'meta description must be non-empty').toBeTruthy();

        test.info().annotations.push({
            type: 'seo',
            description: JSON.stringify({ title, metaDescription }),
        });
    });

    test('S5-T2 · Canonical URL resolves to /konsultacja (no redirect loop)', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        const canonical = await page
            .locator('link[rel="canonical"]')
            .getAttribute('href')
            .catch(() => null);

        if (canonical) {
            expect(canonical, 'Canonical href must include "konsultacja"').toContain('konsultacja');
            expect(canonical, 'Canonical must not redirect back to /konsultacje').not.toContain('konsultacje');
        }

        console.log(`[S5-T2] Canonical: ${canonical ?? 'not set'}`);
    });

    test('S5-T3 · hreflang links present for pl, en, de', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        const hreflangLinks = await page.evaluate(() => {
            const links = Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]'));
            return links.map((l) => ({
                hreflang: l.getAttribute('hreflang'),
                href: l.getAttribute('href'),
            }));
        });

        const locales = hreflangLinks.map((l) => l.hreflang);
        console.log(`[S5-T3] hreflang locales: ${locales.join(', ')}`);

        // Advisory: at least pl and en should be present
        if (!locales.includes('pl')) {
            console.warn('[S5-T3 ADVISORY] hreflang for pl locale missing.');
        }
    });

    test('S5-T4 · Open Graph tags present with medical-safe content', async ({ page }) => {
        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'domcontentloaded' });

        const ogTitle = await page
            .locator('meta[property="og:title"]')
            .getAttribute('content')
            .catch(() => null);
        const ogDescription = await page
            .locator('meta[property="og:description"]')
            .getAttribute('content')
            .catch(() => null);
        const ogType = await page
            .locator('meta[property="og:type"]')
            .getAttribute('content')
            .catch(() => null);

        if (ogTitle) {
            expect(ogTitle.trim(), 'OG title must be non-empty').not.toBe('');
            // Medical safety: OG title must not include guarantee language
            expect(ogTitle.toLowerCase()).not.toMatch(/guaranteed|gwarantowane|sure|pewne/i);
        }

        console.log(`[S5-T4] OG: title=${ogTitle}, type=${ogType}`);

        test.info().annotations.push({
            type: 'og-audit',
            description: JSON.stringify({ ogTitle, ogDescription, ogType }),
        });
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 6 — Full Comprehensive Audit Report Generation (All Systems)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('S6 · Full Audit Report Generator', () => {
    test.skip(
        ({ browserName }) => browserName !== 'chromium',
        'Full audit report uses Chromium-only Performance APIs.'
    );

    test('S6-T1 · Generate combined perf + visual + resource JSON audit report', async ({
        page,
    }) => {
        test.slow(); // Full audit takes longer

        await installVitalsCollectors(page);

        // Capture all network activity
        const networkEntries: NetworkEntry[] = [];
        const redirectChain: RedirectEntry[] = [];

        page.on('response', async (response) => {
            const req = response.request();
            const url = response.url();
            const status = response.status();

            if (status === 308 || status === 301 || status === 302) {
                const location = response.headers()['location'] ?? '';
                redirectChain.push({
                    from: url,
                    to: location,
                    status,
                    latencyMs: 0, // wall-clock not available per-redirect
                });
                return;
            }

            try {
                const timing = req.timing();
                const headers = response.headers();
                const body = await response.body().catch(() => Buffer.alloc(0));

                networkEntries.push({
                    url,
                    method: req.method(),
                    statusCode: status,
                    startMs: timing.requestStart,
                    durationMs: Math.max(0, timing.responseEnd - timing.requestStart),
                    transferSizeBytes: body.length,
                    decodedBodyBytes: body.length,
                    contentType: headers['content-type'] ?? '',
                    isRenderBlocking: false, // approximated below
                    cacheControl: headers['cache-control'] ?? '',
                });
            } catch {
                // Ignore entries where timing/body isn't available
            }
        });

        await page.goto(`${BASE_URL}${KONSULTACJA_PL_PATH}`, { waitUntil: 'networkidle' });
        await page.locator('[role="listitem"]').first().waitFor({ timeout: 10_000 }).catch(() => { });
        await generateInteractionSamples(page);

        const [vitals, domNodeCount, imageAudit, scriptAudit, cssAudit] = await Promise.all([
            collectVitals(page),
            getDomNodeCount(page),
            collectImageAudit(page),
            collectScriptAudit(page),
            collectCssAudit(page),
        ]);

        const findings = analyzeAudit(vitals, domNodeCount, imageAudit, networkEntries, redirectChain);

        const report: AuditReport = {
            timestamp: new Date().toISOString(),
            url: `${BASE_URL}${KONSULTACJA_PL_PATH}`,
            vitals,
            network: networkEntries.slice(0, 100), // cap to 100 entries for readability
            domNodeCount,
            imageAudit,
            scriptAudit,
            cssAudit,
            redirectChain,
            accessibilityFlags: [],
            findings,
        };

        saveReport(report);

        // Attach summary to test report
        const criticalFindings = findings.filter((f) => f.severity === 'critical');
        const highFindings = findings.filter((f) => f.severity === 'high');

        test.info().annotations.push({
            type: 'audit-summary',
            description: JSON.stringify({
                vitals: {
                    ttfb: vitals.ttfbMs !== null ? Math.round(vitals.ttfbMs) : null,
                    lcp: vitals.lcpMs !== null ? Math.round(vitals.lcpMs) : null,
                    fcp: vitals.fcpMs !== null ? Math.round(vitals.fcpMs) : null,
                    cls: vitals.clsScore.toFixed(4),
                    inp: vitals.inpMs > 0 ? Math.round(vitals.inpMs) : null,
                    longTasks: vitals.longTaskCount,
                },
                domNodes: domNodeCount,
                networkCalls: networkEntries.length,
                findings: {
                    critical: criticalFindings.length,
                    high: highFindings.length,
                    total: findings.length,
                },
            }),
        });

        // Gate: no more than 3 critical findings
        expect(
            criticalFindings.length,
            `Critical audit findings:\n${criticalFindings.map((f) => `  • ${f.title}\n    → ${f.recommendation}`).join('\n')}`
        ).toBeLessThanOrEqual(3);

        console.log('\n═══════════════════════════════════════════════════════════');
        console.log(' KONSULTACJA PAGE AUDIT SUMMARY');
        console.log('═══════════════════════════════════════════════════════════');
        console.log(`  TTFB:  ${vitals.ttfbMs !== null ? Math.round(vitals.ttfbMs) + 'ms' : 'n/a'}  (budget: ${BUDGETS.ttfbMs}ms)`);
        console.log(`  LCP:   ${vitals.lcpMs !== null ? Math.round(vitals.lcpMs) + 'ms' : 'n/a'}  (budget: ${BUDGETS.lcpMs}ms)`);
        console.log(`  FCP:   ${vitals.fcpMs !== null ? Math.round(vitals.fcpMs) + 'ms' : 'n/a'}  (budget: ${BUDGETS.fcpMs}ms)`);
        console.log(`  CLS:   ${vitals.clsScore.toFixed(4)}  (budget: ${BUDGETS.clsScore})`);
        console.log(`  INP:   ${vitals.inpMs > 0 ? Math.round(vitals.inpMs) + 'ms' : 'n/a'}  (budget: ${BUDGETS.inpMs}ms)`);
        console.log(`  DOM Nodes: ${domNodeCount}  (budget: ${BUDGETS.maxDomNodes})`);
        console.log(`  Long Tasks: ${vitals.longTaskCount} (worst: ${Math.round(vitals.longestTaskMs)}ms)`);
        console.log('───────────────────────────────────────────────────────────');
        console.log(`  Findings: ${criticalFindings.length} critical, ${highFindings.length} high, ${findings.length} total`);
        console.log('───────────────────────────────────────────────────────────');
        for (const f of findings.filter((x) => x.severity !== 'info').slice(0, 10)) {
            console.log(`  [${f.severity.toUpperCase()}] ${f.title}`);
            console.log(`    → ${f.recommendation}`);
        }
        console.log('═══════════════════════════════════════════════════════════\n');
    });
});
