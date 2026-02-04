/// <reference types="vite/client" />

declare module '*.svg' {
    import * as React from 'react';
    export const ReactComponent: React.FunctionComponent<
        React.SVGProps<SVGSVGElement> & { title?: string }
    >;
    const src: string;
    export default src;
}

declare module '*.jpg' {
    const src: string;
    export default src;
}

declare module '*.jpeg' {
    const src: string;
    export default src;
}

declare module '*.png' {
    const src: string;
    export default src;
}

declare module '*.webp' {
    const src: string;
    export default src;
}

declare module '*.gif' {
    const src: string;
    export default src;
}

declare module '*.mp4' {
    const src: string;
    export default src;
}

declare module '*.webm' {
    const src: string;
    export default src;
}

// Global Window extensions for performance monitoring
interface Window {
    __performanceMonitoring?: {
        rum: {
            trackPageView: (path: string) => void;
            trackCustomEvent: (event: string, data?: Record<string, unknown>) => void;
        };
    };
}

// Google Analytics gtag global function
declare function gtag(
    command: 'event' | 'config' | 'set',
    targetId: string,
    config?: Record<string, unknown>
): void;

// Extend PerformanceEntry for resource timing
interface PerformanceResourceTiming extends PerformanceEntry {
    responseEnd: number;
    transferSize: number;
}

// Extend PerformanceEventTiming for First Input Delay
interface PerformanceEventTiming extends PerformanceEntry {
    processingStart: number;
}
