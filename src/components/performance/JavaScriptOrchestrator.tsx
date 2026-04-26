'use client';

import { useEffect, useState, useRef } from 'react';

/**
 * JavaScript Loading Orchestrator - Manages deferred JS loading for LCP optimization
 * Implements priority-based loading, interaction deferral, and bundle splitting
 */

interface ScriptConfig {
  src: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  loadTrigger: 'immediate' | 'idle' | 'interaction' | 'timer' | 'intersection';
  delay?: number;
  preload?: boolean;
  module?: boolean;
  async?: boolean;
  defer?: boolean;
  required?: boolean;
}

const DEFERRED_SCRIPTS: ScriptConfig[] = [
  // Analytics - load after interaction or idle
  {
    src: '/js/analytics.js',
    priority: 'low',
    loadTrigger: 'idle',
    delay: 2000,
    preload: false,
    required: false
  },
  // Interactive widgets - load after user interaction
  {
    src: '/js/widgets.js', 
    priority: 'medium',
    loadTrigger: 'interaction',
    preload: true,
    required: false
  },
  // Admin tools - only load on admin routes
  {
    src: '/js/admin.js',
    priority: 'low', 
    loadTrigger: 'timer',
    delay: 5000,
    preload: false,
    required: false
  },
  // Chat widget - load after page interaction
  {
    src: '/js/chat.js',
    priority: 'low',
    loadTrigger: 'timer',
    delay: 3000,
    preload: false,
    required: false
  }
];

interface JavaScriptOrchestratorProps {
  scripts?: ScriptConfig[];
  enablePreloading?: boolean;
  maxConcurrentLoads?: number;
}

export function JavaScriptOrchestrator({
  scripts = DEFERRED_SCRIPTS,
  enablePreloading = true,
  maxConcurrentLoads = 3
}: JavaScriptOrchestratorProps) {
  const [loadedScripts, setLoadedScripts] = useState<Set<string>>(new Set());
  const [queuedScripts, setQueuedScripts] = useState<ScriptConfig[]>(scripts);
  const loadingScripts = useRef<Set<string>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Preload script resources
  useEffect(() => {
    if (!enablePreloading) return;

    const preloadScripts = scripts.filter(script => script.preload);
    
    preloadScripts.forEach(script => {
      if (document.querySelector(`link[rel="preload"][href="${script.src}"]`)) return;
      
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'script';
      link.href = script.src;
      link.fetchPriority = script.priority === 'critical' ? 'high' : 'low';
      
      document.head.appendChild(link);
    });
  }, [scripts, enablePreloading]);

  // Load script with error handling and performance monitoring
  const loadScript = async (config: ScriptConfig): Promise<void> => {
    if (loadedScripts.has(config.src) || loadingScripts.current.has(config.src)) {
      return;
    }

    loadingScripts.current.add(config.src);
    const startTime = performance.now();

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      
      script.src = config.src;
      script.async = config.async ?? true;
      script.defer = config.defer ?? false;
      
      if (config.module) {
        script.type = 'module';
      }

      script.onload = () => {
        const loadTime = performance.now() - startTime;
        
        setLoadedScripts(prev => new Set(prev).add(config.src));
        loadingScripts.current.delete(config.src);
        
        // Performance monitoring
        if (process.env.NODE_ENV === 'development') {
          console.log(`Script loaded: ${config.src} (${loadTime.toFixed(2)}ms)`);
        }

        // Send to analytics
        if (typeof window !== 'undefined' && (window as any).gtag) {
          (window as any).gtag('event', 'script_load', {
            event_category: 'Performance',
            event_label: config.src,
            value: Math.round(loadTime)
          });
        }

        resolve();
      };

      script.onerror = () => {
        loadingScripts.current.delete(config.src);
        // Optional deferred scripts should never crash runtime.
        if (config.required) {
          console.error(`Failed to load required script: ${config.src}`);
          reject(new Error(`Failed to load required script: ${config.src}`));
          return;
        }

        console.warn(`Optional script not found, skipping: ${config.src}`);
        setLoadedScripts(prev => new Set(prev).add(config.src));
        resolve();
      };

      document.head.appendChild(script);
    });
  };

  // Load scripts based on trigger conditions
  useEffect(() => {
    const scriptsToLoad = queuedScripts.filter(script => !loadedScripts.has(script.src));
    
    scriptsToLoad.forEach(script => {
      switch (script.loadTrigger) {
        case 'immediate':
          void loadScript(script).catch(() => undefined);
          break;

        case 'idle':
          if ('requestIdleCallback' in window) {
            requestIdleCallback(() => {
              void loadScript(script).catch(() => undefined);
            }, { 
              timeout: script.delay || 2000 
            });
          } else {
            setTimeout(() => {
              void loadScript(script).catch(() => undefined);
            }, script.delay || 100);
          }
          break;

        case 'timer':
          setTimeout(() => {
            void loadScript(script).catch(() => undefined);
          }, script.delay || 1000);
          break;

        case 'interaction':
          const interactionEvents = ['mousedown', 'touchstart', 'keydown', 'wheel', 'scroll'];
          const handleInteraction = () => {
            void loadScript(script).catch(() => undefined);
            interactionEvents.forEach(event => {
              document.removeEventListener(event, handleInteraction);
            });
          };

          interactionEvents.forEach(event => {
            document.addEventListener(event, handleInteraction, { 
              once: true, 
              passive: true 
            });
          });

          // Fallback timer
          setTimeout(handleInteraction, script.delay || 5000);
          break;

        case 'intersection':
          // Load when specific elements come into view
          if (!observerRef.current) {
            observerRef.current = new IntersectionObserver((entries) => {
              entries.forEach(entry => {
                if (entry.isIntersecting) {
                  void loadScript(script).catch(() => undefined);
                }
              });
            }, { 
              rootMargin: '50px',
              threshold: 0.1 
            });
          }

          // Observe footer or below-fold content
          const footer = document.querySelector('footer');
          if (footer && observerRef.current) {
            observerRef.current.observe(footer);
          }
          break;
      }
    });

    // Cleanup intersection observer
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [queuedScripts, loadedScripts]);

  // Concurrent loading management
  useEffect(() => {
    const currentlyLoading = loadingScripts.current.size;
    
    if (currentlyLoading >= maxConcurrentLoads) {
      // Throttle loading to prevent bandwidth competition
      return;
    }

    // Load next priority scripts
    const pendingScripts = queuedScripts
      .filter(script => 
        !loadedScripts.has(script.src) && 
        !loadingScripts.current.has(script.src)
      )
      .sort((a, b) => {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      })
      .slice(0, maxConcurrentLoads - currentlyLoading);

    pendingScripts.forEach(script => {
      if (script.loadTrigger === 'immediate') {
        void loadScript(script).catch(() => undefined);
      }
    });
  }, [loadedScripts, queuedScripts, maxConcurrentLoads]);

  return null; // This component doesn't render anything
}

