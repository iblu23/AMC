'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Globe2, RefreshCw, Save, Sparkles, Wand2 } from 'lucide-react';

import { logger } from '@/lib/client-logger';
import {
    buildDefaultHreflangOverrides,
    buildDefaultPriceListJsonLd,
    createEmptyPriceListSeoConfig,
    normalizePriceListSeoConfig,
    parseHreflangOverrides,
    parseJsonLdOverride,
    PRICE_LIST_CANONICAL_PATH,
    PRICE_LIST_SEO_LOCALES,
    type PriceListSeoConfig as PriceListSeoConfigData,
    type PriceListSeoLocale,
    type PriceListSeoLocaleOverride,
} from '@/lib/priceListSeoConfig';
import { adminApi, type LocalSeoAiGeneratedFields } from '@/services/adminApi';

type Status =
    | { state: 'idle' }
    | { state: 'loading' }
    | { state: 'saving' }
    | { state: 'ai'; locale: PriceListSeoLocale }
    | { state: 'error'; message: string }
    | { state: 'saved' };

const LOCALE_LABELS: Record<string, string> = {
    pl: 'Polski (pl)',
    en: 'English (en)',
    de: 'Deutsch (de)',
};

const SITE_URL =
    (typeof process !== 'undefined' &&
        (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL)) ||
    'https://artmedicalcenter.com';

const SITE_NAME =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SITE_NAME) || 'Art Medical Center';

function prettyJson(value: unknown): string {
    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return '';
    }
}

function stringifyAiJsonPayload(value: unknown): string {
    if (value == null) return '';
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return '';
        try {
            return JSON.stringify(JSON.parse(trimmed), null, 2);
        } catch {
            return trimmed;
        }
    }
    return prettyJson(value);
}

function extractLocale(input: string): PriceListSeoLocale {
    const normalized = (input || '').trim().toLowerCase();
    return PRICE_LIST_SEO_LOCALES.includes(normalized) ? normalized : 'pl';
}

export interface PriceListSeoConfigPanelProps {
    /** When false, renders a read-only notice instead of the editor. */
    canManage?: boolean;
}

/**
 * Admin panel for managing SEO (JSON-LD + hreflang + meta overrides) of the
 * `/cennik` marketing price list page.
 *
 * Flow:
 *  1. Loads the current config from `GET /api/admin/page-seo/cennik`.
 *  2. Lets admins edit per-locale meta fields, the JSON-LD block and the
 *     hreflang override map in live-validating textareas.
 *  3. Provides "Inject default" helpers that seed sensible boilerplate, plus
 *     per-locale "Generate with AI" buttons that call
 *     `/api/ai/local-seo-assist` and merge the response into the current
 *     draft.
 *  4. Saves the draft via `PUT /api/admin/page-seo/cennik` — persisted data
 *     is read server-side by the `/cennik` page during SSR.
 */
