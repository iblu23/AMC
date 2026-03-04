'use client';

import { useMemo, useState, useCallback } from 'react';
import {
    analyzeStaffSeo,
    generateSeoSlug,
    generateStaffCanonicalUrl,
    autoGenerateStaffSeoFields,
    SEO_LIMITS,
    type StaffSeoAnalysis,
    type SeoFieldScore,
    type SeoLevel,
    type StaffSeoInputData,
} from '../../lib/staffSeo';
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

const SEO_PREVIEW_BASE_URL =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || 'https://artmedicalcenter.com';

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface StaffSeoFormData {
    seo_title: string;
    seo_description: string;
    seo_keywords: string;
    canonical_url: string;
    og_title: string;
    og_description: string;
    og_image_alt: string;
    image_alt: string;
}

interface StaffSeoFieldsProps {
    name: string;
    title: string;
    specialization: string;
    slug: string;
    bio: string;
    hasImage: boolean;
    imageUrl?: string;
    seoData: StaffSeoFormData;
    onSeoChange: (data: StaffSeoFormData) => void;
    onSlugChange?: (slug: string) => void;
    existingId?: number | null;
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

function OverallScore({ analysis }: { analysis: StaffSeoAnalysis }) {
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

function SlugStatus({ status }: { status: 'idle' | 'checking' | 'available' | 'taken' }) {
    if (status === 'idle') return null;
    if (status === 'checking')
        return (
            <span className="text-xs text-gray-400 flex items-center gap-1">
                <span className="animate-spin inline-block w-3 h-3 border border-gray-300 border-t-gray-600 rounded-full" />
                Sprawdzam…
            </span>
        );
    if (status === 'available')
        return (
            <span className="text-xs text-emerald-600 flex items-center gap-1">
                <CheckCircle2 size={12} /> Dostępny
            </span>
        );
    return (
        <span className="text-xs text-red-600 flex items-center gap-1">
            <AlertCircle size={12} /> Slug zajęty
        </span>
    );
}

// ─── Main Component ─────────────────────────────────────────────────────────────

export default function StaffSeoFields({
    name,
    title,
    specialization,
    slug,
    bio,
    hasImage,
    imageUrl: _imageUrl,
    seoData,
    onSeoChange,
    onSlugChange,
    existingId,
}: StaffSeoFieldsProps) {
    const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>(
        'idle'
    );

    const input: StaffSeoInputData = useMemo(
        () => ({
            name,
            title,
            specialization,
            seoTitle: seoData.seo_title,
            seoDescription: seoData.seo_description,
            seoKeywords: seoData.seo_keywords,
            slug,
            canonicalUrl: seoData.canonical_url,
            ogTitle: seoData.og_title,
            ogDescription: seoData.og_description,
            imageAlt: seoData.image_alt,
            hasImage,
            bio,
        }),
        [name, title, specialization, seoData, slug, hasImage, bio]
    );

    const analysis = useMemo(() => analyzeStaffSeo(input), [input]);

    const checkSlugAvailability = useCallback(
        async (slugToCheck: string) => {
            if (!slugToCheck.trim()) {
                setSlugStatus('idle');
                return;
            }
            setSlugStatus('checking');
            try {
                const params = new URLSearchParams({ slug: slugToCheck, type: 'staff' });
                if (existingId) params.set('exclude_id', String(existingId));
                const res = await fetch(`/api/admin/check-slug?${params}`);
                const json = await res.json();
                setSlugStatus(json.data?.available ? 'available' : 'taken');
            } catch {
                setSlugStatus('idle');
            }
        },
        [existingId]
    );

    const handleAutoGenerate = () => {
        const resolvedSlug = slug || generateSeoSlug(name);
        if (!slug && onSlugChange) {
            onSlugChange(resolvedSlug);
            void checkSlugAvailability(resolvedSlug);
        }

        const generated = autoGenerateStaffSeoFields({
            name,
            title,
            specialization,
            bio,
            slug: resolvedSlug,
        });
        onSeoChange({
            ...seoData,
            seo_title: generated.seoTitle,
            seo_description: generated.seoDescription,
            seo_keywords: generated.seoKeywords,
            og_title: generated.ogTitle,
            og_description: generated.ogDescription,
            canonical_url: generated.canonicalUrl,
        });
    };

    const handleGenerateSlug = () => {
        const newSlug = generateSeoSlug(name);
        if (onSlugChange) onSlugChange(newSlug);
        onSeoChange({
            ...seoData,
            canonical_url: generateStaffCanonicalUrl(newSlug),
        });
        void checkSlugAvailability(newSlug);
    };

    const update = (field: keyof StaffSeoFormData, value: string) => {
        onSeoChange({ ...seoData, [field]: value });
    };

    return (
        <div className="space-y-4 border-t border-gray-200 pt-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#1A2332] flex items-center gap-2">
                    <Search size={16} className="text-[#1D5394]" />
                    SEO &amp; Meta
                </h4>
                <button
                    type="button"
                    onClick={handleAutoGenerate}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                >
                    <Sparkles size={14} />
                    Auto-generuj SEO
                </button>
            </div>

            {/* Overall Score */}
            <OverallScore analysis={analysis} />

            {/* Score Grid */}
            <div className="grid grid-cols-3 gap-2">
                <FieldScore field={analysis.title} icon={<FileText size={12} />} label="Tytuł" />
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
                <FieldScore field={analysis.ogTags} icon={<Globe size={12} />} label="Open Graph" />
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
                    placeholder="np. dr Artur Śliwiński — Chirurg Plastyczny | Art Medical Center"
                    maxLength={70}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                />
                {seoData.seo_title && (
                    <div className="mt-1.5 p-2 bg-white rounded border text-xs">
                        <p className="text-blue-700 font-medium truncate">
                            {seoData.seo_title || name}
                        </p>
                        <p className="text-green-700 text-[10px] truncate">
                            {`${SEO_PREVIEW_BASE_URL.replace(/^https?:\/\//, '')}/zespol/${slug}`}
                        </p>
                        <p className="text-gray-600 line-clamp-2">
                            {seoData.seo_description || bio}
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
                    rows={3}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                />
            </div>

            {/* Slug */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-[#5A6A7E]">Slug URL</label>
                    <SlugStatus status={slugStatus} />
                </div>
                <div className="flex gap-2">
                    <div className="flex-1 flex items-center border rounded-lg overflow-hidden">
                        <span className="px-2 py-2 bg-gray-50 text-xs text-gray-500 border-r shrink-0">
                            /zespol/
                        </span>
                        <input
                            type="text"
                            value={slug}
                            onChange={(e) => {
                                const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                                if (onSlugChange) onSlugChange(val);
                                setSlugStatus('idle');
                            }}
                            onBlur={() => {
                                if (slug) void checkSlugAvailability(slug);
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

            {/* Keywords */}
            <div>
                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                    Słowa kluczowe (rozdzielone przecinkami)
                </label>
                <input
                    type="text"
                    value={seoData.seo_keywords}
                    onChange={(e) => update('seo_keywords', e.target.value)}
                    placeholder="np. chirurg plastyczny, rhinoplastyka, lekarz medycyny estetycznej"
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
                    placeholder="np. dr Artur Śliwiński — chirurg plastyczny Art Medical Center"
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
                            rows={2}
                            className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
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
                            placeholder="Domyślnie: alt obrazka osoby"
                            className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                        />
                    </div>
                </div>
            </details>

            {/* Canonical URL */}
            <div>
                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                    Canonical URL
                </label>
                <input
                    type="text"
                    value={seoData.canonical_url}
                    onChange={(e) => update('canonical_url', e.target.value)}
                    placeholder={`/zespol/${slug}`}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                />
                <p className="text-xs text-gray-400 mt-0.5">
                    Zostaw puste dla automatycznej generacji
                </p>
            </div>
        </div>
    );
}
