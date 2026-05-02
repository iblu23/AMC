'use client';

import { useMemo, useState } from 'react';
import {
    analyzeSeo,
    generateSeoSlug,
    generateCanonicalUrl,
    autoGenerateSeoFields,
    buildProcedureJsonLd,
    SEO_LIMITS,
    type SeoAnalysis,
    type SeoFieldScore,
    type SeoLevel,
    type SeoInputData,
} from '../../lib/procedureSeo';
import { buildSeoSentinelReport } from '../../lib/seoSentinel';
import {
    Search,
    Globe,
    Image,
    FileText,
    Hash,
    Link2,
    BarChart3,
    Sparkles,
    AlertCircle,
    CheckCircle2,
} from 'lucide-react';
import SeoSentinel from './SeoSentinel';

const SEO_PREVIEW_BASE_URL =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || 'https://artmedicalcenter.com';

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface SeoFormData {
    seo_title: string;
    seo_description: string;
    seo_keywords: string;
    canonical_url: string;
    og_title: string;
    og_description: string;
    og_image_alt: string;
    image_alt: string;
    schema_markup: string;
}

/**
 * full — checklist, slug field, Sentinel (legacy list modal).
 * procedureEditor — meta/social only; canonical URL lives in procedure basics; no duplicate scores/sentinel.
 */
export type ProcedureSeoFieldsMode = 'full' | 'procedureEditor';

interface ProcedureSeoFieldsProps {
    name: string;
    /** Visible page H1 when it differs from {@link name}; defaults to {@link name}. */
    pageHeading?: string;
    slug: string;
    description: string;
    category: string;
    hasImage: boolean;
    imageUrl?: string;
    seoData: SeoFormData;
    onSeoChange: (data: SeoFormData) => void;
    onSlugChange?: (slug: string) => void;
    /**
     * Optional callback triggered when SEO fields are auto-generated.
     * Use to trigger auto-save workflow.
     */
    onAutoGenerate?: () => void;
    /**
     * Defaults to `procedureEditor` (compact: no duplicate score grid/slug/sentinel).
     * Use `full` for legacy flows that need slug + full checklist in one column (e.g. list modal).
     */
    mode?: ProcedureSeoFieldsMode;
}

// ─── Color helpers ──────────────────────────────────────────────────────────────

