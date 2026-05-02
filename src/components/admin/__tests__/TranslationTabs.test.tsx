/**
 * TranslationTabs — unit tests
 *
 * Covers:
 * 1. Load spinner appears while getTranslations is pending, clears on resolve
 * 2. autoTranslate payload contains all 8 core procedure fields
 * 3. All 8 core procedure fields rendered when passed as `fields` prop
 * 4. entityId=null shows advisory message and does not call getTranslations
 *
 * Timeout behaviour (15 s / 90 s Promise.race) is validated with a vi.spyOn
 * approach to avoid fake-timer / React 19 scheduler conflicts.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ── Hoist mocks ──────────────────────────────────────────────────────────────
const { getTranslationsMock, autoTranslateMock, saveTranslationsMock, verifyTranslationsMock } =
    vi.hoisted(() => ({
        getTranslationsMock: vi.fn(),
        autoTranslateMock: vi.fn(),
        saveTranslationsMock: vi.fn(),
        verifyTranslationsMock: vi.fn(),
    }));

vi.mock('@/services/adminApi', () => ({
    AdminApiError: class AdminApiError extends Error {
        status: number;
        code?: string;
        constructor(message: string, status: number, code?: string) {
            super(message);
            this.status = status;
            this.code = code;
        }
    },
    adminApi: {
        getTranslations: getTranslationsMock,
        autoTranslate: autoTranslateMock,
        saveTranslations: saveTranslationsMock,
        verifyTranslations: verifyTranslationsMock,
    },
}));

vi.mock('@/lib/client-logger', () => ({
    logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

// ── Subject under test ───────────────────────────────────────────────────────
import TranslationTabs from '../TranslationTabs';

// ── Test data ────────────────────────────────────────────────────────────────

const CORE_PROCEDURE_FIELDS = [
    { key: 'name', label: 'Nazwa', type: 'text' as const },
    { key: 'description', label: 'Opis', type: 'textarea' as const },
    { key: 'about_procedure', label: 'O zabiegu', type: 'textarea' as const },
    { key: 'indications', label: 'Wskazania', type: 'textarea' as const },
    { key: 'effects', label: 'Efekty', type: 'textarea' as const },
    { key: 'procedure_course', label: 'Przebieg', type: 'textarea' as const },
    { key: 'preparation_for_procedure', label: 'Przygotowanie', type: 'textarea' as const },
    { key: 'convalescence', label: 'Rekonwalescencja', type: 'textarea' as const },
];

const SOURCE_VALUES: Record<string, string> = {
    name: 'Rinoplastyka',
    description: 'Opis procedury',
    about_procedure: 'O zabiegu plastycznym nosa',
    indications: 'Wskazania medyczne',
    effects: 'Efekty zabiegu',
    procedure_course: 'Przebieg zabiegu',
    preparation_for_procedure: 'Jak się przygotować',
    convalescence: 'Rekonwalescencja po zabiegu',
};

const EMPTY_TRANSLATIONS_RESPONSE = { data: { en: {}, de: {} } };

// ── Helpers ──────────────────────────────────────────────────────────────────
function renderComponent(entityId: number | null = 42) {
    return render(
        <TranslationTabs
            entityType="procedures"
            entityId={entityId}
            fields={CORE_PROCEDURE_FIELDS}
            sourceValues={SOURCE_VALUES}
            sourceLang="pl"
        />
    );
}

/** Wait for loading spinner to disappear (real timers, no fake-timer issues). */
async function waitForLoaded() {
    await waitFor(() => expect(screen.queryByText('Ładowanie tłumaczeń...')).toBeNull(), {
        timeout: 2000,
    });
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('TranslationTabs', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    // ── 1. Loading state ─────────────────────────────────────────────────────

    describe('loading state', () => {
        it('shows loading spinner while getTranslations is pending', async () => {
            getTranslationsMock.mockReturnValue(new Promise(() => {})); // never resolves
            renderComponent();
            // Loading state appears immediately (synchronous state init + effect)
            await waitFor(() => expect(screen.getByText('Ładowanie tłumaczeń...')).toBeDefined());
        });

        it('hides loading spinner once getTranslations resolves', async () => {
            getTranslationsMock.mockResolvedValue(EMPTY_TRANSLATIONS_RESPONSE);
            renderComponent();
            await waitForLoaded();
        });

        /**
         * Timeout guard: Promise.race with 15-second client-side timeout.
         * We verify this by spying on Promise.race and inspecting that a
         * race is constructed (so the guard is active), rather than waiting
         * 15 real seconds in CI.
         */
        it('constructs a Promise.race with the load-timeout guard', async () => {
            const raceSpy = vi.spyOn(Promise, 'race');
            getTranslationsMock.mockResolvedValue(EMPTY_TRANSLATIONS_RESPONSE);
            renderComponent();
            await waitForLoaded();
            // Promise.race must have been called with an array containing ≥2 elements
            expect(raceSpy).toHaveBeenCalled();
            const [contestants] = raceSpy.mock.calls[0] as [unknown[]];
            expect(Array.isArray(contestants)).toBe(true);
            expect((contestants as unknown[]).length).toBeGreaterThanOrEqual(2);
            raceSpy.mockRestore();
        });
    });

    // ── 2. Field rendering ───────────────────────────────────────────────────

    describe('renders all 8 core procedure fields', () => {
        it('renders all field labels once loading clears', async () => {
            getTranslationsMock.mockResolvedValue(EMPTY_TRANSLATIONS_RESPONSE);
            renderComponent();
            await waitForLoaded();
            for (const field of CORE_PROCEDURE_FIELDS) {
                expect(screen.getByText(field.label)).toBeDefined();
            }
        });
    });

    // ── 3. Auto-translate ────────────────────────────────────────────────────

    describe('auto-translate', () => {
        async function setup() {
            getTranslationsMock.mockResolvedValue(EMPTY_TRANSLATIONS_RESPONSE);
            renderComponent();
            await waitForLoaded();
            return screen.getByRole('button', { name: /auto-tłumacz/i });
        }

        it('calls adminApi.autoTranslate with all 8 core fields in the payload', async () => {
            autoTranslateMock.mockResolvedValue({
                success: true,
                data: {
                    en: { about_procedure: 'About procedure EN' },
                    de: { about_procedure: 'About procedure DE' },
                },
            });
            const btn = await setup();
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledOnce());

            const [, , , fieldsArg] = autoTranslateMock.mock.calls[0] as [
                string,
                number,
                string,
                Record<string, string>,
            ];
            for (const field of CORE_PROCEDURE_FIELDS) {
                expect(Object.keys(fieldsArg)).toContain(field.key);
            }
        });

        it('clears the translating spinner after successful autoTranslate', async () => {
            autoTranslateMock.mockResolvedValue({
                success: true,
                data: { en: { name: 'Rhinoplasty' }, de: { name: 'Rhinoplastik' } },
            });
            const btn = await setup();
            await userEvent.click(btn);
            await waitFor(
                () => expect(screen.getByText('Auto-tłumacz (Hugging Face)')).toBeDefined(),
                { timeout: 2000 }
            );
            expect(screen.queryByText('Tłumaczenie...')).toBeNull();
        });

        /**
         * 90-second translate timeout guard: same spy approach as the load-timeout test.
         * Avoids running real 90-second timeouts in CI.
         */
        it('constructs a Promise.race with the translate-timeout guard on button click', async () => {
            const raceSpy = vi.spyOn(Promise, 'race');
            autoTranslateMock.mockResolvedValue({
                success: true,
                data: { en: { name: 'Rhinoplasty' } },
            });
            const btn = await setup();
            // Reset spy AFTER setup() so we only catch the translate race, not the load race
            raceSpy.mockClear();
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledOnce());
            // A Promise.race must have been called for the translate call
            expect(raceSpy).toHaveBeenCalled();
            raceSpy.mockRestore();
        });
    });

    // ── 4. entityId = null ───────────────────────────────────────────────────

    describe('entityId is null', () => {
        it('shows advisory message instead of translation fields', async () => {
            renderComponent(null);
            await waitFor(() =>
                expect(
                    screen.getByText((text) => text.includes('Najpierw zapisz element'))
                ).toBeDefined()
            );
        });

        it('does not call getTranslations when entityId is null', async () => {
            renderComponent(null);
            // Wait a tick to ensure any potential useEffect round-trips are settled
            await new Promise((r) => setTimeout(r, 50));
            expect(getTranslationsMock).not.toHaveBeenCalled();
        });
    });
});
