import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AdminApiError, adminApi } from '../../services/adminApi';
import {
    Languages,
    Wand2,
    Check,
    AlertCircle,
    Loader2,
    Circle,
    RefreshCw,
    XCircle,
    Square,
    Play,
} from 'lucide-react';

interface TranslationField {
    key: string;
    label: string;
    type: 'text' | 'textarea';
    placeholder?: string;
}

interface TranslationTabsProps {
    entityType: string;
    entityId: number | null;
    fields: TranslationField[];
    sourceValues: Record<string, string>;
    sourceLang?: string;
    onTranslationsChange?: (translations: Record<string, Record<string, string>>) => void;
}

const LANGUAGES = [
    { code: 'pl', name: 'Polski', flag: '🇵🇱' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

// Procedure FAQ fields are emitted by ProcedureEditor as
// `sec__<slug>__faq_<index>__(q|a)`. We split them off into their own stage so
// (a) the prompt for the bulk content stage stays small + reliable and (b) the
// user gets per-stage progress feedback in the 1–N step validator.
const FAQ_FIELD_PATTERN = /^sec__.+__faq_\d+__[qa]$/;
// Structured sections (non-FAQ) emitted by ProcedureEditor:
//   sec__<slug>__title | __body | __summary | __bullets
// Splitting these into their own stage keeps the "core" stage small and fast
// (base procedure metadata + SEO) and lets the bulk section content fail
// independently without nuking core fields.
const SECTION_FIELD_PATTERN = /^sec__.+__(title|body|summary|bullets)$/;

type StageKind = 'core' | 'sections' | 'faq';
type StageStatus =
    | 'pending'
    | 'active'
    | 'done'
    | 'failed'
    | 'skipped'
    // Distinct from `failed`: produced when the user explicitly clicks the
    // Stop button (or unmounts the editor). Surfaces a different icon and
    // copy in the validator so a real upstream failure isn't confused with
    // a deliberate cancel.
    | 'cancelled';

interface TranslationStage {
    id: string;
    targetLang: string;
    targetLangName: string;
    targetLangFlag: string;
    kind: StageKind;
    label: string;
    fieldKeys: string[];
}

// Per-stage client-side timeout. Each stage is a small, scoped request — the
// 8-field cap on the server makes 90 s a generous ceiling that still matches
// the worst-case Hugging Face cold-start.
const STAGE_TIMEOUT_MS = 90_000;

export default function TranslationTabs({
    entityType,
    entityId,
    fields,
    sourceValues,
    sourceLang = 'pl',
    onTranslationsChange,
}: TranslationTabsProps) {
    const [activeLang, setActiveLang] = useState<string>(
        LANGUAGES.find((l) => l.code !== sourceLang)?.code || 'en'
    );
    const [translations, setTranslations] = useState<Record<string, Record<string, string>>>({});
    const [autoTranslatedFlags, setAutoTranslatedFlags] = useState<
        Record<string, Record<string, boolean>>
    >({});
    const [humanVerifiedFlags, setHumanVerifiedFlags] = useState<
        Record<string, Record<string, boolean>>
    >({});
    const [loading, setLoading] = useState(false);
    const [translating, setTranslating] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
    // Track in-flight translate requests so we can abort the underlying fetch
    // (instead of letting the server keep running after a client-side timeout
    // and silently writing translations the UI never reflects).
    const translateAbortRef = useRef<AbortController | null>(null);
    // 1–4 step validator state: status + error per stage id.
    const [stageStatuses, setStageStatuses] = useState<Record<string, StageStatus>>({});
    const [stageErrors, setStageErrors] = useState<Record<string, string>>({});
    const [activeStageId, setActiveStageId] = useState<string | null>(null);

    // Load existing translations when entityId changes
    useEffect(() => {
        if (!entityId) return;

        const loadTranslations = async () => {
            setLoading(true);
            try {
                // Guard against a hung fetch keeping the spinner up permanently.
                const LOAD_TIMEOUT_MS = 15_000;
                const loadTimeoutPromise = new Promise<never>((_, reject) =>
                    setTimeout(
                        () => reject(new Error('Translation load timed out')),
                        LOAD_TIMEOUT_MS
                    )
                );
                const response = (await Promise.race([
                    adminApi.getTranslations(entityType, entityId),
                    loadTimeoutPromise,
                ])) as Awaited<ReturnType<typeof adminApi.getTranslations>>;
                if (response.data) {
                    const loaded: Record<string, Record<string, string>> = {};
                    const flags: Record<string, Record<string, boolean>> = {};
                    const verifiedFlags: Record<string, Record<string, boolean>> = {};

                    for (const [lang, fieldMap] of Object.entries(response.data)) {
                        loaded[lang] = {};
                        flags[lang] = {};
                        verifiedFlags[lang] = {};
                        for (const [field, info] of Object.entries(fieldMap)) {
                            if (!info || typeof info !== 'object' || !('value' in info)) {
                                continue;
                            }

                            const normalizedInfo = info as {
                                value: unknown;
                                auto_translated?: unknown;
                                human_verified?: unknown;
                            };

                            loaded[lang][field] =
                                typeof normalizedInfo.value === 'string'
                                    ? normalizedInfo.value
                                    : String(normalizedInfo.value ?? '');
                            flags[lang][field] = Boolean(normalizedInfo.auto_translated);
                            verifiedFlags[lang][field] = Boolean(normalizedInfo.human_verified);
                        }
                    }

                    setTranslations(loaded);
                    setAutoTranslatedFlags(flags);
                    setHumanVerifiedFlags(verifiedFlags);
                }
            } catch (error) {
                if (
                    error instanceof AdminApiError &&
                    (error.status === 403 || error.status === 404)
                ) {
                    logger.warn('Translations unavailable for this context', {
                        entityType,
                        entityId,
                        status: error.status,
                        code: error.code,
                    });
                    return;
                }

                logger.error('Failed to load translations:', { error });
            } finally {
                setLoading(false);
            }
        };

        loadTranslations();
    }, [entityType, entityId]);

    useEffect(() => {
        return () => {
            // Cancel any in-flight translate request when the editor closes
            // so we never leave an orphaned fetch racing against the server.
            translateAbortRef.current?.abort();
            translateAbortRef.current = null;
        };
    }, []);

    const handleFieldChange = useCallback(
        (lang: string, fieldKey: string, value: string) => {
            setTranslations((prev) => {
                const updated = {
                    ...prev,
                    [lang]: {
                        ...(prev[lang] || {}),
                        [fieldKey]: value,
                    },
                };
                onTranslationsChange?.(updated);
                return updated;
            });
            // Clear auto-translated flag when manually edited
            setAutoTranslatedFlags((prev) => ({
                ...prev,
                [lang]: {
                    ...(prev[lang] || {}),
                    [fieldKey]: false,
                },
            }));
            setHumanVerifiedFlags((prev) => ({
                ...prev,
                [lang]: {
                    ...(prev[lang] || {}),
                    [fieldKey]: true,
                },
            }));
        },
        [onTranslationsChange]
    );

    const targetLangs = useMemo(() => LANGUAGES.filter((l) => l.code !== sourceLang), [sourceLang]);

    // 1–N step plan. The full procedure flow expands to SIX stages:
    //   EN core → EN sections → EN FAQ → DE core → DE sections → DE FAQ
    // ─────────────────────────────────────────────────────────────────────
    // We split on the actual field shape so each stage stays small + fast:
    //   * core     = base procedure metadata (name, description, indications,
    //                effects, …) + SEO + any non-section/FAQ field
    //   * sections = the long-form `sec__*__title|body|summary|bullets`
    //                fields from the structured sections panel
    //   * faq      = `sec__*__faq_*__(q|a)` from the FAQ section
    // Categories with zero filled fields are dropped, so simpler entities
    // (news, staff, …) still get a clean 2-stage plan instead of empty rows.
    const stages = useMemo<TranslationStage[]>(() => {
        const filledFields = fields.filter((field) => {
            const value = sourceValues[field.key];
            return typeof value === 'string' && value.trim().length > 0;
        });
        if (filledFields.length === 0) return [];

        const coreKeys: string[] = [];
        const sectionKeys: string[] = [];
        const faqKeys: string[] = [];
        for (const f of filledFields) {
            if (FAQ_FIELD_PATTERN.test(f.key)) {
                faqKeys.push(f.key);
            } else if (SECTION_FIELD_PATTERN.test(f.key)) {
                sectionKeys.push(f.key);
            } else {
                coreKeys.push(f.key);
            }
        }

        const result: TranslationStage[] = [];
        for (const lang of targetLangs) {
            if (coreKeys.length > 0) {
                result.push({
                    id: `${lang.code}-core`,
                    targetLang: lang.code,
                    targetLangName: lang.name,
                    targetLangFlag: lang.flag,
                    kind: 'core',
                    label: `${lang.flag} ${lang.name} — treść główna`,
                    fieldKeys: coreKeys,
                });
            }
            if (sectionKeys.length > 0) {
                result.push({
                    id: `${lang.code}-sections`,
                    targetLang: lang.code,
                    targetLangName: lang.name,
                    targetLangFlag: lang.flag,
                    kind: 'sections',
                    label: `${lang.flag} ${lang.name} — sekcje`,
                    fieldKeys: sectionKeys,
                });
            }
            if (faqKeys.length > 0) {
                result.push({
                    id: `${lang.code}-faq`,
                    targetLang: lang.code,
                    targetLangName: lang.name,
                    targetLangFlag: lang.flag,
                    kind: 'faq',
                    label: `${lang.flag} ${lang.name} — FAQ`,
                    fieldKeys: faqKeys,
                });
            }
        }
        return result;
    }, [fields, sourceValues, targetLangs]);

    type StageRunOutcome =
        | { kind: 'done'; label: string }
        | { kind: 'failed'; message: string }
        | { kind: 'cancelled' };

    /**
     * Execute a single stage end-to-end (HF call + state merge + per-stage
     * timeout). Shared between the full run (handleAutoTranslate) and the
     * per-stage independent handler (handleRunStageIndependently), so the
     * recovery flow is exactly the
     * same code path as the original attempt — no behavioural drift between
     * "first try" and "manual retry".
     *
     * Each invocation owns a private AbortController (`stageController`) that:
     *   * Aborts when the parent (orchestrator) signal aborts — propagates
     *     the user-clicked Stop button down to this stage's in-flight fetch.
     *   * Aborts when the per-stage timeout fires.
     * The parent controller is **never** aborted from inside this function,
     * so a single stage timeout cannot cascade-kill subsequent stages.
     */
    const runStage = useCallback(
        async (stage: TranslationStage, parentSignal: AbortSignal): Promise<StageRunOutcome> => {
            if (!entityId) {
                return { kind: 'failed', message: 'Brak entityId' };
            }
            if (parentSignal.aborted) {
                setStageStatuses((prev) => ({ ...prev, [stage.id]: 'cancelled' }));
                setStageErrors((prev) => ({
                    ...prev,
                    [stage.id]: 'Anulowano przez użytkownika.',
                }));
                return { kind: 'cancelled' };
            }

            setActiveStageId(stage.id);
            setStageStatuses((prev) => ({ ...prev, [stage.id]: 'active' }));
            // Clear any previous error for this stage on a fresh attempt.
            setStageErrors((prev) => {
                if (!(stage.id in prev)) return prev;
                const next = { ...prev };
                delete next[stage.id];
                return next;
            });

            const stageFields: Record<string, string> = {};
            for (const key of stage.fieldKeys) {
                const value = sourceValues[key];
                if (typeof value === 'string' && value.trim()) {
                    stageFields[key] = value;
                }
            }

            if (Object.keys(stageFields).length === 0) {
                setStageStatuses((prev) => ({ ...prev, [stage.id]: 'skipped' }));
                return { kind: 'failed', message: 'Brak pól do przetłumaczenia' };
            }

            const stageController = new AbortController();
            const onParentAbort = () => stageController.abort();
            parentSignal.addEventListener('abort', onParentAbort, { once: true });
            let stageTimeoutId: ReturnType<typeof setTimeout> | null = null;
            try {
                // Per-stage Promise.race kept for two reasons:
                //   1. Existing test asserts Promise.race is constructed.
                //   2. The timeout reject() resolves the race synchronously
                //      with a meaningful Polish error message (vs. a bare
                //      AbortError that would only surface later as "aborted").
                const stageTimeoutPromise = new Promise<never>((_, reject) => {
                    stageTimeoutId = setTimeout(() => {
                        stageController.abort();
                        reject(
                            new Error(
                                `Etap "${stage.label}" przekroczył ${STAGE_TIMEOUT_MS / 1000} s — spróbuj ponownie lub zmniejsz liczbę pól.`
                            )
                        );
                    }, STAGE_TIMEOUT_MS);
                });

                type TranslateApiResponse = { success: boolean; data?: Record<string, Record<string, string>>; error?: string };
                const translateCall = adminApi.autoTranslate(entityType, entityId, sourceLang, stageFields, {
                    signal: stageController.signal,
                    targetLangs: [stage.targetLang],
                }) as unknown as Promise<TranslateApiResponse>;
                const response = await Promise.race([translateCall, stageTimeoutPromise]) as TranslateApiResponse;

                if (!response.success) {
                    throw new Error(response.error || 'Automatyczne tłumaczenie nie powiodło się');
                }

                const langData = response.data?.[stage.targetLang];
                if (!langData || typeof langData !== 'object') {
                    throw new Error('Brak danych tłumaczenia w odpowiedzi serwera');
                }

                if ('_error' in langData) {
                    const errMsg = String(
                        (langData as { _error: unknown })._error || 'Nieznany błąd'
                    );
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                    setStageErrors((prev) => ({ ...prev, [stage.id]: errMsg }));
                    return { kind: 'failed', message: errMsg };
                }

                const stageMap = langData as Record<string, string>;
                const translatedKeys = Object.keys(stageMap);
                if (translatedKeys.length === 0) {
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                    setStageErrors((prev) => ({
                        ...prev,
                        [stage.id]: 'Serwer nie zwrócił przetłumaczonych pól.',
                    }));
                    return { kind: 'failed', message: 'brak pól' };
                }

                // Merge into local state IMMEDIATELY so the user sees this
                // stage's translations in the language tabs while later
                // stages are still running.
                setTranslations((prev) => {
                    const next = {
                        ...prev,
                        [stage.targetLang]: {
                            ...(prev[stage.targetLang] || {}),
                            ...stageMap,
                        },
                    };
                    onTranslationsChange?.(next);
                    return next;
                });
                setAutoTranslatedFlags((prev) => {
                    const langFlags = { ...(prev[stage.targetLang] || {}) };
                    for (const key of translatedKeys) langFlags[key] = true;
                    return { ...prev, [stage.targetLang]: langFlags };
                });
                setHumanVerifiedFlags((prev) => {
                    const langFlags = { ...(prev[stage.targetLang] || {}) };
                    for (const key of translatedKeys) langFlags[key] = false;
                    return { ...prev, [stage.targetLang]: langFlags };
                });

                setStageStatuses((prev) => ({ ...prev, [stage.id]: 'done' }));
                return { kind: 'done', label: stage.label };
            } catch (stageError) {
                // AbortError reaches us in two scenarios:
                //   * Parent (orchestrator) aborted ⇒ user clicked Stop or
                //     unmount ⇒ surface as 'cancelled', not 'failed'.
                //   * stageController aborted via timeout ⇒ in practice the
                //     timeout's reject() wins the race first (synchronous),
                //     so we treat any orphan AbortError as cancelled too.
                if (stageError instanceof DOMException && stageError.name === 'AbortError') {
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'cancelled' }));
                    setStageErrors((prev) => ({
                        ...prev,
                        [stage.id]: 'Anulowano przez użytkownika.',
                    }));
                    return { kind: 'cancelled' };
                }
                const message =
                    stageError instanceof Error ? stageError.message : 'Etap nie powiódł się';
                setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                setStageErrors((prev) => ({ ...prev, [stage.id]: message }));
                const isTimeoutError = /timeout|czas oczekiwania|przekroczy/i.test(message);
                if (!isTimeoutError) {
                    logger.debug('Auto-translate stage failed', {
                        operation: 'auto-translate-stage',
                        entityType,
                        entityId,
                        sourceLang,
                        stageId: stage.id,
                        errorMessage: message,
                    });
                }
                return { kind: 'failed', message };
            } finally {
                if (stageTimeoutId !== null) {
                    clearTimeout(stageTimeoutId);
                }
                parentSignal.removeEventListener('abort', onParentAbort);
            }
        },
        [entityId, entityType, sourceLang, sourceValues, onTranslationsChange]
    );

    /**
     * Mark every stage that has not yet reached a terminal state as
     * `cancelled` (with a uniform error message). Used both when the user
     * presses Stop and when the editor unmounts mid-run.
     */
    const markRemainingStagesCancelled = useCallback(
        (allStages: TranslationStage[], statusesAfterRun: Record<string, StageStatus>) => {
            const updates: Record<string, StageStatus> = {};
            const errorUpdates: Record<string, string> = {};
            for (const stage of allStages) {
                const status = statusesAfterRun[stage.id] ?? 'pending';
                if (status === 'pending' || status === 'active') {
                    updates[stage.id] = 'cancelled';
                    errorUpdates[stage.id] = 'Anulowano przez użytkownika.';
                }
            }
            if (Object.keys(updates).length === 0) return;
            setStageStatuses((prev) => ({ ...prev, ...updates }));
            setStageErrors((prev) => ({ ...prev, ...errorUpdates }));
        },
        []
    );

    const handleAutoTranslate = async () => {
        if (!entityId) return;

        if (stages.length === 0) {
            alert('Brak treści do przetłumaczenia. Najpierw wypełnij pola w języku źródłowym.');
            return;
        }

        // Cancel any prior in-flight translate before starting a new one.
        translateAbortRef.current?.abort();
        const controller = new AbortController();
        translateAbortRef.current = controller;

        // Snapshot stage statuses for this run so the validator UI is reset
        // cleanly even after a previous partial-failure attempt.
        const initialStatuses: Record<string, StageStatus> = {};
        for (const stage of stages) initialStatuses[stage.id] = 'pending';
        setStageStatuses(initialStatuses);
        setStageErrors({});
        setActiveStageId(null);
        setTranslating(true);

        const failedStageLabels: string[] = [];
        const succeededStageLabels: string[] = [];
        let userCancelled = false;
        // Local mirror of the latest statuses (the React setStateBag is
        // batched, so we can't read fresh values inside the loop). Used to
        // pass the post-run snapshot to markRemainingStagesCancelled.
        const localStatuses: Record<string, StageStatus> = { ...initialStatuses };

        try {
            for (const stage of stages) {
                if (controller.signal.aborted) {
                    userCancelled = true;
                    break;
                }
                const outcome = await runStage(stage, controller.signal);
                if (outcome.kind === 'done') {
                    succeededStageLabels.push(outcome.label);
                    localStatuses[stage.id] = 'done';
                } else if (outcome.kind === 'cancelled') {
                    userCancelled = true;
                    localStatuses[stage.id] = 'cancelled';
                    break;
                } else {
                    failedStageLabels.push(`${stage.label}: ${outcome.message}`);
                    localStatuses[stage.id] = 'failed';
                    // Keep iterating: a single stage failure must not block
                    // the remaining stages (the whole point of the staged
                    // pipeline). User-initiated stop is the only thing that
                    // breaks the loop — caught above.
                }
            }
        } finally {
            setActiveStageId(null);
            if (userCancelled) {
                markRemainingStagesCancelled(stages, localStatuses);
            }
            if (translateAbortRef.current === controller) {
                translateAbortRef.current = null;
            }
            setTranslating(false);
        }

        if (userCancelled) {
            // Don't spam an alert on a deliberate cancel — the stepper
            // already shows the cancelled stages with the right copy.
            return;
        }

        if (failedStageLabels.length > 0) {
            alert(
                `Część etapów nie powiodła się (${failedStageLabels.length}/${stages.length}):\n\n${failedStageLabels.join(
                    '\n'
                )}\n\nUkończone etapy: ${succeededStageLabels.length || 0}.\n\nMożesz ponowić każdy nieudany etap przyciskiem "Ponów" przy danym etapie.`
            );
        }
    };

    /**
     * Cancel any in-flight staged translation. Aborts the orchestrator's
     * AbortController, which cascades to the active stage's per-stage
     * controller (which then aborts the underlying fetch). The orchestrator's
     * finally-block marks any pending/active stages as `cancelled`.
     */
    const handleStopTranslation = useCallback(() => {
        if (!translateAbortRef.current) return;
        translateAbortRef.current.abort();
    }, []);

    /**
     * Run a single stage independently — used for both the first-time
     * "Uruchom" button (pending stages) and the "Ponów" retry button
     * (failed / skipped / cancelled / done stages). Uses an independent
     * AbortController so it never interferes with the staged orchestrator.
     */
    const handleRunStageIndependently = useCallback(
        async (stage: TranslationStage) => {
            if (!entityId) return;
            if (translating) return; // Guard: never run while a full run is mid-flight.

            translateAbortRef.current?.abort();
            const controller = new AbortController();
            translateAbortRef.current = controller;
            setTranslating(true);
            try {
                const outcome = await runStage(stage, controller.signal);
                if (outcome.kind === 'failed') {
                    // Surface a small targeted alert only on genuine failures.
                    // Cancel is silent — the stage badge already reflects it.
                    alert(`Etap "${stage.label}" nie powiódł się: ${outcome.message}`);
                }
            } finally {
                setActiveStageId(null);
                if (translateAbortRef.current === controller) {
                    translateAbortRef.current = null;
                }
                setTranslating(false);
            }
        },
        [entityId, translating, runStage]
    );

    const handleVerifyAutoTranslations = async () => {
        if (!entityId) return;

        const fieldsToVerify = fields
            .filter(
                (field) =>
                    autoTranslatedFlags[activeLang]?.[field.key] &&
                    !humanVerifiedFlags[activeLang]?.[field.key]
            )
            .map((field) => field.key);

        if (fieldsToVerify.length === 0) {
            alert('Brak auto-tłumaczeń wymagających weryfikacji w tym języku.');
            return;
        }

        setVerifying(true);
        try {
            const response = await adminApi.verifyTranslations(entityType, entityId, {
                lang: activeLang,
                fields: fieldsToVerify,
                verificationNotes: 'Verified in TranslationTabs',
            });

            if (!response.success) {
                throw new Error(response.error || 'Weryfikacja tłumaczeń nie powiodła się');
            }

            setHumanVerifiedFlags((prev) => ({
                ...prev,
                [activeLang]: {
                    ...(prev[activeLang] || {}),
                    ...Object.fromEntries(fieldsToVerify.map((field) => [field, true])),
                },
            }));
        } catch (error) {
            logger.error('Verification failed:', { error: error });
            const message =
                error instanceof Error ? error.message : 'Weryfikacja tłumaczeń nie powiodła się';
            alert(message);
        } finally {
            setVerifying(false);
        }
    };

    const handleSave = async () => {
        if (!entityId) return;

        setSaving(true);
        setSaveStatus('idle');
        try {
            await adminApi.saveTranslations(entityType, entityId, translations);
            setSaveStatus('success');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } catch (error) {
            logger.error('Failed to save translations:', { error: error });
            setSaveStatus('error');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } finally {
            setSaving(false);
        }
    };

    const unverifiedAutoCount = fields.filter(
        (field) =>
            autoTranslatedFlags[activeLang]?.[field.key] &&
            !humanVerifiedFlags[activeLang]?.[field.key]
    ).length;
    const hasAnyTranslation = targetLangs.some((lang) =>
        fields.some((field) => translations[lang.code]?.[field.key]?.trim())
    );
    const completedStageCount = stages.filter((stage) => stageStatuses[stage.id] === 'done').length;
    const hasStageActivity = stages.some(
        (stage) => stage.id in stageStatuses && stageStatuses[stage.id] !== 'pending'
    );

    if (loading) {
        return (
            <div className="flex items-center gap-2 py-4 text-[#5A6A7E]">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Ładowanie tłumaczeń...</span>
            </div>
        );
    }

    return (
        <div className="border border-[#DDE2E8] rounded-xl bg-[#EAF1FB]/30 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#EAF1FB] border-b border-[#DDE2E8]">
                <div className="flex items-center gap-2">
                    <Languages size={18} className="text-[#1D5394]" />
                    <span className="text-sm font-semibold text-[#1D5394]">Tłumaczenia</span>
                </div>
                <div className="flex items-center gap-2">
                    {entityId && (
                        <button
                            type="button"
                            onClick={handleAutoTranslate}
                            disabled={translating}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50"
                        >
                            {translating ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Wand2 size={14} />
                            )}
                            {translating
                                ? activeStageId
                                    ? `Etap ${Math.min(
                                          completedStageCount + 1,
                                          stages.length
                                      )}/${stages.length}…`
                                    : 'Tłumaczenie...'
                                : 'Auto-tłumacz (Hugging Face)'}
                        </button>
                    )}
                    {entityId && translating && (
                        <button
                            type="button"
                            onClick={handleStopTranslation}
                            data-testid="stop-translation"
                            aria-label="Zatrzymaj tłumaczenie"
                            title="Zatrzymaj bieżące tłumaczenie"
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-red-700 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                        >
                            <Square size={12} aria-hidden="true" />
                            Zatrzymaj
                        </button>
                    )}
                    {entityId && unverifiedAutoCount > 0 && (
                        <button
                            type="button"
                            onClick={handleVerifyAutoTranslations}
                            disabled={verifying}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#EAF6EF] text-[#0F7A52] rounded-lg border border-[#BEE6D0] hover:bg-[#DDF2E7] disabled:opacity-50"
                        >
                            {verifying ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Check size={14} />
                            )}
                            {verifying
                                ? 'Weryfikacja...'
                                : `Zweryfikuj auto (${unverifiedAutoCount})`}
                        </button>
                    )}
                    {entityId && hasAnyTranslation && (
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all disabled:opacity-50 ${
                                saveStatus === 'success'
                                    ? 'bg-green-500 text-white'
                                    : saveStatus === 'error'
                                      ? 'bg-red-500 text-white'
                                      : 'bg-white text-[#1D5394] border border-[#DDE2E8] hover:bg-[#EAF1FB]'
                            }`}
                        >
                            {saving ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : saveStatus === 'success' ? (
                                <Check size={14} />
                            ) : saveStatus === 'error' ? (
                                <AlertCircle size={14} />
                            ) : null}
                            {saving
                                ? 'Zapisywanie...'
                                : saveStatus === 'success'
                                  ? 'Zapisano!'
                                  : saveStatus === 'error'
                                    ? 'Błąd!'
                                    : 'Zapisz tłumaczenia'}
                        </button>
                    )}
                </div>
            </div>

            {entityId && stages.length > 0 && (
                <div
                    className="px-4 py-3 bg-white border-b border-[#DDE2E8]"
                    role="group"
                    aria-label="Postęp tłumaczenia"
                    data-testid="translation-stepper"
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide">
                            Walidator etapów tłumaczenia
                        </span>
                        <span className="text-xs text-[#8FA0B4] tabular-nums">
                            {translating
                                ? `Etap ${Math.min(
                                      completedStageCount + 1,
                                      stages.length
                                  )} / ${stages.length}`
                                : hasStageActivity
                                  ? `${completedStageCount} / ${stages.length} ukończono`
                                  : `${stages.length} ${stages.length === 1 ? 'etap' : 'etapów'} do wykonania`}
                        </span>
                    </div>
                    <ol className="flex items-stretch gap-1" aria-live="polite">
                        {stages.map((stage, index) => {
                            const status: StageStatus = stageStatuses[stage.id] || 'pending';
                            const isLast = index === stages.length - 1;
                            const stepNumber = index + 1;

                            const badgeBg =
                                status === 'done'
                                    ? 'bg-[#0F7A52] text-white border-[#0F7A52]'
                                    : status === 'failed'
                                      ? 'bg-red-50 text-red-700 border-red-300'
                                      : status === 'active'
                                        ? 'bg-[#1D5394] text-white border-[#1D5394]'
                                        : status === 'skipped'
                                          ? 'bg-[#F1F4F8] text-[#8FA0B4] border-[#DDE2E8]'
                                          : status === 'cancelled'
                                            ? 'bg-amber-50 text-amber-700 border-amber-300'
                                            : 'bg-white text-[#5A6A7E] border-[#DDE2E8]';
                            const labelColor =
                                status === 'done'
                                    ? 'text-[#0F7A52]'
                                    : status === 'failed'
                                      ? 'text-red-700'
                                      : status === 'active'
                                        ? 'text-[#1D5394]'
                                        : status === 'skipped'
                                          ? 'text-[#8FA0B4]'
                                          : status === 'cancelled'
                                            ? 'text-amber-700'
                                            : 'text-[#5A6A7E]';
                            const connectorColor =
                                status === 'done'
                                    ? 'bg-[#0F7A52]'
                                    : status === 'failed'
                                      ? 'bg-red-300'
                                      : status === 'cancelled'
                                        ? 'bg-amber-300'
                                        : 'bg-[#DDE2E8]';
                            const ariaCurrent = status === 'active' ? 'step' : undefined;
                            const ariaLabel = `Etap ${stepNumber} z ${stages.length}: ${stage.label} — ${
                                status === 'done'
                                    ? 'ukończony'
                                    : status === 'failed'
                                      ? 'nieudany'
                                      : status === 'active'
                                        ? 'w toku'
                                        : status === 'skipped'
                                          ? 'pominięty'
                                          : status === 'cancelled'
                                            ? 'anulowany'
                                            : 'oczekuje'
                            }`;

                            return (
                                <li
                                    key={stage.id}
                                    className="flex items-center gap-2 flex-1 min-w-0"
                                    aria-current={ariaCurrent}
                                    aria-label={ariaLabel}
                                    data-testid={`stage-${stage.id}`}
                                    data-stage-status={status}
                                >
                                    <span
                                        className={`flex items-center justify-center w-7 h-7 rounded-full border text-xs font-semibold flex-shrink-0 transition-colors ${badgeBg}`}
                                        aria-hidden="true"
                                    >
                                        {status === 'done' ? (
                                            <Check size={14} />
                                        ) : status === 'failed' ? (
                                            <AlertCircle size={14} />
                                        ) : status === 'active' ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : status === 'skipped' ? (
                                            <Circle size={10} />
                                        ) : status === 'cancelled' ? (
                                            <XCircle size={14} />
                                        ) : (
                                            stepNumber
                                        )}
                                    </span>
                                    <div className="flex flex-col min-w-0 flex-1">
                                        <span
                                            className={`text-xs font-medium truncate ${labelColor}`}
                                            title={stage.label}
                                        >
                                            {stage.label}
                                        </span>
                                        {status === 'failed' && stageErrors[stage.id] ? (
                                            <span
                                                className="text-[10px] text-red-600 truncate"
                                                title={stageErrors[stage.id]}
                                            >
                                                {stageErrors[stage.id]}
                                            </span>
                                        ) : status === 'cancelled' ? (
                                            <span
                                                className="text-[10px] text-amber-700 truncate"
                                                title={stageErrors[stage.id] || 'Anulowano'}
                                            >
                                                Anulowano
                                            </span>
                                        ) : status === 'done' ? (
                                            <span className="text-[10px] text-[#5A6A7E]">
                                                Ukończono
                                            </span>
                                        ) : status === 'active' ? (
                                            <span className="text-[10px] text-[#5A6A7E]">
                                                Tłumaczenie...
                                            </span>
                                        ) : status === 'skipped' ? (
                                            <span className="text-[10px] text-[#8FA0B4]">
                                                Pominięto
                                            </span>
                                        ) : (
                                            <span className="text-[10px] text-[#8FA0B4]">
                                                Oczekuje
                                            </span>
                                        )}
                                    </div>
                                    {status === 'pending' && (
                                        <button
                                            type="button"
                                            onClick={() => handleRunStageIndependently(stage)}
                                            disabled={translating}
                                            data-testid={`run-stage-${stage.id}`}
                                            aria-label={`Uruchom etap ${stepNumber}: ${stage.label}`}
                                            title={`Uruchom etap ${stepNumber}: ${stage.label}`}
                                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#1D5394] bg-white border border-[#1D5394]/30 rounded-md hover:bg-[#EAF1FB] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                                        >
                                            <Play size={12} aria-hidden="true" />
                                            Uruchom
                                        </button>
                                    )}
                                    {(status === 'failed' ||
                                        status === 'skipped' ||
                                        status === 'cancelled' ||
                                        status === 'done') && (
                                        <button
                                            type="button"
                                            onClick={() => handleRunStageIndependently(stage)}
                                            disabled={translating}
                                            data-testid={`retry-stage-${stage.id}`}
                                            aria-label={`Ponów etap ${stepNumber}: ${stage.label}`}
                                            title={`Ponów etap ${stepNumber}: ${stage.label}`}
                                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#1D5394] bg-white border border-[#1D5394]/30 rounded-md hover:bg-[#EAF1FB] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                                        >
                                            <RefreshCw size={12} aria-hidden="true" />
                                            Ponów
                                        </button>
                                    )}
                                    {!isLast && (
                                        <span
                                            className={`hidden md:block h-0.5 w-6 lg:w-10 rounded-full transition-colors ${connectorColor}`}
                                            aria-hidden="true"
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </div>
            )}

            {!entityId && (
                <div className="px-4 py-3 text-sm text-amber-700 bg-amber-50 border-b border-amber-200">
                    <AlertCircle size={14} className="inline mr-1" />
                    Najpierw zapisz element, aby dodać tłumaczenia.
                </div>
            )}

            {entityId && (
                <>
                    {/* Language Tabs */}
                    <div className="flex border-b border-[#DDE2E8]">
                        {targetLangs.map((lang) => {
                            const langTranslations = translations[lang.code] || {};
                            const filledCount = fields.filter((f) =>
                                langTranslations[f.key]?.trim()
                            ).length;
                            const isActive = activeLang === lang.code;

                            return (
                                <button
                                    key={lang.code}
                                    type="button"
                                    onClick={() => setActiveLang(lang.code)}
                                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 ${
                                        isActive
                                            ? 'border-[#1D5394] text-[#1D5394] bg-white'
                                            : 'border-transparent text-[#5A6A7E] hover:text-[#5A6A7E] hover:bg-white/50'
                                    }`}
                                >
                                    <span>{lang.flag}</span>
                                    <span>{lang.name}</span>
                                    {filledCount > 0 && (
                                        <span
                                            className={`text-xs px-1.5 py-0.5 rounded-full ${
                                                filledCount === fields.length
                                                    ? 'bg-[#EAF6EF] text-[#0F7A52]'
                                                    : 'bg-amber-100 text-amber-700'
                                            }`}
                                        >
                                            {filledCount}/{fields.length}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Translation Fields */}
                    <div className="p-4 space-y-3">
                        {fields.map((field) => {
                            const value = translations[activeLang]?.[field.key] || '';
                            const isAutoTranslated =
                                autoTranslatedFlags[activeLang]?.[field.key] || false;
                            const isHumanVerified =
                                humanVerifiedFlags[activeLang]?.[field.key] || false;
                            const sourceValue = sourceValues[field.key] || '';

                            return (
                                <div key={field.key}>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-medium text-[#5A6A7E]">
                                            {field.label}
                                            {isAutoTranslated && (
                                                <span className="ml-1.5 text-xs text-[#1D5394] font-normal">
                                                    (auto)
                                                </span>
                                            )}
                                            {isHumanVerified && (
                                                <span className="ml-1.5 text-xs text-[#0F7A52] font-normal">
                                                    (zweryfikowano)
                                                </span>
                                            )}
                                        </label>
                                        {sourceValue && (
                                            <span
                                                className="text-xs text-[#8FA0B4] truncate max-w-[200px]"
                                                title={sourceValue}
                                            >
                                                🇵🇱 {sourceValue.substring(0, 40)}
                                                {sourceValue.length > 40 ? '...' : ''}
                                            </span>
                                        )}
                                    </div>
                                    {field.type === 'textarea' ? (
                                        <textarea
                                            value={value}
                                            onChange={(e) =>
                                                handleFieldChange(
                                                    activeLang,
                                                    field.key,
                                                    e.target.value
                                                )
                                            }
                                            placeholder={
                                                field.placeholder ||
                                                `${field.label} (${LANGUAGES.find((l) => l.code === activeLang)?.name})`
                                            }
                                            rows={6}
                                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent ${
                                                isAutoTranslated
                                                    ? 'border-[#DDE2E8] bg-[#EAF1FB]/50'
                                                    : 'border-[#DDE2E8]'
                                            }`}
                                        />
                                    ) : (
                                        <input
                                            type="text"
                                            value={value}
                                            onChange={(e) =>
                                                handleFieldChange(
                                                    activeLang,
                                                    field.key,
                                                    e.target.value
                                                )
                                            }
                                            placeholder={
                                                field.placeholder ||
                                                `${field.label} (${LANGUAGES.find((l) => l.code === activeLang)?.name})`
                                            }
                                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent ${
                                                isAutoTranslated
                                                    ? 'border-[#DDE2E8] bg-[#EAF1FB]/50'
                                                    : 'border-[#DDE2E8]'
                                            }`}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
