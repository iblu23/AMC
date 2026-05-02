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
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    _fields,
                    options?: { targetLangs?: string[] }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    return Promise.resolve({
                        success: true,
                        data: {
                            [lang]: { about_procedure: `About procedure ${lang.toUpperCase()}` },
                        },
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
                (c) =>
                    (
                        c as unknown as [
                            unknown,
                            unknown,
                            unknown,
                            unknown,
                            { targetLangs?: string[] },
                        ]
                    )[4]?.targetLangs?.[0]
            );
            expect(targetedLangs.sort()).toEqual(['de', 'en']);
        });

        it('clears the translating spinner after all stages complete', async () => {
            autoTranslateMock.mockImplementation(
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    _fields,
                    options?: { targetLangs?: string[] }
                ) => {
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
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    _fields,
                    options?: { targetLangs?: string[] }
                ) => {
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

        it('renders 2 stages (EN core + DE core) when there are no FAQ or section fields', async () => {
            await setup();
            const stepper = await screen.findByTestId('translation-stepper');
            expect(stepper).toBeDefined();
            expect(screen.getByTestId('stage-en-core')).toBeDefined();
            expect(screen.getByTestId('stage-de-core')).toBeDefined();
            expect(screen.queryByTestId('stage-en-sections')).toBeNull();
            expect(screen.queryByTestId('stage-de-sections')).toBeNull();
            expect(screen.queryByTestId('stage-en-faq')).toBeNull();
            expect(screen.queryByTestId('stage-de-faq')).toBeNull();
        });

        it('renders 4 stages for a procedure with FAQ but no structured sections', async () => {
            await setup([
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            expect(screen.getByTestId('stage-en-core')).toBeDefined();
            expect(screen.getByTestId('stage-en-faq')).toBeDefined();
            expect(screen.getByTestId('stage-de-core')).toBeDefined();
            expect(screen.getByTestId('stage-de-faq')).toBeDefined();
            expect(screen.queryByTestId('stage-en-sections')).toBeNull();
            expect(screen.queryByTestId('stage-de-sections')).toBeNull();
        });

        it('renders all 6 stages for a procedure with core + sections + FAQ', async () => {
            await setup([
                { key: 'sec__overview__title', label: 'Sec title', type: 'text' },
                { key: 'sec__overview__body', label: 'Sec body', type: 'textarea' },
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            // Six stages, ordered: EN core → EN sections → EN FAQ → DE core → DE sections → DE FAQ
            const expectedIds = [
                'en-core',
                'en-sections',
                'en-faq',
                'de-core',
                'de-sections',
                'de-faq',
            ];
            for (const id of expectedIds) {
                expect(screen.getByTestId(`stage-${id}`)).toBeDefined();
            }
            // Header reflects the 6-stage plan
            expect(
                screen.getByText((text) => text.includes('6 etapów do wykonania'))
            ).toBeDefined();
        });

        it('marks each stage as done in order and runs all 6 stages with sections present', async () => {
            autoTranslateMock.mockImplementation(
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    fields,
                    options?: { targetLangs?: string[] }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    const out: Record<string, string> = {};
                    for (const k of Object.keys(fields)) out[k] = `${k}-${lang}`;
                    return Promise.resolve({ success: true, data: { [lang]: out } });
                }
            );
            const btn = await setup([
                { key: 'sec__overview__title', label: 'Sec title', type: 'text' },
                { key: 'sec__overview__body', label: 'Sec body', type: 'textarea' },
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            await userEvent.click(btn);
            // 6 stages × 1 call each = 6 HF calls
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(6));
            await waitFor(() => {
                for (const id of [
                    'en-core',
                    'en-sections',
                    'en-faq',
                    'de-core',
                    'de-sections',
                    'de-faq',
                ]) {
                    const stage = screen.getByTestId(`stage-${id}`);
                    expect(stage.getAttribute('data-stage-status')).toBe('done');
                }
            });
            // Stage call ordering must respect the 6-step plan:
            //   EN core → EN sections → EN FAQ → DE core → DE sections → DE FAQ
            const order = autoTranslateMock.mock.calls.map((c) => {
                const [, , , fields, options] = c as unknown as [
                    unknown,
                    unknown,
                    unknown,
                    Record<string, string>,
                    { targetLangs?: string[] },
                ];
                const lang = options?.targetLangs?.[0];
                const keys = Object.keys(fields);
                const kind = keys.some((k) => /^sec__.+__faq_\d+__[qa]$/.test(k))
                    ? 'faq'
                    : keys.some((k) => /^sec__.+__(title|body|summary|bullets)$/.test(k))
                      ? 'sections'
                      : 'core';
                return `${lang}-${kind}`;
            });
            expect(order).toEqual([
                'en-core',
                'en-sections',
                'en-faq',
                'de-core',
                'de-sections',
                'de-faq',
            ]);
        });

        it('shows a "Ponów" retry button on failed stages and also on done stages', async () => {
            // First call fails for EN core; everything else succeeds.
            autoTranslateMock.mockImplementation(
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    fields,
                    options?: { targetLangs?: string[] }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    const isFaq = Object.keys(fields).some((k) =>
                        /^sec__.+__faq_\d+__[qa]$/.test(k)
                    );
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
            ]);
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(4));
            // The failed stage exposes a retry button; done stages now also expose it
            // so any completed phase can be individually re-run.
            await waitFor(() => {
                expect(screen.getByTestId('retry-stage-en-core')).toBeDefined();
            });
            expect(screen.getByTestId('retry-stage-en-faq')).toBeDefined();
            expect(screen.getByTestId('retry-stage-de-core')).toBeDefined();
            expect(screen.getByTestId('retry-stage-de-faq')).toBeDefined();
            alertSpy.mockRestore();
        });

        it('clicking "Ponów" re-runs only that single stage and turns it green on success', async () => {
            // Track call count so we can flip behaviour on the retry attempt:
            // first 4 calls are the full run (EN core fails); the 5th call
            // is the retry of EN core and should succeed.
            let callCount = 0;
            autoTranslateMock.mockImplementation(
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    fields,
                    options?: { targetLangs?: string[] }
                ) => {
                    callCount += 1;
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    const isFaq = Object.keys(fields).some((k) =>
                        /^sec__.+__faq_\d+__[qa]$/.test(k)
                    );
                    // Initial run: fail EN core only.
                    if (callCount <= 4 && lang === 'en' && !isFaq) {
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
            ]);
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(4));
            // EN core is failed at this point — confirm before retry.
            expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                'failed'
            );

            const retryBtn = screen.getByTestId('retry-stage-en-core');
            await userEvent.click(retryBtn);

            // Retry triggers exactly ONE additional call (only that stage).
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(5));
            const retryCall = autoTranslateMock.mock.calls[4] as unknown as [
                unknown,
                unknown,
                unknown,
                Record<string, string>,
                { targetLangs?: string[] },
            ];
            expect(retryCall[4]?.targetLangs).toEqual(['en']);
            // None of the retry payload keys should be FAQ or section keys.
            for (const k of Object.keys(retryCall[3])) {
                expect(/^sec__.+__faq_\d+__[qa]$/.test(k)).toBe(false);
                expect(/^sec__.+__(title|body|summary|bullets)$/.test(k)).toBe(false);
            }

            // Stage now reports done; the retry/re-run button is still visible
            // so the user can re-translate this phase if needed.
            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'done'
                );
                expect(screen.getByTestId('retry-stage-en-core')).toBeDefined();
            });
            alertSpy.mockRestore();
        });

        it('keeps the retry button on a stage when its retry also fails', async () => {
            autoTranslateMock.mockImplementation(
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    fields,
                    options?: { targetLangs?: string[] }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    const isFaq = Object.keys(fields).some((k) =>
                        /^sec__.+__faq_\d+__[qa]$/.test(k)
                    );
                    if (lang === 'en' && !isFaq) {
                        return Promise.resolve({ success: false, error: 'HF still down' });
                    }
                    const out: Record<string, string> = {};
                    for (const k of Object.keys(fields)) out[k] = `${k}-${lang}`;
                    return Promise.resolve({ success: true, data: { [lang]: out } });
                }
            );
            const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
            const btn = await setup([
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
            ]);
            await userEvent.click(btn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(4));

            const retryBtn = screen.getByTestId('retry-stage-en-core');
            await userEvent.click(retryBtn);
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(5));
            // Still failed → button still rendered for another attempt.
            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'failed'
                );
                expect(screen.getByTestId('retry-stage-en-core')).toBeDefined();
            });
            // The retry-only failure path emits an alert (different copy from
            // the bulk-run summary).
            expect(alertSpy).toHaveBeenCalled();
            alertSpy.mockRestore();
        });

        it('marks the failing stage as failed and continues with later stages', async () => {
            autoTranslateMock.mockImplementation(
                (
                    _entityType,
                    _entityId,
                    _sourceLang,
                    fields,
                    options?: { targetLangs?: string[] }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    // Fail only the EN-core stage; allow others to succeed
                    const isFaq = Object.keys(fields).some((k) =>
                        /^sec__.+__faq_\d+__[qa]$/.test(k)
                    );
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
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'failed'
                );
                expect(screen.getByTestId('stage-en-faq').getAttribute('data-stage-status')).toBe(
                    'done'
                );
                expect(screen.getByTestId('stage-de-core').getAttribute('data-stage-status')).toBe(
                    'done'
                );
                expect(screen.getByTestId('stage-de-faq').getAttribute('data-stage-status')).toBe(
                    'done'
                );
            });
            expect(alertSpy).toHaveBeenCalled();
            alertSpy.mockRestore();
        });
    });

    // ── 6. Stop / cancel an in-progress staged translation ──────────────────

    describe('stop in-progress translation', () => {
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

        it('hides the Stop button while idle and shows it while a run is in flight', async () => {
            // First call: never resolves on its own — we'll resolve manually via
            // a deferred so we can observe the in-flight state.
            let resolveFirstCall: ((value: unknown) => void) | undefined;
            const firstCallPromise = new Promise((resolve) => {
                resolveFirstCall = resolve;
            });
            autoTranslateMock.mockImplementation(() => firstCallPromise);

            const btn = await setup();
            // Idle state: no Stop button
            expect(screen.queryByTestId('stop-translation')).toBeNull();

            await userEvent.click(btn);

            // In-flight: Stop button rendered
            await waitFor(() => {
                expect(screen.getByTestId('stop-translation')).toBeDefined();
            });

            // Tear down: resolve the dangling call so the run completes
            resolveFirstCall?.({
                success: true,
                data: { en: { name: 'Rhinoplasty' } },
            });
            await waitFor(() => expect(screen.queryByTestId('stop-translation')).toBeNull());
        });

        it('clicking Stop marks active + remaining stages as cancelled and aborts the in-flight fetch', async () => {
            // EN core resolves quickly; DE core hangs forever so we can stop mid-run.
            const calls: { lang: string; signal?: AbortSignal }[] = [];
            const deferredDe = (() => {
                let resolveFn: ((value: unknown) => void) | undefined;
                let rejectFn: ((reason?: unknown) => void) | undefined;
                const promise = new Promise((resolve, reject) => {
                    resolveFn = resolve;
                    rejectFn = reject;
                });
                return { promise, resolve: resolveFn!, reject: rejectFn! };
            })();

            autoTranslateMock.mockImplementation(
                (
                    _entityType: unknown,
                    _entityId: unknown,
                    _sourceLang: unknown,
                    _fields: Record<string, string>,
                    options?: { targetLangs?: string[]; signal?: AbortSignal }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    calls.push({ lang, signal: options?.signal });
                    if (lang === 'en') {
                        return Promise.resolve({
                            success: true,
                            data: { en: { name: 'Rhinoplasty' } },
                        });
                    }
                    // DE: hang until aborted/explicitly resolved
                    options?.signal?.addEventListener('abort', () => {
                        deferredDe.reject(new DOMException('Aborted by stop', 'AbortError'));
                    });
                    return deferredDe.promise;
                }
            );

            const btn = await setup();
            await userEvent.click(btn);

            // Wait for DE core to be the active stage (EN core finished, DE is in flight)
            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'done'
                );
                expect(screen.getByTestId('stage-de-core').getAttribute('data-stage-status')).toBe(
                    'active'
                );
            });

            const stopBtn = screen.getByTestId('stop-translation');
            await userEvent.click(stopBtn);

            // After stop:
            //   * EN core stays 'done' (not regressed)
            //   * DE core flips to 'cancelled' (was active)
            await waitFor(() => {
                expect(screen.getByTestId('stage-de-core').getAttribute('data-stage-status')).toBe(
                    'cancelled'
                );
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'done'
                );
            });

            // The DE call's AbortSignal must have been aborted (signal propagation)
            const deCall = calls.find((c) => c.lang === 'de');
            expect(deCall).toBeDefined();
            expect(deCall?.signal?.aborted).toBe(true);

            // Stop button gone, Auto-translate button restored
            await waitFor(() => {
                expect(screen.queryByTestId('stop-translation')).toBeNull();
                expect(screen.getByText('Auto-tłumacz (Hugging Face)')).toBeDefined();
            });
        });

        it('marks downstream pending stages as cancelled when user clicks Stop', async () => {
            // 4-stage scenario (core + FAQ on both langs). Stop while EN-core is active.
            let resolveEnCore: ((value: unknown) => void) | undefined;
            const enCorePromise = new Promise((resolve) => {
                resolveEnCore = resolve;
            });
            autoTranslateMock.mockImplementation(
                (
                    _entityType: unknown,
                    _entityId: unknown,
                    _sourceLang: unknown,
                    _fields: Record<string, string>,
                    options?: { targetLangs?: string[]; signal?: AbortSignal }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    if (lang === 'en') {
                        // Hang EN core — wire abort to AbortError rejection
                        options?.signal?.addEventListener('abort', () => {
                            resolveEnCore?.(
                                Promise.reject(new DOMException('Aborted by stop', 'AbortError'))
                            );
                        });
                        return enCorePromise;
                    }
                    // DE side never gets called — but be safe
                    return Promise.resolve({
                        success: true,
                        data: { [lang]: {} },
                    });
                }
            );

            const btn = await setup([
                { key: 'sec__faq__faq_0__q', label: 'FAQ 0 Q', type: 'textarea' },
                { key: 'sec__faq__faq_0__a', label: 'FAQ 0 A', type: 'textarea' },
            ]);
            await userEvent.click(btn);

            // Wait for EN core to be active (other stages are still pending)
            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'active'
                );
                expect(screen.getByTestId('stage-en-faq').getAttribute('data-stage-status')).toBe(
                    'pending'
                );
                expect(screen.getByTestId('stage-de-core').getAttribute('data-stage-status')).toBe(
                    'pending'
                );
                expect(screen.getByTestId('stage-de-faq').getAttribute('data-stage-status')).toBe(
                    'pending'
                );
            });

            await userEvent.click(screen.getByTestId('stop-translation'));

            // Active stage AND every downstream pending stage should flip to cancelled.
            await waitFor(() => {
                for (const id of ['en-core', 'en-faq', 'de-core', 'de-faq']) {
                    expect(
                        screen.getByTestId(`stage-${id}`).getAttribute('data-stage-status')
                    ).toBe('cancelled');
                }
            });

            // Only the EN-core call was made — Stop prevented downstream HF traffic.
            expect(autoTranslateMock).toHaveBeenCalledTimes(1);
            expect(
                autoTranslateMock.mock.calls[0]?.[4] as { targetLangs?: string[] } | undefined
            ).toEqual({ targetLangs: ['en'], signal: expect.any(AbortSignal) });
        });

        it('exposes a "Ponów" retry button on cancelled stages', async () => {
            // Wire EN-core to hang, then stop.
            let resolveEn: ((value: unknown) => void) | undefined;
            const enPromise = new Promise((resolve) => {
                resolveEn = resolve;
            });
            autoTranslateMock.mockImplementation(
                (
                    _entityType: unknown,
                    _entityId: unknown,
                    _sourceLang: unknown,
                    _fields: Record<string, string>,
                    options?: { targetLangs?: string[]; signal?: AbortSignal }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    if (lang === 'en') {
                        options?.signal?.addEventListener('abort', () => {
                            resolveEn?.(Promise.reject(new DOMException('Aborted', 'AbortError')));
                        });
                        return enPromise;
                    }
                    return Promise.resolve({ success: true, data: { [lang]: {} } });
                }
            );

            const btn = await setup();
            await userEvent.click(btn);

            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'active'
                );
            });
            await userEvent.click(screen.getByTestId('stop-translation'));

            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'cancelled'
                );
                expect(screen.getByTestId('retry-stage-en-core')).toBeDefined();
                expect(screen.getByTestId('retry-stage-de-core')).toBeDefined();
            });
        });

        it('retry after stop resumes a single cancelled stage and turns it green', async () => {
            // EN-core hangs until cancel, then a retry is invoked which succeeds.
            let resolveFirstEn: ((value: unknown) => void) | undefined;
            const firstEnPromise = new Promise((resolve) => {
                resolveFirstEn = resolve;
            });
            let enCallCount = 0;
            autoTranslateMock.mockImplementation(
                (
                    _entityType: unknown,
                    _entityId: unknown,
                    _sourceLang: unknown,
                    _fields: Record<string, string>,
                    options?: { targetLangs?: string[]; signal?: AbortSignal }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    if (lang === 'en') {
                        enCallCount += 1;
                        if (enCallCount === 1) {
                            options?.signal?.addEventListener('abort', () => {
                                resolveFirstEn?.(
                                    Promise.reject(new DOMException('Aborted', 'AbortError'))
                                );
                            });
                            return firstEnPromise;
                        }
                        // 2nd EN call (retry): succeed
                        return Promise.resolve({
                            success: true,
                            data: { en: { name: 'Rhinoplasty' } },
                        });
                    }
                    return Promise.resolve({ success: true, data: { [lang]: {} } });
                }
            );

            const btn = await setup();
            await userEvent.click(btn);

            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'active'
                );
            });
            await userEvent.click(screen.getByTestId('stop-translation'));

            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'cancelled'
                );
            });

            // Now retry just EN-core — single additional call
            const callsBefore = autoTranslateMock.mock.calls.length;
            await userEvent.click(screen.getByTestId('retry-stage-en-core'));
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(callsBefore + 1));

            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'done'
                );
                // 'done' stages now show 'Ponów' so the user can re-translate.
                expect(screen.getByTestId('retry-stage-en-core')).toBeDefined();
            });
        });

        it('a stage timeout (single stage) does not cascade-abort sibling stages', async () => {
            // Simulate: EN-core call rejects with the timeout-style Error;
            // the subsequent DE-core call must still be issued.
            const timeoutMessage =
                'Etap "🇬🇧 English — treść główna" przekroczył 90 s — spróbuj ponownie lub zmniejsz liczbę pól.';

            autoTranslateMock.mockImplementation(
                (
                    _entityType: unknown,
                    _entityId: unknown,
                    _sourceLang: unknown,
                    _fields: Record<string, string>,
                    options?: { targetLangs?: string[]; signal?: AbortSignal }
                ) => {
                    const lang = options?.targetLangs?.[0] ?? 'en';
                    if (lang === 'en') {
                        // Reject with the same shape the per-stage Promise.race
                        // would surface on a real timeout (a normal Error, not
                        // a DOMException). Crucially we do NOT abort the
                        // parent (orchestrator) controller — just this call.
                        return Promise.reject(new Error(timeoutMessage));
                    }
                    return Promise.resolve({
                        success: true,
                        data: { de: { name: 'Rhinoplastik' } },
                    });
                }
            );
            const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);

            const btn = await setup();
            await userEvent.click(btn);

            // Both stages must have been attempted — EN failed with timeout,
            // DE succeeded. This is the regression guard against the prior
            // "shared controller aborts every sibling on a single timeout"
            // behaviour.
            await waitFor(() => expect(autoTranslateMock).toHaveBeenCalledTimes(2));
            await waitFor(() => {
                expect(screen.getByTestId('stage-en-core').getAttribute('data-stage-status')).toBe(
                    'failed'
                );
                expect(screen.getByTestId('stage-de-core').getAttribute('data-stage-status')).toBe(
                    'done'
                );
            });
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
