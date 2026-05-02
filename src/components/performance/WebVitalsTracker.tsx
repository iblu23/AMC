'use client';

import { useEffect, useRef } from 'react';

/**
 * Web Vitals Tracker - Comprehensive LCP, INP, CLS monitoring
 * Implements real-time performance tracking with detailed LCP breakdown
 */

interface WebVitalMetric {
  name: string;
  value: number;
  id: string;
  delta: number;
  navigationType?: string;
  rating?: 'good' | 'needs-improvement' | 'poor';
}

interface LCPBreakdown {
  ttfb: number;
  loadDelay: number;
  loadTime: number;
  renderDelay: number;
  lcpValue: number;
  element?: Element | null;
  url?: string;
  size?: number;
}

interface PerformanceConfig {
  enableAnalytics?: boolean;
  enableConsoleLogging?: boolean;
  enableBeacons?: boolean;
  sampleRate?: number;
}

const DEFAULT_CONFIG: PerformanceConfig = {
  enableAnalytics: true,
  enableConsoleLogging: process.env.NODE_ENV === 'development',
  enableBeacons: true,
  sampleRate: 1.0 // 100% sampling for now, can be reduced in production
};

/**
 * Gets performance rating based on thresholds
 */
function getPerformanceRating(metric: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  const thresholds = {
    LCP: { good: 2500, poor: 4000 },
    FID: { good: 100, poor: 300 },
    CLS: { good: 0.1, poor: 0.25 },
    FCP: { good: 1800, poor: 3000 },
    TTFB: { good: 800, poor: 1800 },
    INP: { good: 200, poor: 500 }
  };

  const threshold = thresholds[metric as keyof typeof thresholds];
  if (!threshold) return 'good';

  if (value <= threshold.good) return 'good';
  if (value <= threshold.poor) return 'needs-improvement';
  return 'poor';
}

/**
 * Analyzes LCP breakdown for optimization insights
 */
function analyzeLCPBreakdown(lcpEntry: PerformanceEntry & { url?: string; element?: Element | null; size?: number }): LCPBreakdown {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
  
  if (!navigation || !lcpEntry) {
    return {
      ttfb: 0,
      loadDelay: 0,
      loadTime: 0,
      renderDelay: 0,
      lcpValue: lcpEntry?.startTime || 0
    };
  }

  const ttfb = navigation.responseStart - navigation.requestStart;
  const lcpResourceEntry = lcpEntry.url ? 
    performance.getEntriesByName(lcpEntry.url)[0] as PerformanceResourceTiming : 
    null;

  let loadDelay = 0;
  let loadTime = 0;
  let renderDelay = 0;

  if (lcpResourceEntry) {
    // Time from navigation start to resource request start
    loadDelay = lcpResourceEntry.requestStart - navigation.requestStart;
    // Time to load the resource
    loadTime = lcpResourceEntry.responseEnd - lcpResourceEntry.requestStart;
    // Time from resource load to LCP
    renderDelay = lcpEntry.startTime - lcpResourceEntry.responseEnd;
  } else {
    // For text-based LCP elements
    renderDelay = lcpEntry.startTime - navigation.domContentLoadedEventStart;
  }

  return {
    ttfb: Math.round(ttfb),
    loadDelay: Math.round(loadDelay),
    loadTime: Math.round(loadTime),
    renderDelay: Math.round(renderDelay),
    lcpValue: Math.round(lcpEntry.startTime),
    element: lcpEntry.element,
    url: lcpEntry.url,
    size: lcpEntry.size
  };
}

/**
 * Sends performance data to analytics
 */
