'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Wand2, Check, AlertCircle, Loader2, Save } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import RichTextEditor from './RichTextEditor';
import {
    buildNewsTranslationStatus,
    getNewsTranslationTargetLanguages,
} from './newsTranslationPanel.utils';

interface NewsTranslationPanelProps {
    entityId: number | null;
    sourceValues: {
        title: string;
        excerpt: string;
        content: string;
    };
    sourceLang?: string;
    onTranslationStatusChange?: (status: TranslationStatus) => void;
}

export interface TranslationStatus {
    pl: { total: number; filled: number; complete: boolean };
    en: { total: number; filled: number; complete: boolean };
    de: { total: number; filled: number; complete: boolean };
    byLanguage: Record<string, { total: number; filled: number; complete: boolean }>;
    allComplete: boolean;
    totalFilled: number;
    totalExpected: number;
}

const FIELD_COUNT = 3; // title, excerpt, content

export default function NewsTranslationPanel({
    entityId,
    sourceValues,
    sourceLang = 'pl',
    onTranslationStatusChange,
}: NewsTranslationPanelProps) {
    const availableLanguages = useMemo(
        () => getNewsTranslationTargetLanguages(sourceLang),
        [sourceLang]
    );
    const [activeLang, setActiveLang] = useState<string>(availableLanguages[0]?.code ?? 'en');
    const [translations, setTranslations] = useState<Record<string, Record<string, string>>>({});
    const [autoFlags, setAutoFlags] = useState<Record<string, Record<string, boolean>>>({});
    const [loading, setLoading] = useState(false);
    const [translating, setTranslating] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

    useEffect(() => {
        if (availableLanguages.some((language) => language.code === activeLang)) return;
        setActiveLang(availableLanguages[0]?.code ?? 'en');
    }, [activeLang, availableLanguages]);

    useEffect(() => {
        if (!entityId) return;
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            try {
                const response = await adminApi.getTranslations('news', entityId);
                if (cancelled) return;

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
                    setAutoFlags(flags);
                }
            } catch {
                // Silent fail — translations are optional
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [entityId]);

    const translationStatus = useMemo<TranslationStatus>(() => {
        return buildNewsTranslationStatus(translations, sourceLang);
    }, [sourceLang, translations]);

    useEffect(() => {
        onTranslationStatusChange?.(translationStatus);
    }, [translationStatus, onTranslationStatusChange]);

    const handleFieldChange = useCallback((lang: string, field: string, value: string) => {
        setTranslations((prev) => ({
            ...prev,
            [lang]: { ...(prev[lang] || {}), [field]: value },
        }));
        setAutoFlags((prev) => ({
            ...prev,
            [lang]: { ...(prev[lang] || {}), [field]: false },
        }));
    }, []);

    const handleAutoTranslate = useCallback(async () => {
        if (!entityId) return;

        const fieldsToTranslate: Record<string, string> = {};
        if (sourceValues.title?.trim()) fieldsToTranslate.title = sourceValues.title;
        if (sourceValues.excerpt?.trim()) fieldsToTranslate.excerpt = sourceValues.excerpt;
        if (sourceValues.content?.trim()) fieldsToTranslate.content = sourceValues.content;

        if (Object.keys(fieldsToTranslate).length === 0) {
            return;
        }

        setTranslating(true);
        try {
            const response = await adminApi.autoTranslate(
                'news',
                entityId,
                sourceLang,
                fieldsToTranslate,
                { targetLangs: availableLanguages.map((language) => language.code) }
            );

            if (!response.success) {
                throw new Error(response.error || 'Translation failed');
            }

            if (!response.data) {
                throw new Error('No translation data returned');
            }

            const updated = { ...translations };
            const flags = { ...autoFlags };
            const errors: string[] = [];

            for (const [lang, fieldMap] of Object.entries(response.data)) {
                if (!fieldMap || typeof fieldMap !== 'object') continue;

                if ('_error' in fieldMap) {
                    errors.push(`${lang.toUpperCase()}: ${String(fieldMap._error)}`);
                    continue;
                }

                updated[lang] = { ...(updated[lang] || {}), ...fieldMap };
                flags[lang] = flags[lang] || {};
                for (const key of Object.keys(fieldMap)) {
                    flags[lang][key] = true;
                }
            }

            setTranslations(updated);
            setAutoFlags(flags);
            setSaveStatus('success');
            setTimeout(() => setSaveStatus('idle'), 3000);

            if (errors.length > 0) {
                setSaveStatus('error');
            }
        } catch {
            setSaveStatus('error');
            setTimeout(() => setSaveStatus('idle'), 4000);
        } finally {
            setTranslating(false);
        }
    }, [entityId, sourceLang, sourceValues, translations, autoFlags, availableLanguages]);

    const handleSave = useCallback(async () => {
        if (!entityId) return;

        setSaving(true);
        setSaveStatus('idle');
        try {
            await adminApi.saveTranslations('news', entityId, translations);
            setSaveStatus('success');
            setTimeout(() => setSaveStatus('idle'), 3000);
        } catch {
            setSaveStatus('error');
            setTimeout(() => setSaveStatus('idle'), 4000);
        } finally {
            setSaving(false);
        }
    }, [entityId, translations]);

    const hasAnyTranslation = useMemo(
        () =>
            Object.values(translations).some((langFields) =>
                Object.values(langFields).some((v) => v && v.trim())
            ),
        [translations]
    );

    if (loading) {
        return (
            <div className="flex items-center gap-2 py-4 text-gray-500">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Loading translations…</span>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header with AI Translate + Save */}
            <div className="flex flex-wrap items-center gap-2">
                {entityId && (
                    <button
                        type="button"
                        onClick={handleAutoTranslate}
                        disabled={translating || !sourceValues.content?.trim()}
                        className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        title={`Translate saved article to ${availableLanguages.map((language) => language.name).join(' and ')}`}
                    >
                        {translating ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Wand2 size={14} />
                        )}
                        {translating ? 'Translating…' : 'AI Translate'}
                    </button>
                )}
                {entityId && hasAnyTranslation && (
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-all disabled:opacity-50 ${
                            saveStatus === 'success'
                                ? 'bg-green-500 text-white'
                                : saveStatus === 'error'
                                  ? 'bg-red-500 text-white'
                                  : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200'
                        }`}
                    >
                        {saving ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : saveStatus === 'success' ? (
                            <Check size={14} />
                        ) : saveStatus === 'error' ? (
                            <AlertCircle size={14} />
                        ) : (
                            <Save size={14} />
                        )}
                        {saving
                            ? 'Saving…'
                            : saveStatus === 'success'
                              ? 'Saved!'
                              : saveStatus === 'error'
                                ? 'Error'
                                : 'Save Translations'}
                    </button>
                )}
            </div>

            {!entityId && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    Save the article first to enable translations.
                </div>
            )}

            {entityId && (
                <>
                    {/* Language Tabs */}
                    <div className="flex border-b border-gray-200 dark:border-gray-700">
                        {availableLanguages.map((lang) => {
                            const status = translationStatus.byLanguage[lang.code];
                            const isActive = activeLang === lang.code;
                            const s =
                                typeof status === 'object' && 'filled' in status ? status : null;

                            return (
                                <button
                                    key={lang.code}
                                    type="button"
                                    onClick={() => setActiveLang(lang.code)}
                                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 ${
                                        isActive
                                            ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
                                    }`}
                                >
                                    <span>{lang.flag}</span>
                                    <span>{lang.name}</span>
                                    {s && s.filled > 0 && (
                                        <span
                                            className={`text-xs px-1.5 py-0.5 rounded-full ${
                                                s.complete
                                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                            }`}
                                        >
                                            {s.filled}/{s.total || FIELD_COUNT}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Translation Fields */}
                    <div className="space-y-4">
                        {/* Title */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Title
                                    {autoFlags[activeLang]?.title && (
                                        <span className="ml-1.5 text-xs text-blue-600 dark:text-blue-400 font-normal">
                                            (auto)
                                        </span>
                                    )}
                                </label>
                                {sourceValues.title && (
                                    <span
                                        className="text-xs text-gray-400 truncate max-w-[200px]"
                                        title={sourceValues.title}
                                    >
                                        🇵🇱 {sourceValues.title.substring(0, 40)}
                                        {sourceValues.title.length > 40 ? '…' : ''}
                                    </span>
                                )}
                            </div>
                            <input
                                type="text"
                                value={translations[activeLang]?.title || ''}
                                onChange={(e) =>
                                    handleFieldChange(activeLang, 'title', e.target.value)
                                }
                                placeholder={`Article title (${activeLang === 'en' ? 'English' : 'German'})`}
                                className={`w-full rounded-md border px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:bg-gray-800 dark:text-gray-100 ${
                                    autoFlags[activeLang]?.title
                                        ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-900/20'
                                        : 'border-gray-200 dark:border-gray-600'
                                }`}
                            />
                        </div>

                        {/* Excerpt */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Excerpt
                                    {autoFlags[activeLang]?.excerpt && (
                                        <span className="ml-1.5 text-xs text-blue-600 dark:text-blue-400 font-normal">
                                            (auto)
                                        </span>
                                    )}
                                </label>
                            </div>
                            <textarea
                                value={translations[activeLang]?.excerpt || ''}
                                onChange={(e) =>
                                    handleFieldChange(activeLang, 'excerpt', e.target.value)
                                }
                                placeholder={`Brief summary (${activeLang === 'en' ? 'English' : 'German'})`}
                                rows={5}
                                className={`w-full resize-y rounded-md border px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 dark:bg-gray-800 dark:text-gray-100 ${
                                    autoFlags[activeLang]?.excerpt
                                        ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-900/20'
                                        : 'border-gray-200 dark:border-gray-600'
                                }`}
                            />
                        </div>

                        {/* Content - Rich Text */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Content
                                    {autoFlags[activeLang]?.content && (
                                        <span className="ml-1.5 text-xs text-blue-600 dark:text-blue-400 font-normal">
                                            (auto)
                                        </span>
                                    )}
                                </label>
                            </div>
                            <div
                                className={`rounded-md border ${
                                    autoFlags[activeLang]?.content
                                        ? 'border-blue-200 dark:border-blue-800'
                                        : 'border-gray-200 dark:border-gray-600'
                                }`}
                            >
                                <RichTextEditor
                                    value={translations[activeLang]?.content || ''}
                                    onChange={(html) =>
                                        handleFieldChange(activeLang, 'content', html)
                                    }
                                    placeholder={`Article content (${activeLang === 'en' ? 'English' : 'German'})…`}
                                />
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
