import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AdminApiError, adminApi } from '../../services/adminApi';
import { Languages, Wand2, Check, AlertCircle, Loader2, Circle } from 'lucide-react';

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
// user gets per-stage progress feedback in the 1–4 step validator.
const FAQ_FIELD_PATTERN = /^sec__.+__faq_\d+__[qa]$/;

type StageKind = 'content' | 'faq';
type StageStatus = 'pending' | 'active' | 'done' | 'failed' | 'skipped';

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

    const targetLangs = useMemo(
        () => LANGUAGES.filter((l) => l.code !== sourceLang),
        [sourceLang]
    );

    // 1–4 step plan. For PL → (EN + DE) procedures the user gets exactly four
    // stages: EN content, EN FAQ, DE content, DE FAQ. For non-FAQ entities
    // (news, staff, …) the FAQ stages are simply omitted, so e.g. news still
    // gets a clean two-stage plan.
    const stages = useMemo<TranslationStage[]>(() => {
        const filledFields = fields.filter((field) => {
            const value = sourceValues[field.key];
            return typeof value === 'string' && value.trim().length > 0;
        });
        if (filledFields.length === 0) return [];

        const contentKeys = filledFields
            .filter((f) => !FAQ_FIELD_PATTERN.test(f.key))
            .map((f) => f.key);
        const faqKeys = filledFields
            .filter((f) => FAQ_FIELD_PATTERN.test(f.key))
            .map((f) => f.key);

        const result: TranslationStage[] = [];
        for (const lang of targetLangs) {
            if (contentKeys.length > 0) {
                result.push({
                    id: `${lang.code}-content`,
                    targetLang: lang.code,
                    targetLangName: lang.name,
                    targetLangFlag: lang.flag,
                    kind: 'content',
                    label: `${lang.flag} ${lang.name} — treść`,
                    fieldKeys: contentKeys,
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

        try {
            for (const stage of stages) {
                if (controller.signal.aborted) break;

                setActiveStageId(stage.id);
                setStageStatuses((prev) => ({ ...prev, [stage.id]: 'active' }));

                const stageFields: Record<string, string> = {};
                for (const key of stage.fieldKeys) {
                    const value = sourceValues[key];
                    if (typeof value === 'string' && value.trim()) {
                        stageFields[key] = value;
                    }
                }

                if (Object.keys(stageFields).length === 0) {
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'skipped' }));
                    continue;
                }

                let stageTimeoutId: ReturnType<typeof setTimeout> | null = null;
                try {
                    // Per-stage Promise.race. The race is kept (existing test
                    // assertion) AND the timeout aborts the underlying fetch
                    // so the server-side budget is freed up immediately.
                    const stageTimeoutPromise = new Promise<never>((_, reject) => {
                        stageTimeoutId = setTimeout(() => {
                            controller.abort();
                            reject(
                                new Error(
                                    `Etap "${stage.label}" przekroczył ${STAGE_TIMEOUT_MS / 1000} s — spróbuj ponownie lub zmniejsz liczbę pól.`
                                )
                            );
                        }, STAGE_TIMEOUT_MS);
                    });

                    const response = (await Promise.race([
                        adminApi.autoTranslate(
                            entityType,
                            entityId,
                            sourceLang,
                            stageFields,
                            {
                                signal: controller.signal,
                                targetLangs: [stage.targetLang],
                            }
                        ),
                        stageTimeoutPromise,
                    ])) as Awaited<ReturnType<typeof adminApi.autoTranslate>>;

                    if (!response.success) {
                        throw new Error(
                            response.error || 'Automatyczne tłumaczenie nie powiodło się'
                        );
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
                        failedStageLabels.push(`${stage.label}: ${errMsg}`);
                        continue;
                    }

                    const stageMap = langData as Record<string, string>;
                    const translatedKeys = Object.keys(stageMap);
                    if (translatedKeys.length === 0) {
                        setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                        setStageErrors((prev) => ({
                            ...prev,
                            [stage.id]: 'Serwer nie zwrócił przetłumaczonych pól.',
                        }));
                        failedStageLabels.push(`${stage.label}: brak pól`);
                        continue;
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
                    succeededStageLabels.push(stage.label);
                } catch (stageError) {
                    if (
                        stageError instanceof DOMException &&
                        stageError.name === 'AbortError'
                    ) {
                        setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                        setStageErrors((prev) => ({
                            ...prev,
                            [stage.id]: 'Etap anulowany.',
                        }));
                        // If the user closed the editor, stop the whole run.
                        if (controller.signal.aborted) break;
                        continue;
                    }
                    const message =
                        stageError instanceof Error
                            ? stageError.message
                            : 'Etap nie powiódł się';
                    setStageStatuses((prev) => ({ ...prev, [stage.id]: 'failed' }));
                    setStageErrors((prev) => ({ ...prev, [stage.id]: message }));
                    failedStageLabels.push(`${stage.label}: ${message}`);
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
                } finally {
                    if (stageTimeoutId !== null) {
                        clearTimeout(stageTimeoutId);
                    }
                }
            }
        } finally {
            setActiveStageId(null);
            if (translateAbortRef.current === controller) {
                translateAbortRef.current = null;
            }
            setTranslating(false);
        }

        if (failedStageLabels.length > 0) {
            alert(
                `Część etapów nie powiodła się (${failedStageLabels.length}/${stages.length}):\n\n${failedStageLabels.join(
                    '\n'
                )}\n\nUkończone etapy: ${succeededStageLabels.length || 0}.`
            );
        }
    };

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
    const completedStageCount = stages.filter(
        (stage) => stageStatuses[stage.id] === 'done'
    ).length;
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
                            const status: StageStatus =
                                stageStatuses[stage.id] || 'pending';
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
                                          : 'text-[#5A6A7E]';
                            const connectorColor =
                                status === 'done'
                                    ? 'bg-[#0F7A52]'
                                    : status === 'failed'
                                      ? 'bg-red-300'
                                      : 'bg-[#DDE2E8]';
                            const ariaCurrent =
                                status === 'active' ? 'step' : undefined;
                            const ariaLabel = `Etap ${stepNumber} z ${stages.length}: ${stage.label} — ${
                                status === 'done'
                                    ? 'ukończony'
                                    : status === 'failed'
                                      ? 'nieudany'
                                      : status === 'active'
                                        ? 'w toku'
                                        : status === 'skipped'
                                          ? 'pominięty'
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
