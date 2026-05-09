import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { shouldLoadPremiumBackground } from '../SafePremiumBackground';

function stubEnvironment({
    reducedMotion = false,
    saveData = false,
}: {
    reducedMotion?: boolean;
    saveData?: boolean;
} = {}) {
    vi.stubGlobal('window', {
        matchMedia: (query: string) => ({
            matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            onchange: null,
            dispatchEvent: vi.fn(),
        }),
    } as unknown as Window);

    vi.stubGlobal('navigator', {
        connection: {
            saveData,
        },
        hardwareConcurrency: 2,
    } as unknown as Navigator);
}

describe('shouldLoadPremiumBackground', () => {
    beforeEach(() => {
        vi.unstubAllGlobals();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('allows the premium background on supported browsers by default', () => {
        stubEnvironment();

        expect(shouldLoadPremiumBackground()).toBe(true);
    });

    it('does not block loading because of low hardware capacity', () => {
        stubEnvironment();
        vi.stubGlobal('navigator', {
            connection: {
                saveData: false,
            },
            hardwareConcurrency: 2,
            deviceMemory: 2,
        } as unknown as Navigator);

        expect(shouldLoadPremiumBackground()).toBe(true);
    });

    it('honors reduced motion preference', () => {
        stubEnvironment({ reducedMotion: true });

        expect(shouldLoadPremiumBackground()).toBe(false);
    });

    it('honors save-data mode', () => {
        stubEnvironment({ saveData: true });

        expect(shouldLoadPremiumBackground()).toBe(false);
    });
});
