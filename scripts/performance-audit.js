#!/usr/bin/env node

/**
 * Performance Audit Script
 * Runs comprehensive Lighthouse audits and validates LCP optimizations
 */

import lighthouse from 'lighthouse';
import chromeLauncher from 'chrome-launcher';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AUDIT_CONFIG = {
  // Test URLs (replace with your actual URLs)
  urls: [
    'http://localhost:3000/pl',
    'http://localhost:3000/pl/konsultacja',
    'http://localhost:3000/pl/cennik'
  ],
  
  // Performance budgets from next.config.ts
  budgets: {
    '/pl': { lcp: 1400, inp: 150, cls: 0.05 },
    '/pl/konsultacja': { lcp: 1800, inp: 150, cls: 0.05 },
    '/pl/cennik': { lcp: 1800, inp: 150, cls: 0.05 }
  },

  // Chrome launch options
  chromeFlags: [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding'
  ],

  // Lighthouse configuration
  lighthouseConfig: {
    extends: 'lighthouse:default',
    settings: {
      onlyAudits: [
        'largest-contentful-paint',
        'first-contentful-paint',
        'cumulative-layout-shift',
        'total-blocking-time',
        'speed-index',
        'interactive',
        'first-meaningful-paint',
        'render-blocking-resources',
        'unused-css-rules',
        'unminified-css',
        'unminified-javascript',
        'unused-javascript',
        'modern-image-formats',
        'uses-responsive-images',
        'efficient-animated-content',
        'preload-lcp-image',
        'uses-rel-preload',
        'uses-rel-preconnect',
        'font-display',
        'resource-summary'
      ],
      throttlingMethod: 'simulate',
      throttling: {
        rttMs: 150,
        throughputKbps: 1600,
        cpuSlowdownMultiplier: 4
      },
      emulatedFormFactor: 'mobile'
    }
  }
};

/**
 * Launches Chrome and runs Lighthouse audit
 */
async function runLighthouseAudit(url) {
  const chrome = await chromeLauncher.launch({
    chromeFlags: AUDIT_CONFIG.chromeFlags
  });

  console.log(`🔍 Auditing: ${url}`);

  try {
    const result = await lighthouse(url, {
      port: chrome.port,
      ...AUDIT_CONFIG.lighthouseConfig.settings
    }, AUDIT_CONFIG.lighthouseConfig);

    await chrome.kill();
    return result;
  } catch (error) {
    await chrome.kill();
    throw error;
  }
}

/**
 * Analyzes LCP-specific metrics and optimizations
 */
function analyzeLCPOptimizations(auditResult) {
  const audits = auditResult.audits;
  const lcp = audits['largest-contentful-paint'];
  const preloadLcp = audits['preload-lcp-image'];
  const renderBlocking = audits['render-blocking-resources'];
  const unusedCss = audits['unused-css-rules'];
  const modernImages = audits['modern-image-formats'];
  const responsiveImages = audits['uses-responsive-images'];

  const analysis = {
    lcpValue: Math.round(lcp.numericValue || 0),
    lcpScore: Math.round((lcp.score || 0) * 100),
    lcpElement: lcp.details?.items?.[0]?.node?.snippet || 'Unknown',
    
    optimizations: {
      preloadLcp: {
        passed: preloadLcp?.score === 1,
        savings: Math.round(preloadLcp?.numericValue || 0),
        details: preloadLcp?.details?.items || []
      },
      
      renderBlocking: {
        passed: renderBlocking?.score === 1,
        savings: Math.round(renderBlocking?.numericValue || 0),
        blockedResources: renderBlocking?.details?.items?.length || 0
      },
      
      unusedCss: {
        passed: unusedCss?.score >= 0.9,
        savings: Math.round((unusedCss?.numericValue || 0) / 1000), // Convert to KB
        unusedRules: unusedCss?.details?.items?.length || 0
      },
      
      modernImages: {
        passed: modernImages?.score === 1,
        savings: Math.round((modernImages?.numericValue || 0) / 1000), // Convert to KB
        unoptimizedImages: modernImages?.details?.items?.length || 0
      },
      
      responsiveImages: {
        passed: responsiveImages?.score === 1,
        savings: Math.round((responsiveImages?.numericValue || 0) / 1000), // Convert to KB
        oversizedImages: responsiveImages?.details?.items?.length || 0
      }
    }
  };

  return analysis;
}

