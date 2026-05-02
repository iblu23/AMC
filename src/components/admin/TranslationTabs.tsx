import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback } from 'react';
import { AdminApiError, adminApi } from '../../services/adminApi';
import { Languages, Wand2, Check, AlertCircle, Loader2 } from 'lucide-react';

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

    const handleAutoTranslate = async () => {
        if (!entityId) return;

        // Collect source fields that have values
        const fieldsToTranslate: Record<string, string> = {};
        for (const field of fields) {
            const val = sourceValues[field.key];
            if (val && val.trim()) {
                fieldsToTranslate[field.key] = val;
            }
        }

        if (Object.keys(fieldsToTranslate).length === 0) {
            alert('Brak treści do przetłumaczenia. Najpierw wypełnij pola w języku źródłowym.');
            return;
        }

        setTranslating(true);
        try {
            // Race against a 90-second client-side timeout to prevent
            // the button appearing stuck when HuggingFace is slow/rate-limited.
            const TRANSLATE_TIMEOUT_MS = 90_000;
            const timeoutPromise = new Promise<never>((_, reject) =>
                setTimeout(
                    () =>
                        reject(
                            new Error(
                                'Przekroczono czas oczekiwania na odpowiedź serwera tłumaczeń. Sprawdź klucz API Hugging Face i spróbuj ponownie.'
                            )
                        ),
                    TRANSLATE_TIMEOUT_MS
                )
            );
            const response = (await Promise.race([
                adminApi.autoTranslate(entityType, entityId, sourceLang, fieldsToTranslate),
                timeoutPromise,
            ])) as Awaited<ReturnType<typeof adminApi.autoTranslate>>;

            if (!response.success) {
                throw new Error(response.error || 'Automatyczne tłumaczenie nie powiodło się');
            }

            if (!response.data) {
                throw new Error('Brak danych tłumaczenia w odpowiedzi serwera');
            }

            const updated = { ...translations };
            const flags = { ...autoTranslatedFlags };
            const verified = { ...humanVerifiedFlags };
            const translationErrors: string[] = [];
            let translatedFieldsCount = 0;

            for (const [lang, fieldMap] of Object.entries(response.data)) {
                if (!fieldMap || typeof fieldMap !== 'object') {
                    continue;
                }

                if ('_error' in fieldMap) {
                    translationErrors.push(`${lang.toUpperCase()}: ${String(fieldMap._error)}`);
                    continue;
                }

                updated[lang] = { ...(updated[lang] || {}), ...fieldMap };
                flags[lang] = flags[lang] || {};
                verified[lang] = verified[lang] || {};
                for (const key of Object.keys(fieldMap)) {
                    flags[lang][key] = true;
                    verified[lang][key] = false;
                    translatedFieldsCount += 1;
                }
            }

            if (translatedFieldsCount === 0) {
                if (translationErrors.length > 0) {
                    throw new Error(translationErrors.join('\n'));
                }
                throw new Error('Nie wygenerowano tłumaczeń dla wybranych pól');
            }

            setTranslations(updated);
            setAutoTranslatedFlags(flags);
            setHumanVerifiedFlags(verified);
            onTranslationsChange?.(updated);

            if (translationErrors.length > 0) {
                alert(`Część tłumaczeń nie powiodła się:\n\n${translationErrors.join('\n')}`);
            }
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Automatyczne tłumaczenie nie powiodło się';

            // Timeout is already surfaced via the alert below — skip console noise.
            // Only log unexpected (non-timeout) failures so developers notice real bugs.
            const isTimeoutError = /timeout|czas oczekiwania/i.test(message);
            if (!isTimeoutError) {
                logger.debug('Auto-translate failed', {
                    operation: 'auto-translate',
                    errorMessage: message,
                });
            }

            alert(`Automatyczne tłumaczenie nie powiodło się.\n\n${message}`);
        } finally {
            setTranslating(false);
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

    const targetLangs = LANGUAGES.filter((l) => l.code !== sourceLang);
    const unverifiedAutoCount = fields.filter(
        (field) =>
            autoTranslatedFlags[activeLang]?.[field.key] &&
            !humanVerifiedFlags[activeLang]?.[field.key]
    ).length;
    const hasAnyTranslation = targetLangs.some((lang) =>
        fields.some((field) => translations[lang.code]?.[field.key]?.trim())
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
                            {translating ? 'Tłumaczenie...' : 'Auto-tłumacz (Hugging Face)'}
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
