'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '@/services/adminApi';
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
    const [loading, setLoading] = useState(false);
    const [translating, setTranslating] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

    // Load existing translations when entityId changes
    useEffect(() => {
        if (!entityId) return;

        const loadTranslations = async () => {
            setLoading(true);
            try {
                const response = await adminApi.getTranslations(entityType, entityId);
                if (response.data) {
                    const loaded: Record<string, Record<string, string>> = {};
                    const flags: Record<string, Record<string, boolean>> = {};

                    for (const [lang, fieldMap] of Object.entries(response.data)) {
                        loaded[lang] = {};
                        flags[lang] = {};
                        for (const [field, info] of Object.entries(fieldMap)) {
                            loaded[lang][field] = info.value;
                            flags[lang][field] = info.auto_translated;
                        }
                    }

                    setTranslations(loaded);
                    setAutoTranslatedFlags(flags);
                }
            } catch (error) {
                console.error('Failed to load translations:', error);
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
            const response = await adminApi.autoTranslate(
                entityType,
                entityId,
                sourceLang,
                fieldsToTranslate
            );

            if (response.data) {
                const updated = { ...translations };
                const flags = { ...autoTranslatedFlags };

                for (const [lang, fieldMap] of Object.entries(response.data)) {
                    if (typeof fieldMap === 'object' && !('_error' in fieldMap)) {
                        updated[lang] = { ...(updated[lang] || {}), ...fieldMap };
                        flags[lang] = flags[lang] || {};
                        for (const key of Object.keys(fieldMap)) {
                            flags[lang][key] = true;
                        }
                    }
                }

                setTranslations(updated);
                setAutoTranslatedFlags(flags);
                onTranslationsChange?.(updated);
            }
        } catch (error) {
            console.error('Auto-translate failed:', error);
            alert('Automatyczne tłumaczenie nie powiodło się. Sprawdź klucz API Gemini.');
        } finally {
            setTranslating(false);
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
            console.error('Failed to save translations:', error);
            setSaveStatus('error');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } finally {
            setSaving(false);
        }
    };

    const targetLangs = LANGUAGES.filter((l) => l.code !== sourceLang);
    const hasAnyTranslation = Object.values(translations).some((langFields) =>
        Object.values(langFields).some((v) => v && v.trim())
    );

    if (loading) {
        return (
            <div className="flex items-center gap-2 py-4 text-gray-500">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Ładowanie tłumaczeń...</span>
            </div>
        );
    }

    return (
        <div className="border border-purple-200 rounded-xl bg-purple-50/30 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-purple-50 border-b border-purple-200">
                <div className="flex items-center gap-2">
                    <Languages size={18} className="text-purple-600" />
                    <span className="text-sm font-semibold text-purple-800">Tłumaczenia</span>
                </div>
                <div className="flex items-center gap-2">
                    {entityId && (
                        <button
                            type="button"
                            onClick={handleAutoTranslate}
                            disabled={translating}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-lg hover:from-purple-600 hover:to-indigo-600 transition-all disabled:opacity-50"
                        >
                            {translating ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Wand2 size={14} />
                            )}
                            {translating ? 'Tłumaczenie...' : 'Auto-tłumacz (Gemini)'}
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
                                      : 'bg-white text-purple-700 border border-purple-300 hover:bg-purple-100'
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
                    <div className="flex border-b border-purple-200">
                        {targetLangs.map((lang) => {
                            const langTranslations = translations[lang.code] || {};
                            const filledCount = Object.values(langTranslations).filter(
                                (v) => v && v.trim()
                            ).length;
                            const isActive = activeLang === lang.code;

                            return (
                                <button
                                    key={lang.code}
                                    type="button"
                                    onClick={() => setActiveLang(lang.code)}
                                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 ${
                                        isActive
                                            ? 'border-purple-600 text-purple-700 bg-white'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-white/50'
                                    }`}
                                >
                                    <span>{lang.flag}</span>
                                    <span>{lang.name}</span>
                                    {filledCount > 0 && (
                                        <span
                                            className={`text-xs px-1.5 py-0.5 rounded-full ${
                                                filledCount === fields.length
                                                    ? 'bg-green-100 text-green-700'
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
                            const sourceValue = sourceValues[field.key] || '';

                            return (
                                <div key={field.key}>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-medium text-gray-600">
                                            {field.label}
                                            {isAutoTranslated && (
                                                <span className="ml-1.5 text-xs text-purple-500 font-normal">
                                                    (auto)
                                                </span>
                                            )}
                                        </label>
                                        {sourceValue && (
                                            <span
                                                className="text-xs text-gray-400 truncate max-w-[200px]"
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
                                            rows={3}
                                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                                                isAutoTranslated
                                                    ? 'border-purple-300 bg-purple-50/50'
                                                    : 'border-gray-200'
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
                                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                                                isAutoTranslated
                                                    ? 'border-purple-300 bg-purple-50/50'
                                                    : 'border-gray-200'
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