/**
 * Checks if performance budgets are met
 */
function checkPerformanceBudgets(url, auditResult) {
  const urlPath = new URL(url).pathname;
  const budget = AUDIT_CONFIG.budgets[urlPath];
  
  if (!budget) {
    return { checked: false, reason: 'No budget configured' };
  }

  const metrics = {
    lcp: auditResult.audits['largest-contentful-paint']?.numericValue || 0,
    cls: auditResult.audits['cumulative-layout-shift']?.numericValue || 0,
    // Note: INP is not available in Lighthouse, using TBT as proxy
    tbt: auditResult.audits['total-blocking-time']?.numericValue || 0
  };

  const results = {
    lcp: {
      actual: Math.round(metrics.lcp),
      budget: budget.lcp,
      passed: metrics.lcp <= budget.lcp
    },
    cls: {
      actual: parseFloat(metrics.cls.toFixed(3)),
      budget: budget.cls,
      passed: metrics.cls <= budget.cls
    },
    tbt: {
      actual: Math.round(metrics.tbt),
      budget: budget.inp, // Using as proxy
      passed: metrics.tbt <= budget.inp
    }
  };

  const overallPassed = Object.values(results).every(r => r.passed);

  return { checked: true, overallPassed, metrics: results };
}

/**
 * Generates optimization recommendations
 */
function generateRecommendations(analysis) {
  const recommendations = [];

  if (analysis.lcpValue > 2500) {
    recommendations.push({
      priority: 'HIGH',
      category: 'LCP',
      issue: `LCP is ${analysis.lcpValue}ms (target: <2500ms)`,
      action: 'Focus on the largest contentful paint element optimization'
    });
  }

  if (!analysis.optimizations.preloadLcp.passed && analysis.optimizations.preloadLcp.savings > 100) {
    recommendations.push({
      priority: 'HIGH',
      category: 'Resource Loading',
      issue: `Missing LCP image preload (${analysis.optimizations.preloadLcp.savings}ms savings)`,
      action: 'Add rel="preload" for the LCP image with fetchpriority="high"'
    });
  }

  if (!analysis.optimizations.renderBlocking.passed) {
    recommendations.push({
      priority: 'MEDIUM',
      category: 'CSS',
      issue: `${analysis.optimizations.renderBlocking.blockedResources} render-blocking resources`,
      action: 'Inline critical CSS and defer non-critical stylesheets'
    });
  }

  if (analysis.optimizations.modernImages.unoptimizedImages > 0) {
    recommendations.push({
      priority: 'MEDIUM',
      category: 'Images',
      issue: `${analysis.optimizations.modernImages.unoptimizedImages} images not in modern format`,
      action: 'Convert images to AVIF/WebP format'
    });
  }

  if (analysis.optimizations.unusedCss.savings > 50) {
    recommendations.push({
      priority: 'LOW',
      category: 'CSS',
      issue: `${analysis.optimizations.unusedCss.savings}KB of unused CSS`,
      action: 'Remove unused CSS rules or split into route-specific chunks'
    });
  }

  return recommendations;
}

/**
 * Main audit function
 */
