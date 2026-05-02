#!/usr/bin/env node

/**
 * LCP Optimization Validation Script
 * Validates all implemented LCP optimizations end-to-end
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Validation tests for all implemented optimizations
 */
const VALIDATION_TESTS = [
  // Image Optimization
  {
    category: 'Image Optimization',
    name: 'Hero Image Preload',
    test: async () => {
      const layoutContent = await fs.readFile('src/app/layout.tsx', 'utf-8');
      return {
        passed: layoutContent.includes('rel="preload"') && 
                layoutContent.includes('Kwiatek.png') &&
                layoutContent.includes('fetchPriority="high"'),
        details: 'Checks for hero image preload with high fetch priority'
      };
    }
  },
  
  {
    category: 'Image Optimization', 
    name: 'Modern Image Formats',
    test: async () => {
      const nextConfig = await fs.readFile('next.config.ts', 'utf-8');
      return {
        passed: nextConfig.includes("formats: ['image/avif', 'image/webp']"),
        details: 'Validates AVIF and WebP format support in Next.js config'
      };
    }
  },

  {
    category: 'Image Optimization',
    name: 'SmartImage LCP Optimization', 
    test: async () => {
      const smartImageContent = await fs.readFile('src/components/images/SmartImage.tsx', 'utf-8');
      return {
        passed: smartImageContent.includes('optimizeForLCP') &&
                smartImageContent.includes('preloadCriticalImage'),
        details: 'Checks for LCP optimization functions in SmartImage component'
      };
    }
  },

  // Critical CSS
  {
    category: 'Critical CSS',
    name: 'Inline Critical CSS',
    test: async () => {
      const layoutContent = await fs.readFile('src/app/layout.tsx', 'utf-8');
      return {
        passed: layoutContent.includes('CRITICAL_ABOVE_FOLD_CSS') &&
                layoutContent.includes('dangerouslySetInnerHTML'),
        details: 'Validates critical CSS is inlined in document head'
      };
    }
  },

  {
    category: 'Critical CSS',
    name: 'Deferred Styles Bundle',
    test: async () => {
      try {
        await fs.access('src/components/performance/DeferredStylesBundle.tsx');
        const content = await fs.readFile('src/components/performance/DeferredStylesBundle.tsx', 'utf-8');
        return {
          passed: content.includes('DeferredStylesBundle') &&
                  content.includes('requestIdleCallback'),
          details: 'Checks for deferred CSS loading implementation'
        };
      } catch {
        return { passed: false, details: 'DeferredStylesBundle component not found' };
      }
    }
  },

  // Font Optimization
  {
    category: 'Font Optimization',
    name: 'Font Display Swap',
    test: async () => {
      const fontsContent = await fs.readFile('src/lib/fonts.ts', 'utf-8');
      return {
        passed: fontsContent.includes("display: 'swap'") &&
                fontsContent.includes('preload: true'),
        details: 'Validates font-display: swap and preload for critical fonts'
      };
    }
  },

  {
    category: 'Font Optimization',
    name: 'Font Fallback Optimization',
    test: async () => {
      const fontsContent = await fs.readFile('src/lib/fonts.ts', 'utf-8');
      return {
        passed: fontsContent.includes('fallback:') &&
                fontsContent.includes('adjustFontFallback: true'),
        details: 'Checks for font fallback configuration to prevent layout shift'
      };
    }
  },

  {
    category: 'Font Optimization',
    name: 'Font Performance Monitor',
    test: async () => {
      try {
        await fs.access('src/components/performance/FontOptimizer.tsx');
        const content = await fs.readFile('src/components/performance/FontOptimizer.tsx', 'utf-8');
        return {
          passed: content.includes('FontOptimizer') &&
                  content.includes('generateFallbackFontCSS'),
          details: 'Validates font loading optimization and monitoring'
        };
      } catch {
        return { passed: false, details: 'FontOptimizer component not found' };
      }
    }
  },

  // JavaScript Optimization
  {
    category: 'JavaScript Optimization',
    name: 'Dynamic Component Loading',
    test: async () => {
      const pageContent = await fs.readFile('src/app/[locale]/(marketing)/page.tsx', 'utf-8');
      return {
        passed: pageContent.includes('dynamic(() => import(') &&
                pageContent.includes('loading: () =>'),
        details: 'Checks for dynamic imports with loading fallbacks'
      };
    }
  },

  {
    category: 'JavaScript Optimization',
    name: 'JavaScript Orchestrator',
    test: async () => {
      try {
        await fs.access('src/components/performance/JavaScriptOrchestrator.tsx');
        const content = await fs.readFile('src/components/performance/JavaScriptOrchestrator.tsx', 'utf-8');
        return {
          passed: content.includes('JavaScriptOrchestrator') &&
                  content.includes('loadTrigger'),
          details: 'Validates JavaScript loading orchestration'
        };
      } catch {
        return { passed: false, details: 'JavaScriptOrchestrator component not found' };
      }
    }
  },

  // Performance Monitoring
  {
    category: 'Performance Monitoring',
    name: 'Web Vitals Tracking',
    test: async () => {
      try {
        await fs.access('src/components/performance/WebVitalsTracker.tsx');
        const content = await fs.readFile('src/components/performance/WebVitalsTracker.tsx', 'utf-8');
        return {
          passed: content.includes('WebVitalsTracker') &&
                  content.includes('analyzeLCPBreakdown'),
          details: 'Checks for comprehensive Web Vitals monitoring'
        };
      } catch {
        return { passed: false, details: 'WebVitalsTracker component not found' };
      }
    }
  },

  {
    category: 'Performance Monitoring',
    name: 'Performance API Endpoint',
    test: async () => {
      try {
        await fs.access('src/app/api/performance-metrics/route.ts');
        const content = await fs.readFile('src/app/api/performance-metrics/route.ts', 'utf-8');
        return {
          passed: content.includes('interface PerformanceMetric') &&
                  content.includes('export async function POST') &&
                  content.includes('export async function GET'),
          details: 'Validates performance metrics collection API'
        };
      } catch {
        return { passed: false, details: 'Performance metrics API not found' };
      }
    }
  },

  // Caching Strategy
  {
    category: 'Caching Strategy',
    name: 'CDN Cache Headers',
    test: async () => {
      const nextConfig = await fs.readFile('next.config.ts', 'utf-8');
      return {
        passed: nextConfig.includes('Cache-Control') &&
                nextConfig.includes('immutable') &&
                nextConfig.includes('/Gallery/') &&
                nextConfig.includes('/uploads/'),
        details: 'Checks for optimized cache headers in Next.js config'
      };
    }
  },

  {
    category: 'Caching Strategy', 
    name: 'Service Worker Implementation',
    test: async () => {
      try {
        await fs.access('public/sw.js');
        const swContent = await fs.readFile('public/sw.js', 'utf-8');
        return {
          passed: swContent.includes('CRITICAL_RESOURCES') &&
                  swContent.includes('cacheFirstWithUpdate') &&
                  swContent.includes('Kwiatek.png'),
          details: 'Validates service worker critical resource caching'
        };
      } catch {
        return { passed: false, details: 'Service worker not found' };
      }
    }
  },

  {
    category: 'Caching Strategy',
    name: 'Service Worker Manager',
    test: async () => {
      try {
        await fs.access('src/components/performance/ServiceWorkerManager.tsx');
        const content = await fs.readFile('src/components/performance/ServiceWorkerManager.tsx', 'utf-8');
        return {
          passed: content.includes('ServiceWorkerManager') &&
                  content.includes('cacheCriticalResources'),
          details: 'Checks for service worker registration and management'
        };
      } catch {
        return { passed: false, details: 'ServiceWorkerManager component not found' };
      }
    }
  },

  // Integration Tests
  {
    category: 'Integration',
    name: 'Layout Integration',
    test: async () => {
      const layoutContent = await fs.readFile('src/app/layout.tsx', 'utf-8');
      const components = [
        'LCPImagePreloader',
        'FontOptimizer', 
        'WebVitalsTracker',
        'ServiceWorkerManager'
      ];
      const allIntegrated = components.every(comp => layoutContent.includes(comp));
      return {
        passed: allIntegrated,
        details: `Validates all performance components are integrated in layout: ${components.join(', ')}`
      };
    }
  },

  {
    category: 'Integration',
    name: 'Performance Budget Configuration',
    test: async () => {
      const nextConfig = await fs.readFile('next.config.ts', 'utf-8');
      return {
        passed: nextConfig.includes('ROUTE_PERFORMANCE_BUDGETS') &&
                nextConfig.includes('lcpMs: 1400') &&
                nextConfig.includes('x-route-performance-budget'),
        details: 'Checks for performance budget headers in routes'
      };
    }
  }
];

