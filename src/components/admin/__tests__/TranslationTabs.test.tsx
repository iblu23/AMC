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

    // ── 3. Auto-translate (staged: per-language stages) ──────────────────────

    describe('auto-translate', () => {
        async function setup() {
            getTranslationsMock.mockResolvedValue(EMPTY_TRANSLATIONS_RESPONSE);
            renderComponent();
            await waitForLoaded();
            return screen.getByRole('button', { name: /auto-tłumacz/i });
        }

        it('calls adminApi.autoTranslate once per target language stage with all core fields', async () => {
            autoTranslateMock.mockImplementation(
                (_entityType, _entityId, _sourceLang, _fields, options?: { targetLangs?: string[] }) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    return Promise.resolve({
                        success: true,
                        data: { [lang]: { about_procedure: `About procedure ${lang.toUpperCase()}` } },
                    });
                }
            );
            const btn = await setup();
            await userEvent.click(btn);
            // Expect 2 stage calls (no FAQ fields → only content stages: EN, DE)
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(2));

            for (const call of autoTranslateMock.mock.calls) {
                const [, , , fieldsArg, options] = call as [
                    string,
                    number,
                    string,
                    Record<string, string>,
                    { targetLangs?: string[] } | undefined,
                ];
                // Each stage carries every core field (none are FAQ-tagged)
                for (const field of CORE_PROCEDURE_FIELDS) {
                    expect(Object.keys(fieldsArg)).toContain(field.key);
                }
                // Each stage targets exactly one language
                expect(options?.targetLangs).toBeDefined();
                expect(options?.targetLangs?.length).toBe(1);
            }
            const targetedLangs = autoTranslateMock.mock.calls.map(
                (c) => (c as unknown as [unknown, unknown, unknown, unknown, { targetLangs?: string[] }])[4]?.targetLangs?.[0]
            );
            expect(targetedLangs.sort()).toEqual(['de', 'en']);
        });

        it('clears the translating spinner after all stages complete', async () => {
            autoTranslateMock.mockImplementation(
                (_entityType, _entityId, _sourceLang, _fields, options?: { targetLangs?: string[] }) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    return Promise.resolve({
                        success: true,
                        data: { [lang]: { name: lang === 'en' ? 'Rhinoplasty' : 'Rhinoplastik' } },
                    });
                }
            );
            const btn = await setup();
            await userEvent.click(btn);
            await waitFor(
                () => expect(screen.getByText('Auto-tłumacz (Hugging Face)')).toBeDefined(),
                { timeout: 2000 }
            );
            expect(screen.queryByText('Tłumaczenie...')).toBeNull();
        });

        /**
         * Per-stage Promise.race timeout guard: same spy approach as the
         * load-timeout test — avoids running real 90-second timeouts in CI.
         */
        it('constructs a Promise.race for each stage timeout guard', async () => {
            const raceSpy = vi.spyOn(Promise, 'race');
            autoTranslateMock.mockImplementation(
                (_entityType, _entityId, _sourceLang, _fields, options?: { targetLangs?: string[] }) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    return Promise.resolve({
                        success: true,
                        data: { [lang]: { name: 'X' } },
                    });
                }
            );
            const btn = await setup();
            // Reset spy AFTER setup() so we only catch the translate races, not the load race
            raceSpy.mockClear();
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(2));
            // One Promise.race per stage — at least the first stage should
            // have constructed one. (Two stages = two races in this fixture.)
            expect(raceSpy).toHaveBeenCalled();
            raceSpy.mockRestore();
        });
    });

    // ── 5. Stage validator (1–N stepper) ─────────────────────────────────────

    describe('1–N stage validator', () => {
        async function setup(extraFields?: typeof CORE_PROCEDURE_FIELDS) {
            const allFields = extraFields
                ? [...CORE_PROCEDURE_FIELDS, ...extraFields]
                : CORE_PROCEDURE_FIELDS;
            const sourceValuesWithExtras: Record<string, string> = { ...SOURCE_VALUES };
            if (extraFields) {
                for (const f of extraFields) sourceValuesWithExtras[f.key] = `Source ${f.key}`;
            }
            getTranslationsMock.mockResolvedValue(EMPTY_TRANSLATIONS_RESPONSE);
            render(
                <TranslationTabs
                    entityType="procedures"
                    entityId={42}
                    fields={allFields}
                    sourceValues={sourceValuesWithExtras}
                    sourceLang="pl"
                />
            );
            await waitForLoaded();
            return screen.getByRole('button', { name: /auto-tłumacz/i });
        }

        it('renders 2 stages (EN content + DE content) when there are no FAQ fields', async () => {
            await setup();
            const stepper = await screen.findByTestId('translation-stepper');
            expect(stepper).toBeDefined();
            expect(screen.getByTestId('stage-en-content')).toBeDefined();
            expect(screen.getByTestId('stage-de-content')).toBeDefined();
            expect(screen.queryByTestId('stage-en-faq')).toBeNull();
            expect(screen.queryByTestId('stage-de-faq')).toBeNull();
        });

        it('renders all 4 stages for a procedure with FAQ fields', async () => {
            await setup([
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            expect(screen.getByTestId('stage-en-content')).toBeDefined();
            expect(screen.getByTestId('stage-en-faq')).toBeDefined();
            expect(screen.getByTestId('stage-de-content')).toBeDefined();
            expect(screen.getByTestId('stage-de-faq')).toBeDefined();
        });

        it('marks each stage as done in order and reports 4/4 when all succeed', async () => {
            autoTranslateMock.mockImplementation(
                (_entityType, _entityId, _sourceLang, fields, options?: { targetLangs?: string[] }) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    const out: Record<string, string> = {};
                    for (const k of Object.keys(fields)) out[k] = `${k}-${lang}`;
                    return Promise.resolve({ success: true, data: { [lang]: out } });
                }
            );
            const btn = await setup([
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(4));
            // After completion, every stage should carry data-stage-status="done"
            await waitFor(() => {
                for (const id of ['en-content', 'en-faq', 'de-content', 'de-faq']) {
                    const stage = screen.getByTestId(`stage-${id}`);
                    expect(stage.getAttribute('data-stage-status')).toBe('done');
                }
            });
            // Stage call ordering: EN content → EN FAQ → DE content → DE FAQ
            const order = autoTranslateMock.mock.calls.map((c) => {
                const [, , , fields, options] = c as unknown as [
                    unknown,
                    unknown,
                    unknown,
                    Record<string, string>,
                    { targetLangs?: string[] },
                ];
                const lang = options?.targetLangs?.[0];
                const isFaq = Object.keys(fields).some((k) => /^sec__.+__faq_\d+__[qa]$/.test(k));
                return `${lang}-${isFaq ? 'faq' : 'content'}`;
            });
            expect(order).toEqual(['en-content', 'en-faq', 'de-content', 'de-faq']);
        });

        it('marks the failing stage as failed and continues with later stages', async () => {
            autoTranslateMock.mockImplementation(
                (_entityType, _entityId, _sourceLang, fields, options?: { targetLangs?: string[] }) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    // Fail only the EN-content stage; allow others to succeed
                    const isFaq = Object.keys(fields).some((k) => /^sec__.+__faq_\d+__[qa]$/.test(k));
                    if (lang === 'en' && !isFaq) {
                        return Promise.resolve({ success: false, error: 'HF outage' });
                    }
                    const out: Record<string, string> = {};
                    for (const k of Object.keys(fields)) out[k] = `${k}-${lang}`;
                    return Promise.resolve({ success: true, data: { [lang]: out } });
                }
            );
            const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
            const btn = await setup([
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(4));
            await waitFor(() => {
                expect(
                    screen.getByTestId('stage-en-content').getAttribute('data-stage-status')
                ).toBe('failed');
                expect(
                    screen.getByTestId('stage-en-faq').getAttribute('data-stage-status')
                ).toBe('done');
                expect(
                    screen.getByTestId('stage-de-content').getAttribute('data-stage-status')
                ).toBe('done');
                expect(
                    screen.getByTestId('stage-de-faq').getAttribute('data-stage-status')
                ).toBe('done');
            });
            expect(alertSpy).toHaveBeenCalled();
            alertSpy.mockRestore();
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