async function runAudit() {
  console.log('🚀 Starting Performance Audit...\n');
  
  const results = [];
  const timestamp = new Date().toISOString();

  for (const url of AUDIT_CONFIG.urls) {
    try {
      const auditResult = await runLighthouseAudit(url);
      const lcpAnalysis = analyzeLCPOptimizations(auditResult);
      const budgetCheck = checkPerformanceBudgets(url, auditResult);
      const recommendations = generateRecommendations(lcpAnalysis);

      const result = {
        url,
        timestamp,
        lcp: lcpAnalysis,
        budget: budgetCheck,
        recommendations,
        rawScores: {
          performance: Math.round((auditResult.categories.performance?.score || 0) * 100),
          accessibility: Math.round((auditResult.categories.accessibility?.score || 0) * 100),
          seo: Math.round((auditResult.categories.seo?.score || 0) * 100),
          bestPractices: Math.round((auditResult.categories['best-practices']?.score || 0) * 100)
        }
      };

      results.push(result);

      // Console output
      console.log(`📊 Results for ${url}:`);
      console.log(`   LCP: ${lcpAnalysis.lcpValue}ms (Score: ${lcpAnalysis.lcpScore}/100)`);
      console.log(`   Performance Score: ${result.rawScores.performance}/100`);
      console.log(`   Budget: ${budgetCheck.checked ? (budgetCheck.overallPassed ? '✅ PASSED' : '❌ FAILED') : '⚠️  NOT CHECKED'}`);
      
      if (recommendations.length > 0) {
        console.log(`   🔧 ${recommendations.length} optimization opportunities found`);
      }
      console.log('');

    } catch (error) {
      console.error(`❌ Failed to audit ${url}:`, error.message);
    }
  }

  // Save detailed results
  const reportPath = path.join(process.cwd(), 'performance-audit-results.json');
  await fs.writeFile(reportPath, JSON.stringify(results, null, 2));
  console.log(`📄 Detailed results saved to: ${reportPath}`);

  // Generate summary report
  generateSummaryReport(results);

  return results;
}

/**
 * Generates a summary report
 */
function generateSummaryReport(results) {
  console.log('\n🎯 PERFORMANCE AUDIT SUMMARY\n');
  console.log('='.repeat(50));
  
  const totalUrls = results.length;
  const passedBudgets = results.filter(r => r.budget.overallPassed).length;
  const avgLcp = Math.round(results.reduce((sum, r) => sum + r.lcp.lcpValue, 0) / totalUrls);
  const avgPerformanceScore = Math.round(results.reduce((sum, r) => sum + r.rawScores.performance, 0) / totalUrls);

  console.log(`URLs Tested: ${totalUrls}`);
  console.log(`Budget Pass Rate: ${passedBudgets}/${totalUrls} (${Math.round((passedBudgets/totalUrls) * 100)}%)`);
  console.log(`Average LCP: ${avgLcp}ms`);
  console.log(`Average Performance Score: ${avgPerformanceScore}/100`);

  console.log('\nPER-URL BREAKDOWN:');
  results.forEach(result => {
    const url = new URL(result.url).pathname;
    const status = result.budget.overallPassed ? '✅' : '❌';
    const priority = result.recommendations.filter(r => r.priority === 'HIGH').length;
    
    console.log(`  ${status} ${url} - LCP: ${result.lcp.lcpValue}ms, Score: ${result.rawScores.performance}/100${priority > 0 ? ` (${priority} high-priority fixes)` : ''}`);
  });

  // High-priority recommendations summary
  const allHighPriorityRecs = results.flatMap(r => r.recommendations.filter(rec => rec.priority === 'HIGH'));
  if (allHighPriorityRecs.length > 0) {
    console.log('\n🚨 HIGH-PRIORITY OPTIMIZATIONS:');
    allHighPriorityRecs.forEach((rec, i) => {
      console.log(`  ${i + 1}. ${rec.issue}`);
      console.log(`     → ${rec.action}`);
    });
  }

  console.log('\n' + '='.repeat(50));
}

// Run the audit
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
  runAudit().catch(error => {
    console.error('Audit failed:', error);
    process.exit(1);
  });
}

export { runAudit, analyzeLCPOptimizations };