'use client';

import { useState, useEffect } from 'react';

/**
 * Performance Dashboard - Real-time performance monitoring for development
 * Shows LCP breakdown, optimization status, and actionable insights
 */

interface PerformanceMetrics {
  lcp?: number;
  fcp?: number;
  cls?: number;
  ttfb?: number;
  inp?: number;
  fid?: number;
}

interface LCPBreakdown {
  ttfb: number;
  loadDelay: number;
  loadTime: number;
  renderDelay: number;
  element?: string;
  url?: string;
}

interface OptimizationStatus {
  criticalCSS: boolean;
  imagePreload: boolean;
  fontOptimization: boolean;
  jsDeferred: boolean;
  serviceWorker: boolean;
}

export function PerformanceDashboard() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({});
  const [lcpBreakdown, setLcpBreakdown] = useState<LCPBreakdown | null>(null);
  const [optimizations, setOptimizations] = useState<OptimizationStatus>({
    criticalCSS: false,
    imagePreload: false,
    fontOptimization: false,
    jsDeferred: false,
    serviceWorker: false
  });
  const [isVisible, setIsVisible] = useState(false);

  // Only show in development
  useEffect(() => {
    setIsVisible(process.env.NODE_ENV === 'development' && 
                 typeof window !== 'undefined' && 
                 window.location.search.includes('perf=true'));
  }, []);

  // Collect Web Vitals metrics
  useEffect(() => {
    if (!isVisible) return;

    const loadWebVitals = async () => {
      try {
        const { onCLS, onFCP, onLCP, onTTFB } = await import('web-vitals');

        onLCP((metric) => {
          setMetrics(prev => ({ ...prev, lcp: metric.value }));
          
          // Analyze LCP breakdown
          const entry = metric.entries[0];
          if (entry) {
            const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
            const ttfb = navigation.responseStart - navigation.requestStart;
            
            let loadTime = 0;
            let loadDelay = 0;
            
            if (entry.url) {
              const resourceEntry = performance.getEntriesByName(entry.url)[0] as PerformanceResourceTiming;
              if (resourceEntry) {
                loadDelay = resourceEntry.requestStart - navigation.requestStart;
                loadTime = resourceEntry.responseEnd - resourceEntry.requestStart;
              }
            }
            
            setLcpBreakdown({
              ttfb: Math.round(ttfb),
              loadDelay: Math.round(loadDelay),
              loadTime: Math.round(loadTime),
              renderDelay: Math.round(entry.startTime - (ttfb + loadDelay + loadTime)),
              element: (entry.element as HTMLElement)?.tagName?.toLowerCase() + 
                       ((entry.element as HTMLElement)?.className ? `.${(entry.element as HTMLElement).className.split(' ')[0]}` : ''),
              url: entry.url
            });
          }
        });

        onFCP(metric => setMetrics(prev => ({ ...prev, fcp: metric.value })));
        onCLS(metric => setMetrics(prev => ({ ...prev, cls: metric.value })));
        onTTFB(metric => setMetrics(prev => ({ ...prev, ttfb: metric.value })));

      } catch (error) {
        console.error('Failed to load web-vitals:', error);
      }
    };

    loadWebVitals();
  }, [isVisible]);

  // Check optimization status
  useEffect(() => {
    if (!isVisible) return;

    const checkOptimizations = () => {
      setOptimizations({
        criticalCSS: !!document.querySelector('style[data-emotion]') || 
                     document.head.innerHTML.includes('CRITICAL_ABOVE_FOLD_CSS'),
        imagePreload: !!document.querySelector('link[rel="preload"][as="image"]'),
        fontOptimization: !!document.querySelector('link[rel="preload"][as="font"]') ||
                          document.documentElement.classList.contains('fonts-ready'),
        jsDeferred: !!document.querySelector('script[defer]') ||
                    document.querySelectorAll('script[src]').length < 5, // Heuristic
        serviceWorker: 'serviceWorker' in navigator && 
                       navigator.serviceWorker.controller !== null
      });
    };

    // Check immediately and after load
    checkOptimizations();
    
    if (document.readyState !== 'complete') {
      window.addEventListener('load', checkOptimizations);
      return () => window.removeEventListener('load', checkOptimizations);
    }
  }, [isVisible]);

  if (!isVisible) return null;

  const getMetricColor = (metric: string, value: number | undefined) => {
    if (!value) return 'text-gray-500';
    
    const thresholds = {
      lcp: { good: 2500, poor: 4000 },
      fcp: { good: 1800, poor: 3000 },
      cls: { good: 0.1, poor: 0.25 },
      ttfb: { good: 800, poor: 1800 }
    };

    const threshold = thresholds[metric as keyof typeof thresholds];
    if (!threshold) return 'text-gray-700';

    if (value <= threshold.good) return 'text-green-600';
    if (value <= threshold.poor) return 'text-yellow-600';
    return 'text-red-600';
  };

  const formatMetric = (metric: string, value: number | undefined) => {
    if (!value) return 'Loading...';
    
    if (metric === 'cls') {
      return value.toFixed(3);
    }
    return `${Math.round(value)}ms`;
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-white border-2 border-gray-200 rounded-lg shadow-lg p-4 max-w-sm text-sm font-mono">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-900">Performance Monitor</h3>
        <button 
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>
      </div>

      {/* Web Vitals */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div>
          <div className="text-xs text-gray-500">LCP</div>
          <div className={`font-bold ${getMetricColor('lcp', metrics.lcp)}`}>
            {formatMetric('lcp', metrics.lcp)}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-500">FCP</div>
          <div className={`font-bold ${getMetricColor('fcp', metrics.fcp)}`}>
            {formatMetric('fcp', metrics.fcp)}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-500">CLS</div>
          <div className={`font-bold ${getMetricColor('cls', metrics.cls)}`}>
            {formatMetric('cls', metrics.cls)}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-500">TTFB</div>
          <div className={`font-bold ${getMetricColor('ttfb', metrics.ttfb)}`}>
            {formatMetric('ttfb', metrics.ttfb)}
          </div>
        </div>
      </div>

      {/* LCP Breakdown */}
      {lcpBreakdown && (
        <div className="mb-4 p-2 bg-gray-50 rounded">
          <div className="text-xs font-bold text-gray-700 mb-1">LCP Breakdown</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span>TTFB:</span>
              <span className={lcpBreakdown.ttfb > 600 ? 'text-red-600' : 'text-green-600'}>
                {lcpBreakdown.ttfb}ms
              </span>
            </div>
            <div className="flex justify-between">
              <span>Load Delay:</span>
              <span className={lcpBreakdown.loadDelay > 500 ? 'text-yellow-600' : 'text-green-600'}>
                {lcpBreakdown.loadDelay}ms
              </span>
            </div>
            <div className="flex justify-between">
              <span>Load Time:</span>
              <span className={lcpBreakdown.loadTime > 1000 ? 'text-red-600' : 'text-green-600'}>
                {lcpBreakdown.loadTime}ms
              </span>
            </div>
            <div className="flex justify-between">
              <span>Render Delay:</span>
              <span className={lcpBreakdown.renderDelay > 100 ? 'text-yellow-600' : 'text-green-600'}>
                {lcpBreakdown.renderDelay}ms
              </span>
            </div>
          </div>
          {lcpBreakdown.element && (
            <div className="text-xs text-gray-600 mt-1">
              Element: {lcpBreakdown.element}
            </div>
          )}
        </div>
      )}

      {/* Optimization Status */}
      <div className="space-y-1">
        <div className="text-xs font-bold text-gray-700 mb-1">Optimizations</div>
        {Object.entries(optimizations).map(([key, enabled]) => (
          <div key={key} className="flex items-center justify-between text-xs">
            <span className="capitalize">
              {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
            </span>
            <span className={enabled ? 'text-green-600' : 'text-red-600'}>
              {enabled ? '✓' : '✗'}
            </span>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="flex space-x-2">
          <button
            onClick={() => {
              performance.mark('perf-dashboard-reload');
              window.location.reload();
            }}
            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
          >
            Reload
          </button>
          <button
            onClick={() => {
              console.group('Performance Data Export');
              console.log('Metrics:', metrics);
              console.log('LCP Breakdown:', lcpBreakdown);
              console.log('Optimizations:', optimizations);
              console.groupEnd();
            }}
            className="text-xs bg-gray-500 text-white px-2 py-1 rounded hover:bg-gray-600"
          >
            Export
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Performance Toggle - Shows/hides the dashboard
 */
export function PerformanceToggle() {
  const [showDashboard, setShowDashboard] = useState(false);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Toggle dashboard with Ctrl+Shift+P
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        setShowDashboard(prev => !prev);
      }
    };

    if (process.env.NODE_ENV === 'development') {
      document.addEventListener('keydown', handleKeyPress);
      return () => document.removeEventListener('keydown', handleKeyPress);
    }
  }, []);

  if (process.env.NODE_ENV !== 'development') return null;

  return (
    <>
      {showDashboard && <PerformanceDashboard />}
      {!showDashboard && (
        <button
          onClick={() => setShowDashboard(true)}
          className="fixed bottom-4 right-4 z-50 bg-blue-500 text-white px-3 py-2 rounded-full shadow-lg hover:bg-blue-600 text-sm font-mono"
          title="Show Performance Dashboard (Ctrl+Shift+P)"
        >
          📊
        </button>
      )}
    </>
  );
}

export default PerformanceDashboard;