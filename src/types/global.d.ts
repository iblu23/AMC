// Global type declarations for the application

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
        gtag?: GtagFunction;
    }
}

// This export is needed to make this a module
export {};