const levelColors: Record<SeoLevel, { bg: string; text: string; ring: string; meter: string }> = {
    red: { bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-200', meter: 'bg-red-500' },
    yellow: {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        ring: 'ring-amber-200',
        meter: 'bg-amber-500',
    },
    green: {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        ring: 'ring-emerald-200',
        meter: 'bg-emerald-500',
    },
};

const levelLabels: Record<SeoLevel, string> = {
    red: 'Słabe',
    yellow: 'Do poprawy',
    green: 'Dobre',
};

// ─── Sub-components ─────────────────────────────────────────────────────────────

function ScoreMeter({ score, level }: { score: number; level: SeoLevel }) {
    const colors = levelColors[level];
    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-500 ${colors.meter}`}
                    style={{ width: `${score}%` }}
                />
            </div>
            <span className={`text-xs font-semibold ${colors.text} min-w-[40px] text-right`}>
                {score}%
            </span>
        </div>
    );
}

function FieldScore({
    field,
    icon,
    label,
}: {
    field: SeoFieldScore;
    icon: React.ReactNode;
    label: string;
}) {
    const colors = levelColors[field.level];
    return (
        <div className={`flex items-start gap-2 p-2 rounded-lg ${colors.bg} ring-1 ${colors.ring}`}>
            <div className={`mt-0.5 ${colors.text}`}>{icon}</div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-gray-700">{label}</span>
                    <span className={`text-xs font-semibold ${colors.text}`}>
                        {levelLabels[field.level]}
                    </span>
                </div>
                <p className={`text-xs ${colors.text} mt-0.5`}>{field.message}</p>
            </div>
        </div>
    );
}

function OverallScore({ analysis }: { analysis: SeoAnalysis }) {
    const colors = levelColors[analysis.overall.level];
    return (
        <div className={`p-3 rounded-xl ${colors.bg} ring-1 ${colors.ring}`}>
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <BarChart3 size={16} className={colors.text} />
                    <span className="text-sm font-bold text-gray-800">Ocena SEO</span>
                </div>
                <span className={`text-lg font-black ${colors.text}`}>
                    {analysis.overall.score}/100
                </span>
            </div>
            <ScoreMeter score={analysis.overall.score} level={analysis.overall.level} />
        </div>
    );
}

function CharCounter({
    current,
    min,
    optimal,
    max,
}: {
    current: number;
    min: number;
    optimal: number;
    max: number;
}) {
    const level: SeoLevel =
        current >= min && current <= max ? (current >= optimal ? 'green' : 'yellow') : 'red';
    const colors = levelColors[level];
    return (
        <span className={`text-xs ${colors.text}`}>
            {current}/{optimal}–{max}
        </span>
    );
}

// ─── Main Component ─────────────────────────────────────────────────────────────

export default function ProcedureSeoFields({
    name,
    pageHeading,
    slug,
    description,
    category,
    hasImage,
    imageUrl: _imageUrl,
    seoData,
    onSeoChange,
    onSlugChange,
    onAutoGenerate,
    mode = 'procedureEditor',
}: ProcedureSeoFieldsProps) {
    const [hreflangInjected, setHreflangInjected] = useState(false);
    const [schemaInjected, setSchemaInjected] = useState(false);
    const headingForPage = pageHeading?.trim() || name;
    const isProcedureEditor = mode === 'procedureEditor';

    const input: SeoInputData = useMemo(
        () => ({
            name,
            seoTitle: seoData.seo_title,
            seoDescription: seoData.seo_description,
            seoKeywords: seoData.seo_keywords,
            slug,
            canonicalUrl: seoData.canonical_url,
            ogTitle: seoData.og_title,
            ogDescription: seoData.og_description,
            imageAlt: seoData.image_alt,
            hasImage,
            description,
        }),
        [name, seoData, slug, hasImage, description]
    );

    const analysis = useMemo(() => analyzeSeo(input), [input]);
    const sentinelInput = useMemo(
        () => ({
            profile: 'procedures' as const,
            metaTitle: seoData.seo_title,
            metaDescription: seoData.seo_description,
            h1: headingForPage,
            slug,
            canonicalUrl: seoData.canonical_url,
            schemaExpectedTypes: ['MedicalProcedure'],
            locales: ['pl', 'en', 'de'],
        }),
        [headingForPage, seoData.canonical_url, seoData.seo_description, seoData.seo_title, slug]
    );
    const sentinelReport = useMemo(() => buildSeoSentinelReport(sentinelInput), [sentinelInput]);

    const schemaMarkupValidation = useMemo(() => {
        const raw = seoData.schema_markup.trim();
        if (!raw) {
            return { isValid: null as boolean | null, message: 'Brak JSON-LD' };
        }

        try {
            JSON.parse(raw);
            return { isValid: true as boolean | null, message: 'Valid JSON' };
        } catch {
            return { isValid: false as boolean | null, message: 'Invalid JSON' };
        }
    }, [seoData.schema_markup]);

    const handleAutoGenerate = () => {
        const generated = autoGenerateSeoFields({ name, description, category, slug });
        onSeoChange({
            ...seoData,
            seo_title: generated.seoTitle,
            seo_description: generated.seoDescription,
            seo_keywords: generated.seoKeywords,
            og_title: generated.ogTitle,
            og_description: generated.ogDescription,
            canonical_url: generated.canonicalUrl,
        });
        onAutoGenerate?.();
    };

    const handleGenerateSlug = () => {
        const newSlug = generateSeoSlug(name);
        if (onSlugChange) onSlugChange(newSlug);
        onSeoChange({
            ...seoData,
            canonical_url: generateCanonicalUrl(newSlug),
        });
        onAutoGenerate?.();
    };

    const update = (field: keyof SeoFormData, value: string) => {
        onSeoChange({ ...seoData, [field]: value });
    };

    const handleInjectHreflangEverywhere = async () => {
        const resolvedSlug = slug || generateSeoSlug(name);
        const resolvedCanonical = seoData.canonical_url || generateCanonicalUrl(resolvedSlug);

        if (!slug && onSlugChange) {
            onSlugChange(resolvedSlug);
        }

        if (!seoData.canonical_url) {
            onSeoChange({ ...seoData, canonical_url: resolvedCanonical });
        }

        const report = buildSeoSentinelReport({
            profile: 'procedures',
            metaTitle: seoData.seo_title,
            metaDescription: seoData.seo_description,
            h1: headingForPage,
            slug: resolvedSlug,
            canonicalUrl: resolvedCanonical,
            schemaExpectedTypes: ['MedicalProcedure'],
            locales: ['pl', 'en', 'de'],
        });

        try {
            await navigator.clipboard.writeText(report.hreflangSnippet);
            setHreflangInjected(true);
            window.setTimeout(() => setHreflangInjected(false), 1800);
        } catch {
            setHreflangInjected(false);
        }
    };

    const handleInjectSchemaMarkup = () => {
        const resolvedSlug = slug || generateSeoSlug(name);

        const schema = buildProcedureJsonLd(
            {
                name,
                slug: resolvedSlug,
                description,
                seoDescription: seoData.seo_description,
                category,
                imageUrl: hasImage ? _imageUrl : undefined,
                imageAlt: seoData.image_alt || undefined,
                seoKeywords: seoData.seo_keywords,
            },
            SEO_PREVIEW_BASE_URL,
            'Art Medical Center'
        );

        update('schema_markup', JSON.stringify(schema, null, 2));
        setSchemaInjected(true);
        window.setTimeout(() => setSchemaInjected(false), 1800);
    };

    const handleFormatSchemaMarkup = () => {
        const raw = seoData.schema_markup.trim();
        if (!raw) return;

        try {
            const parsed = JSON.parse(raw);
            update('schema_markup', JSON.stringify(parsed, null, 2));
        } catch {
            // keep current textarea value unchanged when invalid JSON
        }
    };

    return (
        <div
            className={`space-y-4 ${isProcedureEditor ? '' : 'border-t border-gray-200 pt-4'}`}
        >
            {/* Header */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h4 className="text-sm font-bold text-[#1A2332] flex items-center gap-2">
                        <Search size={16} className="text-[#1D5394]" />
                        {isProcedureEditor ? 'Meta, social i dane strukturalne' : 'SEO & Meta'}
                    </h4>
                    {isProcedureEditor && (
                        <p className="mt-1 text-xs text-[#5A6A7E]">
                            Canonical URL ustawiasz w sekcji „Informacje podstawowe”. Poniżej uzupełnij
                            meta tytuł i opis; status publikacji jest w bloku „SEO — publikacja” pod
                            tą sekcją.
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {!isProcedureEditor && (
                        <>
                            <button
                                type="button"
                                onClick={() => void handleInjectHreflangEverywhere()}
                                className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                            >
                                <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                                {hreflangInjected
                                    ? 'Hreflang ready everywhere ✓'
                                    : 'Prepare hreflang everywhere'}
                            </button>
                            <button
                                type="button"
                                onClick={handleInjectSchemaMarkup}
                                className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                            >
                                <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                                {schemaInjected ? 'Inject Schema.org JSON ✓' : 'Inject Schema.org JSON'}
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={handleAutoGenerate}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                    >
                        <Sparkles size={14} />
                        Auto-generuj SEO
                    </button>
                </div>
            </div>

            {!isProcedureEditor && (
                <>
                    {/* Overall Score */}
                    <OverallScore analysis={analysis} />

                    {/* Score Grid */}
                    <div className="grid grid-cols-3 gap-2">
                        <FieldScore
                            field={analysis.title}
                            icon={<FileText size={12} />}
                            label="Tytuł"
                        />
                        <FieldScore
                            field={analysis.description}
                            icon={<FileText size={12} />}
                            label="Opis"
                        />
                        <FieldScore field={analysis.slug} icon={<Link2 size={12} />} label="Slug" />
                        <FieldScore
                            field={analysis.keywords}
                            icon={<Hash size={12} />}
                            label="Słowa kluczowe"
                        />
                        <FieldScore
                            field={analysis.imageAlt}
                            icon={<Image size={12} />}
                            label="Alt obrazka"
                        />
                        <FieldScore
                            field={analysis.ogTags}
                            icon={<Globe size={12} />}
                            label="Open Graph"
                        />
                        <FieldScore
                            field={analysis.readability}
                            icon={<BarChart3 size={12} />}
                            label="Czytelność"
                        />
                        <FieldScore
                            field={analysis.keywordDensity}
                            icon={<Hash size={12} />}
                            label="Gęstość słów"
                        />
                        <FieldScore
                            field={analysis.canonical}
                            icon={<Link2 size={12} />}
                            label="Canonical"
                        />
                    </div>
                </>
            )}

            {/* SEO Title */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-[#5A6A7E]">Tytuł SEO</label>
                    <CharCounter
                        current={seoData.seo_title.length}
                        min={SEO_LIMITS.title.min}
                        optimal={SEO_LIMITS.title.optimal}
                        max={SEO_LIMITS.title.max}
                    />
                </div>
                <input
                    type="text"
                    value={seoData.seo_title}
                    onChange={(e) => update('seo_title', e.target.value)}
                    placeholder="np. Plastyka powiek — Art Medical Center"
                    maxLength={70}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                />
                {seoData.seo_title && (
                    <div className="mt-1.5 p-2 bg-white rounded border text-xs">
                        <p className="text-blue-700 font-medium truncate">
                            {seoData.seo_title || name}
                        </p>
                        <p className="text-green-700 text-[10px] truncate">
                            {`${SEO_PREVIEW_BASE_URL.replace(/^https?:\/\//, '')}/zabiegi/${slug}`}
                        </p>
                        <p className="text-gray-600 line-clamp-2">
                            {seoData.seo_description || description}
                        </p>
                    </div>
                )}
            </div>

            {/* SEO Description */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-[#5A6A7E]">Meta opis</label>
                    <CharCounter
                        current={seoData.seo_description.length}
                        min={SEO_LIMITS.description.min}
                        optimal={SEO_LIMITS.description.optimal}
                        max={SEO_LIMITS.description.max}
                    />
                </div>
                <textarea
                    value={seoData.seo_description}
                    onChange={(e) => update('seo_description', e.target.value)}
                    placeholder="Zoptymalizowany opis wyświetlany w wynikach wyszukiwania..."
                    maxLength={200}
                    rows={6}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm resize-y"
                />
            </div>

            {/* Slug (hidden in procedure editor — slug is edited in basic info) */}
            {!isProcedureEditor && (
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">Slug URL</label>
                    <div className="flex gap-2">
                        <div className="flex-1 flex items-center border rounded-lg overflow-hidden">
                            <span className="px-2 py-2 bg-gray-50 text-xs text-gray-500 border-r shrink-0">
                                /zabiegi/
                            </span>
                            <input
                                type="text"
                                value={slug}
                                onChange={(e) => {
                                    const val = e.target.value
                                        .toLowerCase()
                                        .replace(/[^a-z0-9-]/g, '');
                                    if (onSlugChange) onSlugChange(val);
                                }}
                                className="flex-1 px-2 py-2 focus:outline-none text-sm"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleGenerateSlug}
                            className="px-3 py-2 text-xs font-medium bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors shrink-0"
                        >
                            Generuj z nazwy
                        </button>
                    </div>
                </div>
            )}

            {/* Keywords */}
            <div>
                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                    Słowa kluczowe (rozdzielone przecinkami)
                </label>
                <input
                    type="text"
                    value={seoData.seo_keywords}
                    onChange={(e) => update('seo_keywords', e.target.value)}
                    placeholder="np. plastyka powiek, blepharoplastyka, chirurgia estetyczna"
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                />
            </div>

            {/* Image Alt */}
            <div>
                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                    Tekst alternatywny obrazka (dostępność + SEO)
                </label>
                <input
                    type="text"
                    value={seoData.image_alt}
                    onChange={(e) => update('image_alt', e.target.value)}
                    placeholder="np. Zabieg plastyki powiek w Art Medical Center"
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                />
            </div>

            {/* OG Tags */}
            <details className="group">
                <summary className="text-sm font-medium text-[#5A6A7E] cursor-pointer flex items-center gap-1.5 select-none">
                    <Globe size={14} />
                    Open Graph &amp; Twitter Cards
                    <span className="text-xs text-gray-400 ml-auto">(opcjonalne)</span>
                </summary>
                <div className="mt-3 space-y-3 pl-5">
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            OG Tytuł
                        </label>
                        <input
                            type="text"
                            value={seoData.og_title}
                            onChange={(e) => update('og_title', e.target.value)}
                            placeholder="Domyślnie: tytuł SEO"
                            className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            OG Opis
                        </label>
                        <textarea
                            value={seoData.og_description}
                            onChange={(e) => update('og_description', e.target.value)}
                            placeholder="Domyślnie: meta opis"
                            rows={5}
                            className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm resize-y"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            OG Alt obrazka
                        </label>
                        <input
                            type="text"
                            value={seoData.og_image_alt}
                            onChange={(e) => update('og_image_alt', e.target.value)}
                            placeholder="Domyślnie: alt obrazka zabiegu"
                            className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
                    </div>
                </div>
            </details>

            {/* Canonical URL (procedure editor: field lives in „Informacje podstawowe”) */}
            {!isProcedureEditor && (
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        Canonical URL
                    </label>
                    <input
                        type="text"
                        value={seoData.canonical_url}
                        onChange={(e) => update('canonical_url', e.target.value)}
                        placeholder={`/zabiegi/${slug}`}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                    />
                    <p className="text-xs text-gray-400 mt-0.5">
                        Zostaw puste dla automatycznej generacji
                    </p>
                </div>
            )}

            {(() => {
                const jsonLdMarkupBlock = (
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-medium text-[#1A2332]">
                                JSON-LD Schema Markup
                            </label>
                            <span
                                className={`text-xs inline-flex items-center gap-1.5 px-2 py-1 rounded-full ${
                                    schemaMarkupValidation.isValid === true
                                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                        : schemaMarkupValidation.isValid === false
                                          ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                          : 'bg-gray-50 text-gray-600 ring-1 ring-gray-200'
                                }`}
                            >
                                {schemaMarkupValidation.isValid === true ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                ) : schemaMarkupValidation.isValid === false ? (
                                    <AlertCircle className="h-3 w-3" />
                                ) : null}
                                {schemaMarkupValidation.message}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                            <button
                                type="button"
                                onClick={handleInjectSchemaMarkup}
                                className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                            >
                                <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                                Inject Schema
                            </button>
                            <button
                                type="button"
                                onClick={handleFormatSchemaMarkup}
                                disabled={schemaMarkupValidation.isValid !== true}
                                className="px-3 py-1.5 rounded-full border border-[#DDE2E8] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F0F4F8] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                Format JSON
                            </button>
                        </div>
                        <textarea
                            value={seoData.schema_markup}
                            onChange={(e) => update('schema_markup', e.target.value)}
                            rows={isProcedureEditor ? 6 : 8}
                            placeholder='{"@context": "https://schema.org", "@type": "MedicalProcedure", ...}'
                            className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] resize-y font-mono"
                        />
                    </div>
                );

                const sentinelPreviewGrid = (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border border-[#E2E6EA] bg-[#F9FBFD] p-4">
                            <div className="flex items-center justify-between gap-3 mb-2">
                                <h5 className="text-sm font-semibold text-[#1A2332]">JSON-LD Schema</h5>
                                <span className="text-xs text-[#5A6A7E]">Widoczny podgląd</span>
                            </div>
                            <textarea
                                readOnly
                                value={sentinelReport.schemaSnippet}
                                rows={isProcedureEditor ? 8 : 12}
                                className="w-full rounded-lg border border-[#DDE2E8] bg-white px-3 py-2 font-mono text-xs text-[#2D202C] focus:outline-none resize-y"
                                aria-label="Podgląd JSON-LD schema"
                            />
                        </div>
                        <div className="rounded-xl border border-[#E2E6EA] bg-[#F9FBFD] p-4">
                            <div className="flex items-center justify-between gap-3 mb-2">
                                <h5 className="text-sm font-semibold text-[#1A2332]">Hreflang</h5>
                                <span className="text-xs text-[#5A6A7E]">Widoczny podgląd</span>
                            </div>
                            <textarea
                                readOnly
                                value={sentinelReport.hreflangSnippet}
                                rows={isProcedureEditor ? 8 : 12}
                                className="w-full rounded-lg border border-[#DDE2E8] bg-white px-3 py-2 font-mono text-xs text-[#2D202C] focus:outline-none resize-y"
                                aria-label="Podgląd hreflang"
                            />
                        </div>
                    </div>
                );

                if (isProcedureEditor) {
                    return (
                        <details className="group rounded-xl border border-[#DDE2E8] bg-[#F8FAFD]">
                            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-[#1A2332] [&::-webkit-details-marker]:hidden">
                                <span className="inline-flex items-center gap-2">
                                    JSON-LD i podglądy techniczne
                                    <span className="text-xs font-normal text-[#5A6A7E]">
                                        (opcjonalnie)
                                    </span>
                                </span>
                            </summary>
                            <div className="space-y-4 border-t border-[#DDE2E8] px-4 pb-4 pt-4">
                                {jsonLdMarkupBlock}
                                {sentinelPreviewGrid}
                            </div>
                        </details>
                    );
                }

                return (
                    <>
                        {jsonLdMarkupBlock}
                        <SeoSentinel input={sentinelInput} />
                        {sentinelPreviewGrid}
                    </>
                );
            })()}
        </div>
    );
}
