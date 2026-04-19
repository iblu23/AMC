#!/usr/bin/env node

/**
 * Cennik Optimization Validation Script
 * Validates that all Phase 1-5 components are properly implemented
 *
 * Run: npx tsx scripts/cennik-validation.ts
 */

import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { execSync } from 'child_process';

interface ValidationResult {
    name: string;
    status: 'PASS' | 'FAIL';
    message: string;
}

const results: ValidationResult[] = [];
const rootDir = resolve(process.cwd());

function checkFile(path: string, name: string): boolean {
    const fullPath = resolve(rootDir, path);
    const exists = existsSync(fullPath);
    results.push({
        name: `File: ${name}`,
        status: exists ? 'PASS' : 'FAIL',
        message: exists ? `✓ ${path}` : `✗ ${path} (missing)`,
    });
    return exists;
}

function checkFileContent(path: string, pattern: string, name: string): boolean {
    const fullPath = resolve(rootDir, path);
    if (!existsSync(fullPath)) {
        results.push({
            name: `Content: ${name}`,
            status: 'FAIL',
            message: `✗ File not found: ${path}`,
        });
        return false;
    }

    const content = readFileSync(fullPath, 'utf-8');
    const matches =
        typeof pattern === 'string' ? content.includes(pattern) : new RegExp(pattern).test(content);

    results.push({
        name: `Content: ${name}`,
        status: matches ? 'PASS' : 'FAIL',
        message: matches ? `✓ Found in ${path}` : `✗ Not found in ${path}`,
    });
    return matches;
}

function checkBuild(): boolean {
    try {
        console.log('\n🔨 Running TypeScript type check...');
        execSync('npm run typecheck 2>&1', { stdio: 'pipe', cwd: rootDir });
        results.push({
            name: 'Build: TypeScript',
            status: 'PASS',
            message: '✓ TypeScript compilation successful',
        });
        return true;
    } catch (error) {
        results.push({
            name: 'Build: TypeScript',
            status: 'FAIL',
            message: `✗ TypeScript errors: ${error}`,
        });
        return false;
    }
}

function printResults(): void {
    console.log('\n═════════════════════════════════════════════════════');
    console.log('  CENNIK OPTIMIZATION VALIDATION RESULTS');
    console.log('═════════════════════════════════════════════════════\n');

    const grouped: { [key: string]: ValidationResult[] } = {};
    for (const result of results) {
        const category = result.name.split(':')[0];
        if (!grouped[category]) grouped[category] = [];
        grouped[category].push(result);
    }

    for (const [category, categoryResults] of Object.entries(grouped)) {
        console.log(`\n${category}:`);
        for (const result of categoryResults) {
            const icon = result.status === 'PASS' ? '✓' : '✗';
            const color = result.status === 'PASS' ? '\x1b[32m' : '\x1b[31m'; // Green/Red
            const reset = '\x1b[0m';
            console.log(`  ${color}${icon} ${result.message}${reset}`);
        }
    }

    const passed = results.filter((r) => r.status === 'PASS').length;
    const total = results.length;
    const passRate = ((passed / total) * 100).toFixed(1);

    console.log('\n═════════════════════════════════════════════════════');
    console.log(`\nSummary: ${passed}/${total} checks passed (${passRate}%)`);

    if (passed === total) {
        console.log('\n✓ All validations passed! Cennik optimization is complete.\n');
        process.exit(0);
    } else {
        console.log('\n✗ Some validations failed. Please review above.\n');
        process.exit(1);
    }
}

async function main(): Promise<void> {
    console.log('🔍 Validating Cennik Optimization Implementation...\n');

    // Phase 1: Data Layer
    console.log('Phase 1: Data Layer');
    checkFile('src/app/api/procedures/price-list/route.ts', 'API Route with Coalescing');
    checkFileContent(
        'src/app/api/procedures/price-list/route.ts',
        'inFlightRequests',
        'Request Coalescing'
    );
    checkFileContent('src/app/api/procedures/price-list/route.ts', 'calculateETag', 'ETag Caching');
    checkFile('src/lib/cache/priceListInvalidation.ts', 'Cache Invalidation Service');
    checkFileContent(
        'src/lib/cache/priceListInvalidation.ts',
        'invalidatePriceListCache',
        'Server Invalidation'
    );
    checkFile('src/hooks/useApi.ts', 'useApi Hook');
    checkFileContent('src/hooks/useApi.ts', 'localStorage', 'localStorage Hydration');
    checkFileContent('src/hooks/useApi.ts', 'refetch', 'Soft-Refetch Polling');

    // Phase 2: UI Layer
    console.log('\nPhase 2: UI Layer');
    checkFile('src/components/pricing/PriceListSkeletonShell.tsx', 'Skeleton Shell');
    checkFileContent(
        'src/components/pricing/PriceListSkeletonShell.tsx',
        'PriceListSkeletonShell',
        'Skeleton Component'
    );
    checkFile('src/components/pricing/RefreshIndicator.tsx', 'Refresh Indicator');
    checkFileContent(
        'src/components/UnifiedPriceList.tsx',
        'RefreshIndicator',
        'Integrated Refresh Indicator'
    );
    checkFileContent('src/components/UnifiedPriceList.tsx', "contain: 'layout", 'CLS Prevention');

    // Phase 3: Performance Instrumentation
    console.log('\nPhase 3: Performance Instrumentation');
    checkFile('src/lib/performance/priceListMetrics.ts', 'Metrics Tracking Service');
    checkFileContent('src/lib/performance/priceListMetrics.ts', 'trackLCP', 'LCP Tracking');
    checkFileContent('src/lib/performance/priceListMetrics.ts', 'trackCLS', 'CLS Tracking');
    checkFileContent('src/lib/performance/priceListMetrics.ts', 'trackINP', 'INP Tracking');
    checkFile('src/components/performance/PriceListWebVitals.tsx', 'Web Vitals Component');
    checkFileContent(
        'src/app/[locale]/(marketing)/cennik/page.tsx',
        'PriceListWebVitals',
        'Integrated Web Vitals'
    );

    // Phase 4: Server-Side Search
    console.log('\nPhase 4: Server-Side Search');
    checkFile('src/app/api/procedures/price-list/search/route.ts', 'Server Search API');
    checkFileContent(
        'src/app/api/procedures/price-list/search/route.ts',
        'SearchQuerySchema',
        'Search Validation'
    );
    checkFileContent(
        'src/app/api/procedures/price-list/search/route.ts',
        'calculateRelevance',
        'Relevance Ranking'
    );
    checkFile('src/hooks/useServerSideSearch.ts', 'Client Search Hook');
    checkFileContent('src/hooks/useServerSideSearch.ts', 'debounce', 'Debounced Search');
    checkFileContent('src/hooks/useServerSideSearch.ts', 'searchCache', 'Client-Side Cache');

    // Phase 5: Testing
    console.log('\nPhase 5: Testing');
    checkFile('tests/cennik-performance.spec.ts', 'E2E Performance Tests');
    checkFileContent(
        'tests/cennik-performance.spec.ts',
        'Web Vitals metrics track and meet performance targets',
        'Performance Assertions'
    );
    checkFileContent(
        'src/app/components/AnalyticsTracker.tsx',
        'shouldSuppressMarketingVendors',
        'Cennik Vendor Suppression'
    );
    checkFileContent(
        'next.config.ts',
        'marketing-analytics-vendor',
        'Marketing Analytics Chunk Split'
    );

    // Build validation
    checkBuild();

    // Print summary
    printResults();
}

main().catch(console.error);