export default function PriceListSeoConfig({ canManage = true }: PriceListSeoConfigPanelProps) {
    const [config, setConfig] = useState<PriceListSeoConfigData>(() => createEmptyPriceListSeoConfig());
    const [activeLocale, setActiveLocale] = useState<PriceListSeoLocale>(
        () => PRICE_LIST_SEO_LOCALES[0] ?? 'pl'
    );
    const [status, setStatus] = useState<Status>({ state: 'loading' });
    const [expanded, setExpanded] = useState(true);

    const reload = useCallback(async () => {
        setStatus({ state: 'loading' });
        try {
            const res = await adminApi.getPriceListSeoConfig();
            const loaded = res.data?.config
                ? normalizePriceListSeoConfig(res.data.config)
                : createEmptyPriceListSeoConfig();
            setConfig(loaded);
            setStatus({ state: 'idle' });
        } catch (error) {
            logger.error('Failed to load price list SEO config', { error });
            const message = error instanceof Error ? error.message : 'Unable to load SEO config';
            setStatus({ state: 'error', message });
        }
    }, []);

    useEffect(() => {
        if (canManage) void reload();
        else setStatus({ state: 'idle' });
    }, [canManage, reload]);

    const jsonLdValidity = useMemo(() => {
        if (!config.jsonLd.trim()) return { valid: true, empty: true } as const;
        return {
            valid: parseJsonLdOverride(config.jsonLd) !== null,
            empty: false,
        } as const;
    }, [config.jsonLd]);

    const hreflangValidity = useMemo(() => {
        if (!config.hreflangOverrides.trim()) return { valid: true, empty: true } as const;
        return {
            valid: parseHreflangOverrides(config.hreflangOverrides) !== null,
            empty: false,
        } as const;
    }, [config.hreflangOverrides]);

    const disableInputs = !canManage || status.state === 'loading' || status.state === 'saving';

    const updateLocaleField = useCallback(
        (locale: PriceListSeoLocale, field: keyof PriceListSeoLocaleOverride, value: string) => {
            setConfig((prev) => ({
                ...prev,
                perLocale: {
                    ...prev.perLocale,
                    [locale]: {
                        ...prev.perLocale[locale],
                        [field]: value,
                    },
                },
            }));
        },
        []
    );

    const handleInjectDefaultJsonLd = useCallback(() => {
        const localeOverride = config.perLocale[activeLocale];
        const fallbackTitle = `Cennik zabiegów medycyny estetycznej — ${SITE_NAME}`;
        const fallbackDescription =
            'Transparentny cennik procedur medycyny estetycznej, chirurgii plastycznej i konsultacji lekarskich w Art Medical Center.';
        const defaults = buildDefaultPriceListJsonLd({
            siteUrl: SITE_URL,
            siteName: SITE_NAME,
            clinicName: SITE_NAME,
            locale: activeLocale,
            title: localeOverride?.title?.trim() || fallbackTitle,
            description: localeOverride?.description?.trim() || fallbackDescription,
        });
        setConfig((prev) => ({ ...prev, jsonLd: prettyJson(defaults) }));
    }, [activeLocale, config.perLocale]);

    const handleInjectDefaultHreflang = useCallback(() => {
        const defaults = buildDefaultHreflangOverrides(SITE_URL);
        setConfig((prev) => ({ ...prev, hreflangOverrides: prettyJson(defaults) }));
    }, []);

    const handleFormatJsonLd = useCallback(() => {
        setConfig((prev) => {
            const parsed = parseJsonLdOverride(prev.jsonLd);
            if (parsed === null) return prev;
            return { ...prev, jsonLd: prettyJson(parsed) };
        });
    }, []);

    const handleFormatHreflang = useCallback(() => {
        setConfig((prev) => {
            const parsed = parseHreflangOverrides(prev.hreflangOverrides);
            if (parsed === null) return prev;
            return { ...prev, hreflangOverrides: prettyJson(parsed) };
        });
    }, []);

    const handleGenerateWithAi = useCallback(
        async (locale: PriceListSeoLocale) => {
            if (!canManage) return;
            setStatus({ state: 'ai', locale });
            try {
                const localeOverride = config.perLocale[locale];
                const res = await adminApi.generateLocalSeoWithAi({
                    context: {
                        entityType: 'patient_content',
                        entityName: 'Marketing price list page',
                        entitySlug: 'cennik',
                        locationName: 'Warszawa',
                        country: 'PL',
                    },
                    data: {
                        titleVariant: localeOverride?.title || '',
                        descriptionVariant: localeOverride?.description || '',
                        contentVariant: localeOverride?.keywords || '',
                        canonicalUrl: `${SITE_URL.replace(/\/+$/, '')}/${locale}${PRICE_LIST_CANONICAL_PATH}`,
                        isCanonical: true,
                        isPublished: true,
                        schemaMarkup: parseJsonLdOverride(config.jsonLd) ?? undefined,
                        hreflangOverrides:
                            parseHreflangOverrides(config.hreflangOverrides) ?? undefined,
                    },
                    lang: extractLocale(locale) as 'pl' | 'en' | 'de',
                });

                const generated: LocalSeoAiGeneratedFields | undefined = res.data?.generated;
                if (!generated) throw new Error('Empty AI response');

                setConfig((prev) => {
                    const nextPerLocale = { ...prev.perLocale };
                    nextPerLocale[locale] = {
                        title: generated.titleVariant || prev.perLocale[locale]?.title || '',
                        description:
                            generated.descriptionVariant ||
                            prev.perLocale[locale]?.description ||
                            '',
                        keywords: generated.contentVariant || prev.perLocale[locale]?.keywords || '',
                    };

                    const nextJsonLd =
                        generated.schemaMarkup !== undefined && generated.schemaMarkup !== null
                            ? stringifyAiJsonPayload(generated.schemaMarkup)
                            : prev.jsonLd;
                    const nextHreflang =
                        generated.hreflangOverrides !== undefined &&
                        generated.hreflangOverrides !== null
                            ? stringifyAiJsonPayload(generated.hreflangOverrides)
                            : prev.hreflangOverrides;

                    return {
                        ...prev,
                        perLocale: nextPerLocale,
                        jsonLd: nextJsonLd,
                        hreflangOverrides: nextHreflang,
                    };
                });
                setStatus({ state: 'idle' });
            } catch (error) {
                logger.error('AI generation failed for price list SEO', { error, locale });
                const message = error instanceof Error ? error.message : 'AI generation failed';
                setStatus({ state: 'error', message });
            }
        },
        [canManage, config.hreflangOverrides, config.jsonLd, config.perLocale]
    );

    const handleSave = useCallback(async () => {
        if (!canManage) return;
        if (!jsonLdValidity.valid) {
            setStatus({
                state: 'error',
                message: 'JSON-LD contains invalid JSON — fix or clear it before saving.',
            });
            return;
        }
        if (!hreflangValidity.valid) {
            setStatus({
                state: 'error',
                message:
                    'Hreflang overrides must be a JSON object of { "hreflang": "https://…" } entries.',
            });
            return;
        }

        setStatus({ state: 'saving' });
        try {
            const res = await adminApi.updatePriceListSeoConfig(config);
            if (res.data?.config) {
                setConfig(normalizePriceListSeoConfig(res.data.config));
            }
            setStatus({ state: 'saved' });
            setTimeout(() => {
                setStatus((current) => (current.state === 'saved' ? { state: 'idle' } : current));
            }, 2_500);
        } catch (error) {
            logger.error('Failed to save price list SEO config', { error });
            const message = error instanceof Error ? error.message : 'Save failed';
            setStatus({ state: 'error', message });
        }
    }, [canManage, config, hreflangValidity.valid, jsonLdValidity.valid]);

    if (!canManage) {
        return (
            <div className="rounded-xl border border-[#E8ECF0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#5A6A7E]">
                Konfiguracja SEO strony /cennik jest dostępna tylko dla administratorów.
            </div>
        );
    }

    const localeLabel = LOCALE_LABELS[activeLocale] ?? activeLocale;
    const aiBusy = status.state === 'ai';
    const aiLocale = status.state === 'ai' ? status.locale : null;

    return (
        <section
            aria-label="SEO strony /cennik"
            className="rounded-2xl border border-[#E8ECF0] bg-white shadow-sm"
        >
            <header className="flex flex-col gap-3 border-b border-[#E8ECF0] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF1FB] text-[#1D5394]">
                        <Globe2 size={18} />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-[#1A2332]">
                            SEO strony /cennik — JSON-LD, hreflang i meta
                        </h3>
                        <p className="text-xs text-[#5A6A7E]">
                            Edytuj wygenerowane przez AI dane strukturalne oraz nadpisania
                            hreflang dla marketingowej strony cennika. Zapisane wartości są
                            automatycznie renderowane przy SSR.
                        </p>
                        {config.updatedAt && (
                            <p className="mt-1 text-[11px] uppercase tracking-wide text-[#8FA0B4]">
                                Ostatnia aktualizacja:{' '}
                                {new Date(config.updatedAt).toLocaleString('pl-PL')}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void reload()}
                        disabled={disableInputs}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8ECF0] bg-[#F0F4F8] px-3 py-1.5 text-xs font-medium text-[#5A6A7E] transition hover:bg-[#E8ECF0] disabled:opacity-50"
                    >
                        <RefreshCw size={14} /> Odśwież
                    </button>
                    <button
                        type="button"
                        onClick={() => setExpanded((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8ECF0] bg-[#F0F4F8] px-3 py-1.5 text-xs font-medium text-[#5A6A7E] transition hover:bg-[#E8ECF0]"
                    >
                        {expanded ? 'Zwiń' : 'Rozwiń'}
                    </button>
                </div>
            </header>

            {expanded && (
                <div className="space-y-5 px-4 py-4">
                    {/* Locale tabs */}
                    <div className="flex flex-wrap gap-2">
                        {PRICE_LIST_SEO_LOCALES.map((locale) => {
                            const label = LOCALE_LABELS[locale] ?? locale;
                            const selected = activeLocale === locale;
                            return (
                                <button
                                    key={locale}
                                    type="button"
                                    onClick={() => setActiveLocale(locale)}
                                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                                        selected
                                            ? 'border-[#1D5394] bg-[#1D5394] text-white shadow-sm'
                                            : 'border-[#E8ECF0] bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E8ECF0]'
                                    }`}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Per-locale meta fields */}
                    <div className="grid gap-3 rounded-xl border border-[#E8ECF0] bg-[#F8FAFC] p-4">
                        <div className="flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-[#1A2332]">
                                Meta — {localeLabel}
                            </h4>
                            <button
                                type="button"
                                onClick={() => void handleGenerateWithAi(activeLocale)}
                                disabled={disableInputs || aiBusy}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0F5] bg-[#EAF1FB] px-3 py-1.5 text-xs font-medium text-[#1D5394] transition hover:bg-[#DAE7F5] disabled:opacity-50"
                            >
                                <Sparkles
                                    size={14}
                                    className={aiLocale === activeLocale ? 'animate-pulse' : ''}
                                />
                                {aiLocale === activeLocale
                                    ? 'Generuję…'
                                    : `Generuj z AI (${activeLocale})`}
                            </button>
                        </div>

                        <label className="flex flex-col gap-1 text-xs text-[#5A6A7E]">
                            <span className="font-medium text-[#1A2332]">Tytuł</span>
                            <input
                                type="text"
                                maxLength={200}
                                disabled={disableInputs}
                                value={config.perLocale[activeLocale]?.title ?? ''}
                                onChange={(event) =>
                                    updateLocaleField(activeLocale, 'title', event.target.value)
                                }
                                placeholder="np. Cennik zabiegów medycyny estetycznej — Art Medical Center"
                                className="w-full rounded-lg border border-[#E8ECF0] bg-white px-3 py-2 text-sm text-[#1A2332] shadow-inner focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]/50 disabled:opacity-50"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs text-[#5A6A7E]">
                            <span className="font-medium text-[#1A2332]">Opis (meta description)</span>
                            <textarea
                                rows={3}
                                maxLength={400}
                                disabled={disableInputs}
                                value={config.perLocale[activeLocale]?.description ?? ''}
                                onChange={(event) =>
                                    updateLocaleField(
                                        activeLocale,
                                        'description',
                                        event.target.value
                                    )
                                }
                                placeholder="Opis strony cennika dla wyszukiwarek (maks. 160 znaków)."
                                className="w-full rounded-lg border border-[#E8ECF0] bg-white px-3 py-2 text-sm text-[#1A2332] shadow-inner focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]/50 disabled:opacity-50"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs text-[#5A6A7E]">
                            <span className="font-medium text-[#1A2332]">Słowa kluczowe</span>
                            <input
                                type="text"
                                maxLength={600}
                                disabled={disableInputs}
                                value={config.perLocale[activeLocale]?.keywords ?? ''}
                                onChange={(event) =>
                                    updateLocaleField(activeLocale, 'keywords', event.target.value)
                                }
                                placeholder="cennik, medycyna estetyczna, botoks, ceny zabiegów"
                                className="w-full rounded-lg border border-[#E8ECF0] bg-white px-3 py-2 text-sm text-[#1A2332] shadow-inner focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]/50 disabled:opacity-50"
                            />
                        </label>
                    </div>

                    {/* JSON-LD editor */}
                    <div className="grid gap-2 rounded-xl border border-[#E8ECF0] bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#1A2332]">
                                JSON-LD Schema (
                                <code className="text-xs font-normal">CollectionPage</code>)
                            </h4>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleInjectDefaultJsonLd}
                                    disabled={disableInputs}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0F5] bg-[#EAF1FB] px-3 py-1.5 text-xs font-medium text-[#1D5394] transition hover:bg-[#DAE7F5] disabled:opacity-50"
                                >
                                    <Wand2 size={14} /> Wstaw domyślny JSON-LD
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFormatJsonLd}
                                    disabled={disableInputs || !jsonLdValidity.valid || jsonLdValidity.empty}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8ECF0] bg-[#F0F4F8] px-3 py-1.5 text-xs font-medium text-[#5A6A7E] transition hover:bg-[#E8ECF0] disabled:opacity-50"
                                >
                                    Sformatuj
                                </button>
                            </div>
                        </div>
                        <textarea
                            rows={14}
                            disabled={disableInputs}
                            value={config.jsonLd}
                            onChange={(event) =>
                                setConfig((prev) => ({ ...prev, jsonLd: event.target.value }))
                            }
                            placeholder='{\n  "@context": "https://schema.org",\n  "@type": "CollectionPage",\n  ...\n}'
                            spellCheck={false}
                            className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-xs leading-relaxed shadow-inner focus:outline-none focus:ring-1 disabled:opacity-50 ${
                                jsonLdValidity.valid
                                    ? 'border-[#E8ECF0] text-[#1A2332] focus:border-[#1D5394] focus:ring-[#1D5394]/50'
                                    : 'border-rose-300 text-rose-700 focus:border-rose-400 focus:ring-rose-300/50'
                            }`}
                        />
                        <p
                            className={`text-xs ${
                                jsonLdValidity.valid ? 'text-[#5A6A7E]' : 'text-rose-600'
                            }`}
                        >
                            {jsonLdValidity.empty
                                ? 'Puste pole — strona użyje wbudowanego schematu LocalBusiness.'
                                : jsonLdValidity.valid
                                  ? 'JSON-LD poprawny. Zostanie wstrzyknięty do <script type="application/ld+json">.'
                                  : 'Nieprawidłowy JSON — zapis wyłączony dopóki nie poprawisz składni.'}
                        </p>
                    </div>

                    {/* Hreflang editor */}
                    <div className="grid gap-2 rounded-xl border border-[#E8ECF0] bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#1A2332]">
                                Hreflang overrides (
                                <code className="text-xs font-normal">{'{ "pl": "…" }'}</code>)
                            </h4>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleInjectDefaultHreflang}
                                    disabled={disableInputs}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0F5] bg-[#EAF1FB] px-3 py-1.5 text-xs font-medium text-[#1D5394] transition hover:bg-[#DAE7F5] disabled:opacity-50"
                                >
                                    <Wand2 size={14} /> Wstaw domyślny hreflang
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFormatHreflang}
                                    disabled={
                                        disableInputs ||
                                        !hreflangValidity.valid ||
                                        hreflangValidity.empty
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8ECF0] bg-[#F0F4F8] px-3 py-1.5 text-xs font-medium text-[#5A6A7E] transition hover:bg-[#E8ECF0] disabled:opacity-50"
                                >
                                    Sformatuj
                                </button>
                            </div>
                        </div>
                        <textarea
                            rows={8}
                            disabled={disableInputs}
                            value={config.hreflangOverrides}
                            onChange={(event) =>
                                setConfig((prev) => ({
                                    ...prev,
                                    hreflangOverrides: event.target.value,
                                }))
                            }
                            placeholder='{\n  "pl": "https://artmedicalcenter.com/pl/cennik",\n  "en": "https://artmedicalcenter.com/en/cennik",\n  "x-default": "https://artmedicalcenter.com/en/cennik"\n}'
                            spellCheck={false}
                            className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-xs leading-relaxed shadow-inner focus:outline-none focus:ring-1 disabled:opacity-50 ${
                                hreflangValidity.valid
                                    ? 'border-[#E8ECF0] text-[#1A2332] focus:border-[#1D5394] focus:ring-[#1D5394]/50'
                                    : 'border-rose-300 text-rose-700 focus:border-rose-400 focus:ring-rose-300/50'
                            }`}
                        />
                        <p
                            className={`text-xs ${
                                hreflangValidity.valid ? 'text-[#5A6A7E]' : 'text-rose-600'
                            }`}
                        >
                            {hreflangValidity.empty
                                ? 'Puste pole — strona użyje automatycznych tagów hreflang z seoConfig.'
                                : hreflangValidity.valid
                                  ? 'Mapa hreflang poprawna. Wpisy nadpisują wygenerowane linki alternatywne.'
                                  : 'Wymagany jest obiekt JSON { "hreflang": "url" } — zapis wyłączony.'}
                        </p>
                    </div>

                    {/* Footer actions */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs text-[#5A6A7E]">
                            {status.state === 'saved' && (
                                <span className="text-emerald-600">Zapisano.</span>
                            )}
                            {status.state === 'error' && (
                                <span className="text-rose-600">{status.message}</span>
                            )}
                            {status.state === 'loading' && <span>Wczytywanie…</span>}
                            {status.state === 'saving' && <span>Zapisywanie…</span>}
                            {status.state === 'ai' && (
                                <span>Generuję ({status.locale}) z AI…</span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => void handleSave()}
                            disabled={
                                disableInputs ||
                                !jsonLdValidity.valid ||
                                !hreflangValidity.valid
                            }
                            className="inline-flex items-center gap-2 rounded-lg bg-[#1D5394] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#174680] disabled:opacity-50"
                        >
                            <Save size={16} />
                            {status.state === 'saving' ? 'Zapisywanie…' : 'Zapisz SEO /cennik'}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