/**
 * Resource Hints Component - Manages DNS prefetch and preconnect
 */
export function ResourceHintsOptimizer() {
  useEffect(() => {
    const resourceHints = [
      // Analytics domains
      { type: 'preconnect', href: 'https://www.google-analytics.com' },
      { type: 'dns-prefetch', href: '//www.googletagmanager.com' },
      
      // CDN domains
      { type: 'preconnect', href: 'https://cdn.artmedicalcenter.com' },
      { type: 'dns-prefetch', href: '//pub-565505291ace4bbfb86082c8367bf66c.r2.dev' },
      
      // Third-party services (load after critical resources)
      { type: 'dns-prefetch', href: '//vercel.live' },
      { type: 'dns-prefetch', href: '//vitals.vercel-insights.com' }
    ];

    // Add resource hints with throttling
    resourceHints.forEach((hint, index) => {
      setTimeout(() => {
        const existing = document.querySelector(`link[rel="${hint.type}"][href="${hint.href}"]`);
        if (existing) return;

        const link = document.createElement('link');
        link.rel = hint.type;
        link.href = hint.href;
        
        if (hint.type === 'preconnect') {
          link.crossOrigin = 'anonymous';
        }
        
        document.head.appendChild(link);
      }, index * 50); // Stagger to prevent resource contention
    });
  }, []);

  return null;
}

/**
 * Critical JavaScript Detector - Identifies and prioritizes critical JS
 */
export function CriticalJavaScriptDetector() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    // Analyze JavaScript execution timing
    const analyzeJSPerformance = () => {
      const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (!navigationEntry) return;

      const jsExecutionStart = navigationEntry.domContentLoadedEventStart;
      const jsExecutionEnd = navigationEntry.loadEventStart;
      const jsExecutionTime = jsExecutionEnd - jsExecutionStart;

      console.group('JavaScript Performance Analysis');
      console.log(`JS execution time: ${jsExecutionTime.toFixed(2)}ms`);
      console.log(`DOM Content Loaded: ${jsExecutionStart.toFixed(2)}ms`);
      console.log(`Load Event: ${jsExecutionEnd.toFixed(2)}ms`);

      // Check for long tasks
      if ('PerformanceObserver' in window) {
        const longTaskObserver = new PerformanceObserver((list) => {
          const longTasks = list.getEntries();
          if (longTasks.length > 0) {
            console.warn(`Found ${longTasks.length} long tasks that may delay LCP`);
            longTasks.forEach(task => {
              console.log(`Long task: ${task.duration.toFixed(2)}ms at ${task.startTime.toFixed(2)}ms`);
            });
          }
        });

        try {
          longTaskObserver.observe({ entryTypes: ['longtask'] });
          
          // Stop observing after 10 seconds
          setTimeout(() => longTaskObserver.disconnect(), 10000);
        } catch (e) {
          console.log('Long task observation not supported');
        }
      }

      console.groupEnd();
    };

    // Run analysis after page load
    if (document.readyState === 'complete') {
      setTimeout(analyzeJSPerformance, 1000);
    } else {
      window.addEventListener('load', () => {
        setTimeout(analyzeJSPerformance, 1000);
      });
    }
  }, []);

  return null;
}

export default JavaScriptOrchestrator;