// Development utilities for better error identification and debugging

export interface DevToolsConfig {
    enableReactDevTools: boolean;
    enableComponentHighlighting: boolean;
    enablePerformanceMonitoring: boolean;
    enableErrorOverlay: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
}

class DevToolsManager {
    private config: DevToolsConfig;
    private observers: MutationObserver[] = [];
    private performanceObservers: PerformanceObserver[] = [];
    private performanceEntries: PerformanceEntry[] = [];

    constructor(config: Partial<DevToolsConfig> = {}) {
        this.config = {
            enableReactDevTools: true,
            enableComponentHighlighting: false,
            enablePerformanceMonitoring: true,
            enableErrorOverlay: true,
            logLevel: 'debug',
            ...config,
        };

        this.init();
    }

    private init() {
        if (import.meta.env.DEV) {
            this.setupReactDevTools();
            this.setupErrorHandling();
            this.setupPerformanceMonitoring();
            this.setupComponentHighlighting();
            this.setupKeyboardShortcuts();
        }
    }

    private setupReactDevTools() {
        if (!this.config.enableReactDevTools) return;

        // Enhanced React DevTools setup (runtime import to avoid Rollup resolution in prod)
        // eslint-disable-next-line no-new-func
        const importDevTools = new Function('specifier', 'return import(specifier)');
        importDevTools('react-devtools')
            .then((devtools: any) => {
                if (devtools.default?.connect) {
                    devtools.default.connect();
                    console.log('🔧 React DevTools connected');
                }
            })
            .catch(() => {
                // react-devtools not available in production — expected
            });

        // Add React component names to DOM for easier debugging
        if (this.config.enableComponentHighlighting) {
            this.addComponentNamesToDOM();
        }
    }

    private setupErrorHandling() {
        if (!this.config.enableErrorOverlay) return;

        // Enhanced error overlay
        window.addEventListener('error', (event) => {
            this.logError('JavaScript Error', {
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error,
            });
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.logError('Unhandled Promise Rejection', {
                reason: event.reason,
                promise: event.promise,
            });
        });

        // Console error interception
        const originalError = console.error;
        console.error = (...args: any[]) => {
            this.logError('Console Error', { args });
            originalError.apply(console, args);
        };
    }