function sendToAnalytics(metric: WebVitalMetric, config: PerformanceConfig) {
  if (!config.enableAnalytics) return;

  // Random sampling
  if (Math.random() > (config.sampleRate || 1.0)) return;

  // Google Analytics 4
  if (typeof window !== 'undefined' && (window as unknown as Record<string, unknown>).gtag) {
    ((window as unknown as Record<string, Function>).gtag)('event', metric.name.toLowerCase(), {
      event_category: 'Web Vitals',
      event_label: metric.id,
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      custom_parameter_rating: metric.rating,
      custom_parameter_navigation_type: metric.navigationType,
      non_interaction: true
    });
  }

  // Custom analytics endpoint (if available)
  if (config.enableBeacons && 'navigator' in window && 'sendBeacon' in navigator) {
    const data = JSON.stringify({
      metric: metric.name,
      value: metric.value,
      id: metric.id,
      rating: metric.rating,
      timestamp: Date.now(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      connection: (navigator as unknown as Record<string, Record<string, string> | undefined>).connection?.effectiveType || 'unknown'
    });

    try {
      navigator.sendBeacon('/api/performance-metrics', data);
    } catch (e) {
      console.warn('Failed to send performance beacon:', e);
    }
  }
}

/**
 * Main Web Vitals Tracker Component
 */
export function WebVitalsTracker(config: PerformanceConfig = {}) {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const metricsReported = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Dynamic import to avoid blocking critical path
    const loadWebVitals = async () => {
      try {
        const { onCLS, onFCP, onINP, onLCP, onTTFB } = await import('web-vitals');

        // Enhanced LCP tracking with breakdown
        onLCP((metric) => {
          if (metricsReported.current.has('LCP')) return;
          metricsReported.current.add('LCP');

          const enhancedMetric: WebVitalMetric = {
            ...metric,
            rating: getPerformanceRating('LCP', metric.value),
            navigationType: (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type || 'navigate'
          };

          const breakdown = analyzeLCPBreakdown(metric.entries[0]);

          if (finalConfig.enableConsoleLogging) {
            console.group('🎯 LCP Analysis');
            console.log(`LCP Value: ${enhancedMetric.value.toFixed(2)}ms (${enhancedMetric.rating})`);
            console.log('Breakdown:');
            console.table({
              'TTFB': `${breakdown.ttfb}ms`,
              'Resource Load Delay': `${breakdown.loadDelay}ms`,
              'Resource Load Time': `${breakdown.loadTime}ms`,
              'Render Delay': `${breakdown.renderDelay}ms`
            });
            
            if (breakdown.element) {
              console.log('LCP Element:', breakdown.element);
              console.log('Element details:', {
                tagName: breakdown.element.tagName,
                className: (breakdown.element as HTMLElement).className,
                id: (breakdown.element as HTMLElement).id,
                src: (breakdown.element as HTMLImageElement).src
              });
            }
            
            // Optimization suggestions
            console.log('🚀 Optimization Opportunities:');
            if (breakdown.ttfb > 600) {
              console.warn('• High TTFB - consider server optimization or CDN');
            }
            if (breakdown.loadDelay > 500) {
              console.warn('• High load delay - consider preloading LCP resource');
            }
            if (breakdown.loadTime > 1000) {
              console.warn('• Slow resource load - optimize image compression/format');
            }
            if (breakdown.renderDelay > 100) {
              console.warn('• High render delay - check for blocking JavaScript');
            }
            console.groupEnd();
          }

          sendToAnalytics(enhancedMetric, finalConfig);
        });

        // CLS tracking with attribution
        onCLS((metric) => {
          if (metricsReported.current.has('CLS')) return;
          metricsReported.current.add('CLS');

          const enhancedMetric: WebVitalMetric = {
            ...metric,
            rating: getPerformanceRating('CLS', metric.value)
          };

          if (finalConfig.enableConsoleLogging) {
            console.group('📐 CLS Analysis');
            console.log(`CLS Value: ${enhancedMetric.value.toFixed(3)} (${enhancedMetric.rating})`);
            
            if (metric.entries.length > 0) {
              console.log('Layout shifts detected:');
              metric.entries.forEach((entry, index: number) => {
                console.log(`Shift ${index + 1}:`, {
                  value: entry.value.toFixed(3),
                  startTime: `${entry.startTime.toFixed(2)}ms`,
                  sources: entry.sources?.map((source) => ({
                    element: source.node,
                    currentRect: source.currentRect,
                    previousRect: source.previousRect
                  }))
                });
              });
            }
            console.groupEnd();
          }

          sendToAnalytics(enhancedMetric, finalConfig);
        });

        // FCP tracking
        onFCP((metric) => {
          if (metricsReported.current.has('FCP')) return;
          metricsReported.current.add('FCP');

          const enhancedMetric: WebVitalMetric = {
            ...metric,
            rating: getPerformanceRating('FCP', metric.value)
          };

          if (finalConfig.enableConsoleLogging) {
            console.log(`🎨 FCP: ${enhancedMetric.value.toFixed(2)}ms (${enhancedMetric.rating})`);
          }

          sendToAnalytics(enhancedMetric, finalConfig);
        });

        // TTFB tracking
        onTTFB((metric) => {
          if (metricsReported.current.has('TTFB')) return;
          metricsReported.current.add('TTFB');

          const enhancedMetric: WebVitalMetric = {
            ...metric,
            rating: getPerformanceRating('TTFB', metric.value)
          };

          if (finalConfig.enableConsoleLogging) {
            console.log(`⚡ TTFB: ${enhancedMetric.value.toFixed(2)}ms (${enhancedMetric.rating})`);
          }

          sendToAnalytics(enhancedMetric, finalConfig);
        });

        // INP tracking
        onINP((metric) => {
          if (metricsReported.current.has('INP')) return;
          metricsReported.current.add('INP');

          const enhancedMetric: WebVitalMetric = {
            ...metric,
            rating: getPerformanceRating('INP', metric.value)
          };

          if (finalConfig.enableConsoleLogging) {
            console.log(`🖱️ INP: ${enhancedMetric.value.toFixed(2)}ms (${enhancedMetric.rating})`);
          }

          sendToAnalytics(enhancedMetric, finalConfig);
        });

      } catch (error) {
        console.warn('Failed to load web-vitals library:', error);
      }
    };

    // Load web-vitals with a slight delay to not block initial render
    const timeoutId = setTimeout(loadWebVitals, 100);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [finalConfig]);

  return null; // This component doesn't render anything
}

/**
 * Performance Budget Monitor - Alerts when budgets are exceeded
 */
export function PerformanceBudgetMonitor() {
  useEffect(() => {
    const budgets = {
      LCP: 2500,    // Target LCP < 2.5s
      FCP: 1800,    // Target FCP < 1.8s 
      CLS: 0.1,     // Target CLS < 0.1
      TTFB: 600,    // Target TTFB < 600ms
      INP: 200      // Target INP < 200ms
    };

    const checkBudgets = async () => {
      try {
        const { onLCP, onFCP, onCLS, onTTFB } = await import('web-vitals');

        const results: Record<string, { value: number; budget: number; passed: boolean }> = {};

        await Promise.all([
          new Promise<void>(resolve => {
            onLCP(metric => {
              results.LCP = {
                value: metric.value,
                budget: budgets.LCP,
                passed: metric.value <= budgets.LCP
              };
              resolve();
            });
          }),
          new Promise<void>(resolve => {
            onFCP(metric => {
              results.FCP = {
                value: metric.value,
                budget: budgets.FCP,
                passed: metric.value <= budgets.FCP
              };
              resolve();
            });
          }),
          new Promise<void>(resolve => {
            onCLS(metric => {
              results.CLS = {
                value: metric.value,
                budget: budgets.CLS,
                passed: metric.value <= budgets.CLS
              };
              resolve();
            });
          }),
          new Promise<void>(resolve => {
            onTTFB(metric => {
              results.TTFB = {
                value: metric.value,
                budget: budgets.TTFB,
                passed: metric.value <= budgets.TTFB
              };
              resolve();
            });
          })
        ]);

        // Report budget results
        const failed = Object.entries(results).filter(([_, result]) => !result.passed);
        
        if (failed.length > 0 && process.env.NODE_ENV === 'development') {
          console.group('💰 Performance Budget Results');
          console.table(results);
          console.warn(`${failed.length} metrics exceeded budget:`, failed.map(([name]) => name));
          console.groupEnd();
        }

        // Send budget results to analytics
        if (typeof window !== 'undefined' && (window as unknown as Record<string, unknown>).gtag) {
          ((window as unknown as Record<string, Function>).gtag)('event', 'performance_budget', {
            event_category: 'Performance',
            passed_count: Object.values(results).filter(r => r.passed).length,
            failed_count: failed.length,
            failed_metrics: failed.map(([name]) => name).join(',')
          });
        }

      } catch (error) {
        console.warn('Performance budget monitoring failed:', error);
      }
    };

    // Check budgets after page load
    if (document.readyState === 'complete') {
      setTimeout(checkBudgets, 2000);
    } else {
      window.addEventListener('load', () => {
        setTimeout(checkBudgets, 2000);
      });
    }
  }, []);

  return null;
}

export default WebVitalsTracker;