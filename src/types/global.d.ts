// Global type declarations for the application

interface SentryGlobal {
    captureException: (
        error: unknown,
        options?: {
            tags?: Record<string, string>;
            extra?: Record<string, unknown>;
            user?: Record<string, string>;
        }
    ) => void;
}

interface NavigatorExtended extends Navigator {
    deviceMemory?: number;
    connection?: {
        effectiveType: string;
        saveData: boolean;
    };
}

interface GtagFunction {
    (command: 'event', eventName: string, params: Record<string, unknown>): void;
    (command: 'config', targetId: string, params?: Record<string, unknown>): void;
    (command: 'set', params: Record<string, unknown>): void;
}

declare global {
    interface Window {
        Sentry?: SentryGlobal;
        gtag?: GtagFunction;
    }
}

// This export is needed to make this a module
export {};