    private setupPerformanceMonitoring() {
        if (!this.config.enablePerformanceMonitoring) return;

        // Monitor component render performance
        const perfObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                if (entry.entryType === 'measure' && entry.name.includes('react-')) {
                    this.performanceEntries.push(entry);

                    if (entry.duration > 16) {
                        // More than one frame
                        console.warn(
                            `⚠️ Slow render detected: ${entry.name} took ${entry.duration.toFixed(2)}ms`
                        );
                    }
                }
            }
        });

        perfObserver.observe({ entryTypes: ['measure', 'navigation', 'paint'] });
        this.performanceObservers.push(perfObserver);

        // Log performance metrics
        setTimeout(() => {
            this.logPerformanceMetrics();
        }, 2000);
    }

    private setupComponentHighlighting() {
        if (!this.config.enableComponentHighlighting) return;

        // Add hover effects to React components
        document.addEventListener('mouseover', (event) => {
            const target = event.target as HTMLElement;
            const reactElement = this.findReactElement(target);

            if (reactElement) {
                this.highlightElement(reactElement);
            }
        });
    }

    private setupKeyboardShortcuts() {
        document.addEventListener('keydown', (event) => {
            // Ctrl+Shift+D: Toggle dev tools
            if (event.ctrlKey && event.shiftKey && event.key === 'D') {
                event.preventDefault();
                this.toggleDevTools();
            }

            // Ctrl+Shift+E: Show error log
            if (event.ctrlKey && event.shiftKey && event.key === 'E') {
                event.preventDefault();
                this.showErrorLog();
            }

            // Ctrl+Shift+P: Show performance metrics
            if (event.ctrlKey && event.shiftKey && event.key === 'P') {
                event.preventDefault();
                this.showPerformanceMetrics();
            }
        });
    }

    private addComponentNamesToDOM() {
        // Add data attributes to React components for identification
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.addReactComponentName(node as Element);
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
        });

        this.observers.push(observer);
    }

    private addReactComponentName(element: Element) {
        // Try to identify React components and add data attributes
        const reactInstance =
            (element as any)._reactInternalInstance || (element as any).__reactInternalInstance;

        if (reactInstance) {
            const componentName = reactInstance.type?.name || 'Unknown';
            element.setAttribute('data-react-component', componentName);
        }
    }

    private findReactElement(element: HTMLElement): HTMLElement | null {
        let current = element;
        while (current && current !== document.body) {
            if (current.hasAttribute('data-react-component')) {
                return current;
            }
            current = current.parentElement as HTMLElement;
        }
        return null;
    }

    private highlightElement(element: HTMLElement) {
        // Add temporary highlight style
        const originalOutline = element.style.outline;
        element.style.outline = '2px solid #ff6b6b';

        setTimeout(() => {
            element.style.outline = originalOutline;
        }, 1000);
    }

    private logError(type: string, details: Record<string, any>) {
        const errorData = {
            type,
            timestamp: new Date().toISOString(),
            url: window.location.href,
            ...details,
        };

        console.group(`🔴 ${type}`);
        console.table(errorData);
        console.groupEnd();

        // Store in session storage for debugging
        const errors = JSON.parse(sessionStorage.getItem('dev-errors') || '[]');
        errors.push(errorData);
        sessionStorage.setItem('dev-errors', JSON.stringify(errors.slice(-50))); // Keep last 50 errors
    }

    private logPerformanceMetrics() {
        const navigation = performance.getEntriesByType(
            'navigation'
        )[0] as PerformanceNavigationTiming;
        const paint = performance.getEntriesByType('paint');

        const metrics = {
            'DOM Content Loaded':
                navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
            'Load Complete': navigation.loadEventEnd - navigation.loadEventStart,
            'First Paint': paint.find((p) => p.name === 'first-paint')?.startTime,
            'First Contentful Paint': paint.find((p) => p.name === 'first-contentful-paint')
                ?.startTime,
            'Time to Interactive': this.getTimeToInteractive(),
        };

        console.group('⚡ Performance Metrics');
        console.table(metrics);
        console.groupEnd();
    }

    private getTimeToInteractive(): number {
        // Approximate Time to Interactive
        const navigation = performance.getEntriesByType(
            'navigation'
        )[0] as PerformanceNavigationTiming;
        return navigation.domInteractive - navigation.fetchStart;
    }

    private toggleDevTools() {
        const panel = document.getElementById('dev-tools-panel');
        if (panel) {
            panel.remove();
        } else {
            this.createDevToolsPanel();
        }
    }

    private createDevToolsPanel() {
        const panel = document.createElement('div');
        panel.id = 'dev-tools-panel';
        panel.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            width: 300px;
            max-height: 400px;
            background: #1a1a1a;
            color: #fff;
            border: 1px solid #333;
            border-radius: 8px;
            padding: 16px;
            font-family: monospace;
            font-size: 12px;
            z-index: 10000;
            overflow-y: auto;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;

        panel.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                <h3 style="margin: 0; color: #61dafb;">Dev Tools</h3>
                <button onclick="this.parentElement.parentElement.remove()" style="background: #ff4444; border: none; color: white; padding: 2px 8px; border-radius: 4px; cursor: pointer;">✕</button>
            </div>
            <div>
                <button onclick="window.devTools.showErrorLog()" style="background: #333; border: 1px solid #555; color: white; padding: 4px 8px; margin: 2px; border-radius: 4px; cursor: pointer;">Show Errors</button>
                <button onclick="window.devTools.showPerformanceMetrics()" style="background: #333; border: 1px solid #555; color: white; padding: 4px 8px; margin: 2px; border-radius: 4px; cursor: pointer;">Performance</button>
                <button onclick="window.devTools.clearCache()" style="background: #333; border: 1px solid #555; color: white; padding: 4px 8px; margin: 2px; border-radius: 4px; cursor: pointer;">Clear Cache</button>
            </div>
            <div id="dev-tools-content" style="margin-top: 12px;"></div>
        `;

        document.body.appendChild(panel);

        // Make methods globally accessible
        (window as any).devTools = {
            showErrorLog: () => this.showErrorLog(),
            showPerformanceMetrics: () => this.showPerformanceMetrics(),
            clearCache: () => this.clearCache(),
        };
    }

    private showErrorLog() {
        const errors = JSON.parse(sessionStorage.getItem('dev-errors') || '[]');
        const content = document.getElementById('dev-tools-content');

        if (content) {
            content.innerHTML = `
                <h4 style="margin: 8px 0; color: #ff6b6b;">Recent Errors (${errors.length})</h4>
                <div style="max-height: 200px; overflow-y: auto;">
                    ${errors
                        .slice(-10)
                        .reverse()
                        .map(
                            (error: any) => `
                        <div style="margin-bottom: 8px; padding: 8px; background: #2a2a2a; border-radius: 4px;">
                            <div style="color: #ff6b6b; font-size: 10px;">${error.type}</div>
                            <div style="color: #ccc; font-size: 10px;">${new Date(error.timestamp).toLocaleTimeString()}</div>
                            <div style="color: #fff; font-size: 11px;">${error.message || error.reason || 'Unknown'}</div>
                        </div>
                    `
                        )
                        .join('')}
                </div>
            `;
        }
    }

    private showPerformanceMetrics() {
        const content = document.getElementById('dev-tools-content');

        if (content) {
            const navigation = performance.getEntriesByType(
                'navigation'
            )[0] as PerformanceNavigationTiming;
            const paint = performance.getEntriesByType('paint');

            content.innerHTML = `
                <h4 style="margin: 8px 0; color: #61dafb;">Performance Metrics</h4>
                <div style="font-size: 11px; line-height: 1.4;">
                    <div>FCP: ${(paint.find((p) => p.name === 'first-contentful-paint') as PerformancePaintTiming)?.startTime.toFixed(2)}ms</div>
                    <div>TTI: ${this.getTimeToInteractive().toFixed(2)}ms</div>
                    <div>DOM Ready: ${(navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart).toFixed(2)}ms</div>
                    <div>Load Time: ${(navigation.loadEventEnd - navigation.loadEventStart).toFixed(2)}ms</div>
                </div>
            `;
        }
    }

    private clearCache() {
        sessionStorage.removeItem('dev-errors');
        this.performanceEntries = [];
        console.log('🧹 Dev tools cache cleared');
    }

    public cleanup() {
        this.observers.forEach((observer) => observer.disconnect());
        this.observers = [];
    }
}

// Initialize dev tools in development
let devTools: DevToolsManager | null = null;

if (import.meta.env.DEV) {
    devTools = new DevToolsManager({
        enableReactDevTools: true,
        enableComponentHighlighting: false, // Disabled by default to avoid performance impact
        enablePerformanceMonitoring: true,
        enableErrorOverlay: true,
        logLevel: 'debug',
    });

    // Make dev tools available globally for debugging
    (window as any).__AMC_DEV_TOOLS__ = devTools;
}

export { DevToolsManager };
export default devTools;