/**
 * Runs all validation tests
 */
async function runValidation() {
  console.log('🔍 LCP Optimization Validation\n');
  console.log('='.repeat(60));

  const results = [];
  let totalTests = 0;
  let passedTests = 0;

  // Group tests by category
  const categorizedTests = VALIDATION_TESTS.reduce((acc, test) => {
    if (!acc[test.category]) acc[test.category] = [];
    acc[test.category].push(test);
    return acc;
  }, {});

  for (const [category, tests] of Object.entries(categorizedTests)) {
    console.log(`\n📋 ${category}:`);
    
    for (const test of tests) {
      totalTests++;
      
      try {
        const result = await test.test();
        const status = result.passed ? '✅' : '❌';
        const statusText = result.passed ? 'PASSED' : 'FAILED';
        
        console.log(`   ${status} ${test.name} - ${statusText}`);
        
        if (!result.passed || process.env.VERBOSE) {
          console.log(`      ${result.details}`);
        }
        
        if (result.passed) passedTests++;
        
        results.push({
          category,
          name: test.name,
          passed: result.passed,
          details: result.details
        });
        
      } catch (error) {
        console.log(`   ❌ ${test.name} - ERROR`);
        console.log(`      ${error.message}`);
        
        results.push({
          category,
          name: test.name,
          passed: false,
          details: `Error: ${error.message}`
        });
      }
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 VALIDATION SUMMARY');
  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed: ${passedTests} (${Math.round((passedTests/totalTests) * 100)}%)`);
  console.log(`Failed: ${totalTests - passedTests}`);

  if (passedTests === totalTests) {
    console.log('\n🎉 All LCP optimizations validated successfully!');
    console.log('Your implementation follows all best practices.');
  } else {
    console.log('\n⚠️  Some validations failed. Review the details above.');
    
    const failedTests = results.filter(r => !r.passed);
    console.log('\n🔧 Failed Tests Summary:');
    failedTests.forEach(test => {
      console.log(`   • ${test.category}: ${test.name}`);
      console.log(`     ${test.details}`);
    });
  }

  // Save detailed results
  const reportPath = path.join(process.cwd(), 'lcp-validation-results.json');
  await fs.writeFile(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    summary: {
      total: totalTests,
      passed: passedTests,
      failed: totalTests - passedTests,
      passRate: Math.round((passedTests/totalTests) * 100)
    },
    results
  }, null, 2));
  
  console.log(`\n📄 Detailed results saved to: ${reportPath}`);

  // Exit with error code if any tests failed
  if (passedTests < totalTests) {
    process.exit(1);
  }

  return results;
}

// Run validation
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
  runValidation().catch(error => {
    console.error('Validation failed:', error);
    process.exit(1);
  });
}

export { runValidation, VALIDATION_TESTS };