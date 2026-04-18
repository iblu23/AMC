'use client';
import { logger } from '@/lib/client-logger';

import { useCallback, useDeferredValue, useEffect, memo, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { LayoutGroup } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useProcedureFiltering } from '../hooks/useProcedureFiltering';
import ProcedureFilters from './ProcedureFilters';
import ProcedureCard from './ProcedureCard';
import DoctorSelectionCards from './pricing/DoctorSelectionCards';
import {
    adminApi,
    AdminApiError,
    type ProcedureMediaAsset,
    type Procedure,
    type ProcedureCategory as DbProcedureCategory,
    type ProcedureStructuredSection,
} from '../services/adminApi';
import SectionIntroPanel from './SectionIntroPanel';
import ProcedureSearchBar from './ProcedureSearchBar';
import {
    buildProcedureCategoryVisualMap,
    getProcedureCategoryMatchKey,
    normalizeProcedureCategoryName,
} from '@/lib/procedureCategoryVisuals';
import {
    mergeProcedureStructuredSectionsFromTreatment,
    normalizeStructuredSectionsForModal,
} from '@/features/procedures/utils/treatmentStructuredSections';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import { usePricingDoctors } from '@/hooks/useDoctorPricing';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { color, typography } from '@/components/pricing/tokens';
import { trackPriceListConsultationCta } from '@/lib/analytics/priceListTracking';

const ProcedureModal = dynamic(
    () => import('./ProcedureModalBridge').then((mod) => mod.ProcedureModal),
    {
        ssr: false,
        loading: () => null,
    }
);

type ProcedureCategoryView = {
    key: string;
    name: string;
    iconUrl?: string;
    backgroundImageUrl?: string;
    subcategories?: ProcedureSubcategoryView[];
    items?: ProcedureItemView[];
};

type ProcedureSubcategoryView = {
    key: string;
    name: string;
    items: ProcedureItemView[];
};

type ProcedureItemView = {
    key: string;
    image?: string;
    name?: string;
    description?: string;
    price?: number;
    duration?: number;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverseEvents?: string;
    doctorIds: number[];
};

const normalizeDoctorIds = (...sources: unknown[]): number[] => {
    const normalized = new Set<number>();

    const pushValue = (value: unknown) => {
        if (typeof value === 'number' && Number.isFinite(value)) {
            normalized.add(value);
            return;
        }

        if (typeof value === 'string') {
            const trimmed = value.trim();
            if (!trimmed) {
                return;
            }

            const fromNumber = Number(trimmed);
            if (Number.isFinite(fromNumber)) {
                normalized.add(fromNumber);
                return;
            }

            if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || trimmed.includes(',')) {
                const candidates: unknown[] = [];

                if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                    try {
                        const parsed = JSON.parse(trimmed);
                        if (Array.isArray(parsed)) {
                            candidates.push(...parsed);
                        }
                    } catch {
                        // Fallback to comma parsing below.
                    }
                }

                if (candidates.length === 0) {
                    candidates.push(...trimmed.split(','));
                }

                candidates.forEach((candidate) => pushValue(candidate));
            }
        }
    };

    sources.forEach((source) => {
        if (Array.isArray(source)) {
            source.forEach((value) => pushValue(value));
            return;
        }

        pushValue(source);
    });

    return Array.from(normalized);
};

const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;
const PROCEDURES_ROUTE_SEGMENTS = ['zabiegi', 'procedures'] as const;
const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

const resolveLocaleFromPathname = (pathname: string | null): string | null => {
    if (!pathname) {
        return null;
    }

    const firstSegment = pathname.split('/').filter(Boolean)[0];
    if (
        firstSegment &&
        SUPPORTED_LOCALES.includes(firstSegment as (typeof SUPPORTED_LOCALES)[number])
    ) {
        return firstSegment;
    }

    return null;
};

const extractProcedureSlugFromPath = (pathname: string | null): string | null => {
    if (!pathname) return null;

    const segments = pathname.split('/').filter(Boolean);
    const hasLocalePrefix = SUPPORTED_LOCALES.includes(
        segments[0] as (typeof SUPPORTED_LOCALES)[number]
    );
    const offset = hasLocalePrefix ? 1 : 0;

    if (
        !PROCEDURES_ROUTE_SEGMENTS.includes(
            segments[offset] as (typeof PROCEDURES_ROUTE_SEGMENTS)[number]
        )
    ) {
        return null;
    }

    return segments[offset + 1] || null;
};

const buildProceduresBasePath = (pathname: string | null, fallbackLocale: string): string => {
    const segments = pathname?.split('/').filter(Boolean) || [];
    const localeInPath = segments[0];
    const routeSegmentInPath =
        segments[1] &&
        PROCEDURES_ROUTE_SEGMENTS.includes(
            segments[1] as (typeof PROCEDURES_ROUTE_SEGMENTS)[number]
        )
            ? segments[1]
            : null;

    if (
        localeInPath &&
        SUPPORTED_LOCALES.includes(localeInPath as (typeof SUPPORTED_LOCALES)[number])
    ) {
        return `/${localeInPath}/${routeSegmentInPath || 'procedures'}`;
    }

    return `/${fallbackLocale}/procedures`;
};

const extractFaqsFromTreatment = (
    structuredSections?: ProcedureStructuredSection[],
    runtimeFieldValues?: Record<string, unknown> | null
): Array<{ question: string; answer: string }> => {
    const sectionsFromRuntime = Array.isArray(runtimeFieldValues?.structured_sections)
        ? (runtimeFieldValues!.structured_sections as ProcedureStructuredSection[])
        : undefined;
    const mergedSections =
        Array.isArray(structuredSections) && structuredSections.length > 0
            ? structuredSections
            : Array.isArray(sectionsFromRuntime) && sectionsFromRuntime.length > 0
              ? sectionsFromRuntime
              : (structuredSections ?? sectionsFromRuntime ?? []);

    const fromStructured = mergedSections
        .filter((section) => section.type === 'faq' && section.faqModule?.items?.length)
        .flatMap((section) => section.faqModule?.items || [])
        .map((item) => ({
            question: (item.question || '').trim(),
            answer: (item.answer || '').trim(),
        }));

    const deduped = new Map<string, { question: string; answer: string }>();
    for (const faq of fromStructured) {
        if (!faq.question || !faq.answer) continue;
        const key = `${faq.question.toLowerCase()}::${faq.answer.toLowerCase()}`;
        if (!deduped.has(key)) {
            deduped.set(key, faq);
        }
    }

    return Array.from(deduped.values());
};

const fetchProcedureMediaAssets = async (slugOrId: string): Promise<ProcedureMediaAsset[]> => {
    try {
        const response = await fetch(`/api/procedures/${encodeURIComponent(slugOrId)}/media`, {
            method: 'GET',
            credentials: 'same-origin',
        });

        if (!response.ok) {
            return [];
        }

        const body = (await response.json()) as {
            success?: boolean;
            data?: ProcedureMediaAsset[];
        };

        return Array.isArray(body?.data) ? body.data : [];
    } catch {
        return [];
    }
};

const DetailedProcedures = memo(
    ({ initialProcedureSlug }: { initialProcedureSlug?: string | null }) => {
        const { t, i18n } = useTranslation();
        const pathname = usePathname();
        const currentLang = useMemo(() => {
            const localeFromPath = resolveLocaleFromPathname(pathname);
            if (localeFromPath) {
                return localeFromPath;
            }

            const localeFromI18n = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
            return SUPPORTED_LOCALES.includes(localeFromI18n as (typeof SUPPORTED_LOCALES)[number])
                ? localeFromI18n
                : 'pl';
        }, [i18n.language, i18n.resolvedLanguage, pathname]);
        const [categories, setCategories] = useState<ProcedureCategoryView[]>([]);
        const [searchQuery, setSearchQuery] = useState('');
        const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
        const deferredSearchQuery = useDeferredValue(searchQuery);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState<string | null>(null);
        const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
        const openingSlugRef = useRef<string | null>(null);
        const initialSlugHandledRef = useRef(false);
        const latestLoadRequestRef = useRef(0);
        const latestProcedureRequestRef = useRef(0);

        const {
            selectedProcedure,
            setSelectedProcedure,
            expandedCategory,
            expandedSubcategory,
            handleCategoryToggle,
            handleSubcategoryToggle,
        } = useProcedureFiltering();
        const { doctors: pricingDoctors } = usePricingDoctors();

        const hash = typeof window !== 'undefined' ? window.location.hash : '';

        useEffect(() => {
            if (hash) {
                setTimeout(() => {
                    const element = document.getElementById(hash.replace('#', ''));
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth' });
                    }
                }, 100);
            }
        }, [hash]);

        const updateBrowserPath = useCallback((nextPath: string, replace = false) => {
            if (typeof window === 'undefined' || window.location.pathname === nextPath) return;

            if (replace) {
                window.history.replaceState(window.history.state, '', nextPath);
                return;
            }

            window.history.pushState(window.history.state, '', nextPath);
        }, []);

        const loadProcedures = useCallback(async () => {
            const requestId = latestLoadRequestRef.current + 1;
            latestLoadRequestRef.current = requestId;

            try {
                setLoading(true);
                setError(null);
                const [proceduresRes, dbCategoriesRes] = await Promise.all([
                    adminApi.getProcedures({
                        activeOnly: true,
                        lang: currentLang,
                        search: deferredSearchQuery.trim() || undefined,
                    }),
                    adminApi.getProcedureCategories(true),
                ]);

                if (latestLoadRequestRef.current !== requestId) {
                    return;
                }

                const procedures = proceduresRes.data || [];
                const dbCats = dbCategoriesRes.data || [];

                if (procedures.length > 0) {
                    const formattedCategories = formatProceduresToCategories(procedures, dbCats);
                    setCategories(formattedCategories);
                } else {
                    setCategories([]);
                }
            } catch (err) {
                if (latestLoadRequestRef.current !== requestId) {
                    return;
                }
                logger.error('Failed to load procedures:', { error: err });
                setError('Nie udało się załadować zabiegów. Spróbuj ponownie później.');
            } finally {
                if (latestLoadRequestRef.current === requestId) {
                    setLoading(false);
                    setHasLoadedOnce(true);
                }
            }
        }, [currentLang, deferredSearchQuery]);

        useEffect(() => {
            loadProcedures();
        }, [loadProcedures]);

        const formatProceduresToCategories = (
            procedures: Procedure[],
            dbCats: DbProcedureCategory[]
        ): ProcedureCategoryView[] => {
            const categoryMap = new Map<string, ProcedureCategoryView>();
            const dbCategoryVisuals = buildProcedureCategoryVisualMap(dbCats);

            procedures.forEach((procedure) => {
                const categoryName = normalizeProcedureCategoryName(procedure.category);
                const subcategoryKey = procedure.subcategory;

                if (!categoryMap.has(categoryName)) {
                    const dbCategory = dbCategoryVisuals.get(
                        getProcedureCategoryMatchKey(categoryName)
                    );
                    const slug = dbCategory?.key || categoryName.toLowerCase().replace(/\s+/g, '-');

                    categoryMap.set(categoryName, {
                        key: slug,
                        name: categoryName,
                        iconUrl: dbCategory?.iconUrl,
                        backgroundImageUrl: dbCategory?.backgroundImageUrl,
                        subcategories: [],
                        items: [],
                    });
                }

                const category = categoryMap.get(categoryName)!;

                const item: ProcedureItemView = {
                    key: procedure.slug,
                    image:
                        resolveMediaUrl(procedure.image_url || '') ||
                        '/images/procedures/general.png',
                    name: procedure.name,
                    description: procedure.description,
                    price: procedure.price,
                    duration: procedure.duration_minutes,
                    requirements: procedure.requirements,
                    preparations: procedure.preparations,
                    contraindications: procedure.contraindications,
                    adverseEvents: procedure.adverse_events,
                    doctorIds: normalizeDoctorIds(
                        procedure.assigned_staff_ids,
                        procedure.staff_ids,
                        (procedure.assigned_staff || []).map((staff) => staff.id)
                    ),
                };

                if (subcategoryKey) {
                    let subcategory = category.subcategories?.find(
                        (s) => s.name === subcategoryKey
                    );
                    if (!subcategory) {
                        subcategory = {
                            key: subcategoryKey.toLowerCase().replace(/\s+/g, '-'),
                            name: subcategoryKey,
                            items: [],
                        };
                        category.subcategories!.push(subcategory);
                    }
                    subcategory.items.push(item);
                } else {
                    category.items!.push(item);
                }
            });

            return Array.from(categoryMap.values());
        };

        const openProcedureBySlug = useCallback(
            async (
                procedureSlug: string,
                procedureSummary?: ProcedureItemView,
                options?: { updateUrl?: boolean; replaceHistory?: boolean }
            ) => {
                const requestId = latestProcedureRequestRef.current + 1;
                latestProcedureRequestRef.current = requestId;
                openingSlugRef.current = procedureSlug;
                if (options?.updateUrl) {
                    const nextPath = `${buildProceduresBasePath(pathname, currentLang)}/${procedureSlug}`;
                    updateBrowserPath(nextPath, options.replaceHistory);
                }

                try {
                    const [response, mediaAssets] = await Promise.all([
                        adminApi.getProcedure(procedureSlug, currentLang),
                        fetchProcedureMediaAssets(procedureSlug),
                    ]);

                    if (latestProcedureRequestRef.current !== requestId || !response.data) {
                        return;
                    }

                    const fullProcedure = response.data;
                    const faqs = extractFaqsFromTreatment(
                        fullProcedure.treatment?.structured_sections,
                        fullProcedure.treatment?.runtime_field_values
                    );
                    const structuredSections = normalizeStructuredSectionsForModal(
                        mergeProcedureStructuredSectionsFromTreatment(fullProcedure.treatment)
                    );
                    setSelectedProcedure({
                        slug: fullProcedure.slug,
                        title: fullProcedure.name,
                        description: fullProcedure.description || '',
                        longDescription: fullProcedure.detailed_description || undefined,
                        image:
                            resolveMediaUrl(fullProcedure.image_url || '') ||
                            procedureSummary?.image,
                        price: fullProcedure.price,
                        duration: fullProcedure.duration_minutes,
                        requirements: fullProcedure.requirements || procedureSummary?.requirements,
                        preparations: fullProcedure.preparations || procedureSummary?.preparations,
                        contraindications:
                            fullProcedure.contraindications || procedureSummary?.contraindications,
                        adverseEvents:
                            fullProcedure.adverse_events || procedureSummary?.adverseEvents,
                        subcategory: fullProcedure.subcategory,
                        assignedStaff: (fullProcedure.assigned_staff || []).map((staff) => ({
                            ...staff,
                            image_url: resolveMediaUrl(staff.image_url || '') || undefined,
                        })),
                        steps: (fullProcedure.steps || []).map((step) => ({
                            ...step,
                            image_url: resolveMediaUrl(step.image_url || '') || undefined,
                        })),
                        mediaAssets: mediaAssets.map((asset) => ({
                            ...asset,
                            url: resolveMediaUrl(asset.url) || asset.url,
                            cdnUrl: resolveMediaUrl(asset.cdnUrl || '') || asset.cdnUrl,
                            posterUrl: resolveMediaUrl(asset.posterUrl || '') || asset.posterUrl,
                        })),
                        faqs,
                        structuredSections,
                    });

                    if (options?.updateUrl) {
                        const nextPath = `${buildProceduresBasePath(pathname, currentLang)}/${fullProcedure.slug}`;
                        updateBrowserPath(nextPath, options.replaceHistory);
                    }
                } catch (err) {
                    if (latestProcedureRequestRef.current !== requestId) {
                        return;
                    }
                    if (err instanceof AdminApiError && err.status === 404) {
                        logger.warn('Procedure not found for full details fetch:', {
                            error: err,
                            slug: procedureSlug,
                        });
                    } else {
                        logger.error('Failed to fetch full procedure details:', { error: err });
                    }
                } finally {
                    if (
                        latestProcedureRequestRef.current === requestId &&
                        openingSlugRef.current === procedureSlug
                    ) {
                        openingSlugRef.current = null;
                    }
                }
            },
            [currentLang, pathname, setSelectedProcedure, updateBrowserPath]
        );

        const handleProcedureSelect = useCallback(
            async (categoryKey: string, subCategoryKey: string | null, itemKey: string) => {
                let procedureSummary: ProcedureItemView | undefined;
                const category = categories.find((c) => c.key === categoryKey);

                if (category) {
                    if (subCategoryKey) {
                        const subcategory = category.subcategories?.find(
                            (s) => s.key === subCategoryKey
                        );
                        procedureSummary = subcategory?.items.find((i) => i.key === itemKey);
                    } else {
                        procedureSummary = category.items?.find((i) => i.key === itemKey);
                    }
                }

                if (procedureSummary?.key) {
                    await openProcedureBySlug(procedureSummary.key, procedureSummary, {
                        updateUrl: true,
                    });
                }
            },
            [categories, openProcedureBySlug]
        );

        const handleProcedureClickWithData = async (
            e: React.MouseEvent,
            categoryKey: string,
            subCategoryKey: string | null,
            itemKey: string
        ) => {
            e.stopPropagation();

            await handleProcedureSelect(categoryKey, subCategoryKey, itemKey);
        };

        const routeProcedureSlug = useMemo(
            () =>
                extractProcedureSlugFromPath(
                    typeof window !== 'undefined' ? window.location.pathname : pathname
                ),
            [pathname, selectedProcedure]
        );

        useEffect(() => {
            if (!routeProcedureSlug) {
                if (selectedProcedure) {
                    setSelectedProcedure(null);
                }
                return;
            }

            if (selectedProcedure?.slug === routeProcedureSlug) {
                return;
            }

            if (openingSlugRef.current === routeProcedureSlug) {
                return;
            }

            void openProcedureBySlug(routeProcedureSlug);
        }, [openProcedureBySlug, routeProcedureSlug, selectedProcedure, setSelectedProcedure]);

        useEffect(() => {
            if (initialSlugHandledRef.current || !initialProcedureSlug) {
                return;
            }

            initialSlugHandledRef.current = true;

            if (
                selectedProcedure?.slug === initialProcedureSlug ||
                openingSlugRef.current === initialProcedureSlug
            ) {
                return;
            }

            void openProcedureBySlug(initialProcedureSlug);
        }, [initialProcedureSlug, openProcedureBySlug, selectedProcedure]);

        const filteredCategories = useMemo(() => {
            if (selectedDoctorId === null) {
                return categories;
            }

            return categories
                .map((category) => {
                    const directItems = (category.items || []).filter((item) =>
                        item.doctorIds.includes(selectedDoctorId)
                    );
                    const filteredSubcategories = (category.subcategories || [])
                        .map((subcategory) => ({
                            ...subcategory,
                            items: subcategory.items.filter((item) =>
                                item.doctorIds.includes(selectedDoctorId)
                            ),
                        }))
                        .filter((subcategory) => subcategory.items.length > 0);

                    return {
                        ...category,
                        items: directItems,
                        subcategories: filteredSubcategories,
                    };
                })
                .filter(
                    (category) =>
                        (category.items?.length || 0) > 0 ||
                        (category.subcategories?.length || 0) > 0
                );
        }, [categories, selectedDoctorId]);

        const isSearchActive = deferredSearchQuery.trim().length > 0;
        const hasActiveFilters = isSearchActive || selectedDoctorId !== null;

        const flatSearchResults = useMemo(() => {
            if (!isSearchActive) return [];
            const results: {
                categoryKey: string;
                subCategoryKey: string | null;
                item: ProcedureItemView;
            }[] = [];
            for (const category of filteredCategories) {
                for (const item of category.items ?? []) {
                    results.push({ categoryKey: category.key, subCategoryKey: null, item });
                }
                for (const sub of category.subcategories ?? []) {
                    for (const item of sub.items) {
                        results.push({ categoryKey: category.key, subCategoryKey: sub.key, item });
                    }
                }
            }
            return results;
        }, [isSearchActive, filteredCategories]);

        const handleModalClose = useCallback(() => {
            setSelectedProcedure(null);
            updateBrowserPath(buildProceduresBasePath(pathname, currentLang), true);
        }, [currentLang, pathname, setSelectedProcedure, updateBrowserPath]);

        const clearInteractiveFilters = useCallback(() => {
            setSearchQuery('');
            setSelectedDoctorId(null);
        }, []);

        if (loading && !hasLoadedOnce) {
            return (
                <section className="py-6 overflow-hidden bg-transparent">
                    <div
                        className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32"
                        style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                    >
                        <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                                <div className="rounded-[2rem] border border-white/20 bg-white/35 dark:bg-white/10 backdrop-blur-xl p-8 md:p-12 animate-pulse">
                                    <div className="h-12 w-12 rounded-full mx-auto bg-white/40 dark:bg-white/20 mb-8" />
                                    <div className="h-10 md:h-12 w-3/4 mx-auto rounded-xl bg-white/45 dark:bg-white/20 mb-6" />
                                    <div className="h-4 w-1/2 mx-auto rounded bg-white/35 dark:bg-white/15" />
                                </div>
                            </div>
                        </section>

                        <div className="space-y-4 pb-12">
                            <div className="h-14 rounded-2xl bg-white/35 dark:bg-white/10 backdrop-blur-md animate-pulse" />
                            <div className="h-64 rounded-2xl bg-white/30 dark:bg-white/8 backdrop-blur-md animate-pulse" />
                            <div className="h-64 rounded-2xl bg-white/30 dark:bg-white/8 backdrop-blur-md animate-pulse" />
                        </div>
                    </div>
                </section>
            );
        }

        if (error) {
            return (
                <section className="py-6 overflow-hidden bg-transparent">
                    <div
                        className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32"
                        style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                    >
                        <div className="text-center py-12 text-red-500">
                            <p>{error}</p>
                            {searchQuery.trim().length > 0 && (
                                <button
                                    onClick={() => {
                                        /* TODO: implement clear search */
                                    }}
                                >
                                    Spróbuj ponownie
                                </button>
                            )}
                        </div>
                    </div>
                </section>
            );
        }

        if (categories.length === 0 && !hasActiveFilters) {
            return (
                <section className="py-6 overflow-hidden bg-transparent">
                    <div
                        className="text-center py-12 text-gray-500"
                        style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                    >
                        <p>{t('pricing.noProceduresAvailable', 'Brak dostępnych zabiegów.')}</p>
                    </div>
                </section>
            );
        }

        const hasFilteredResults = filteredCategories.length > 0;

        return (
            <section className="py-6 overflow-hidden bg-transparent">
                <div
                    className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32"
                    style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                >
                    <section
                        data-bp="procedures-intro"
                        className="relative pt-12 pb-16 overflow-visible bg-transparent"
                    >
                        <SectionIntroPanel
                            titleFontFamily={procedureAndCategoryNameFontFamily}
                            title={
                                <span
                                    style={{
                                        color: 'rgb(119, 82, 98)',
                                    }}
                                >
                                    {t('proceduresDetailed.title')}
                                </span>
                            }
                        />
                    </section>

                    <LayoutGroup id="procedures-shared-elements">
                        {/* Search bar panel (aligned with UnifiedPriceList / PricingHeaderPanel) */}
                        <div className="relative mb-8 overflow-hidden rounded-[1.25rem] border border-white/25 bg-white/30 backdrop-blur-2xl shadow-[0_12px_40px_-16px_rgba(45,32,44,0.12),inset_0_1px_0_rgba(255,255,255,0.35)]">
                            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />

                            <div className="px-4 pt-6 pb-4 min-[390px]:px-5 sm:px-6 sm:pt-7 sm:pb-5 lg:px-8 lg:pt-8 lg:pb-6 text-center">
                                {isSearchActive && (
                                    <h2
                                        className="mt-1"
                                        style={{
                                            ...typography.title,
                                            fontFamily: procedureAndCategoryNameFontFamily,
                                            color: color.textHeading,
                                        }}
                                    >
                                        {t('pricing.searchResultsHeading', 'Matching procedures')}
                                    </h2>
                                )}

                                <div className="mt-6 flex justify-center sm:mt-7">
                                    <a
                                        href={`/${currentLang}/konsultacja`}
                                        onClick={() =>
                                            trackPriceListConsultationCta('procedures_search_panel')
                                        }
                                        className="group relative inline-flex min-h-[56px] items-center justify-center gap-3 overflow-hidden rounded-full px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:text-[#4B2F3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/35 motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[60px] sm:px-10 sm:py-4 sm:text-[13px]"
                                        style={{
                                            color: color.plumDeep,
                                            background:
                                                'linear-gradient(135deg,rgba(255,253,250,0.98) 0%,rgba(249,241,232,0.95) 48%,rgba(206,163,120,0.26) 100%)',
                                            border: '1px solid rgba(184,132,90,0.34)',
                                            boxShadow:
                                                '0 18px 32px rgba(63,33,46,0.14), inset 0 1px 0 rgba(255,255,255,0.88), inset 0 -1px 0 rgba(119,82,98,0.08)',
                                        }}
                                        aria-label={t(
                                            'pricing.consultationCtaAria',
                                            'Request private consultation'
                                        )}
                                    >
                                        <span
                                            className="absolute inset-0 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 motion-reduce:transition-none"
                                            aria-hidden
                                            style={{
                                                background:
                                                    'linear-gradient(120deg,rgba(255,255,255,0) 0%,rgba(255,255,255,0.28) 34%,rgba(255,255,255,0.08) 100%)',
                                            }}
                                        />
                                        <span
                                            className="relative h-2.5 w-2.5 shrink-0 rounded-full"
                                            aria-hidden
                                            style={{
                                                background:
                                                    'linear-gradient(135deg,#CEA378 0%,#B8845A 100%)',
                                                boxShadow: '0 0 0 5px rgba(206,163,120,0.16)',
                                            }}
                                        />
                                        <span className="relative">
                                            {t('pricing.consultationCta', 'Request Private Consultation')}
                                        </span>
                                    </a>
                                </div>
                            </div>

                            <div
                                className="h-[1px] mx-4 sm:mx-6 lg:mx-8"
                                style={{
                                    background:
                                        'linear-gradient(90deg,transparent 0%,rgba(119,82,98,0.22) 20%,rgba(174,145,157,0.35) 50%,rgba(119,82,98,0.22) 80%,transparent 100%)',
                                }}
                            />

                            <div className="px-4 py-3 min-[390px]:px-5 sm:px-6 sm:py-4 lg:px-8">
                                <ul
                                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4"
                                    aria-label={t('pricing.headerGuideAria', 'Price list guide')}
                                >
                                    {[
                                        t('pricing.headerGuideSearch', 'Search via procedure name'),
                                        t('pricing.headerGuideDoctor', 'Filter procedures by doctor'),
                                        t('pricing.headerGuideBrowse', 'Browse manually'),
                                    ].map((item) => (
                                        <li
                                            key={item}
                                            className="flex items-center gap-2.5 rounded-full px-3.5 py-2.5"
                                            style={{
                                                background:
                                                    'linear-gradient(145deg,rgba(255,253,250,0.72) 0%,rgba(245,237,228,0.56) 100%)',
                                                border: '1px solid rgba(174,145,157,0.18)',
                                                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.62)',
                                            }}
                                        >
                                            <span
                                                className="h-2 w-2 shrink-0 rounded-full"
                                                aria-hidden
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg,#CEA378 0%,#B8845A 100%)',
                                                    boxShadow: '0 0 0 4px rgba(206,163,120,0.12)',
                                                }}
                                            />
                                            <span
                                                className="text-[11px] font-semibold uppercase tracking-[0.12em] sm:text-[11.5px]"
                                                style={{
                                                    color: color.textBody,
                                                }}
                                            >
                                                {item}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div
                                className="h-[1px] mx-4 sm:mx-6 lg:mx-8"
                                style={{
                                    background:
                                        'linear-gradient(90deg,transparent 0%,rgba(119,82,98,0.22) 20%,rgba(174,145,157,0.35) 50%,rgba(119,82,98,0.22) 80%,transparent 100%)',
                                }}
                            />

                            <div
                                className={
                                    UNIFIED_PROCEDURE_SEARCH_BAR.layout.proceduresPanelClassName
                                }
                            >
                                <ProcedureSearchBar
                                    value={searchQuery}
                                    onChange={setSearchQuery}
                                    id={UNIFIED_PROCEDURE_SEARCH_BAR.ids.procedures}
                                    className={
                                        UNIFIED_PROCEDURE_SEARCH_BAR.layout
                                            .proceduresSearchClassName
                                    }
                                    fontFamily={procedureAndCategoryNameFontFamily}
                                    label={t(
                                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.labelKey,
                                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.labelFallback
                                    )}
                                    placeholder={t(
                                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.placeholderKey,
                                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.placeholderFallback
                                    )}
                                    clearSearchAriaLabel={t(
                                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.clearSearchKey,
                                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.clearSearchFallback
                                    )}
                                />
                            </div>

                            {pricingDoctors.length > 0 && (
                                <>
                                    <div className="mx-4 h-px bg-gradient-to-r from-transparent via-[rgba(174,145,157,0.35)] to-transparent sm:mx-6 lg:mx-8" />
                                    <div className="px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8">
                                        <label className="mb-3 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877]">
                                            {t('pricing.filterByDoctor', 'Filter by doctor')}
                                        </label>
                                        <DoctorSelectionCards
                                            doctors={pricingDoctors}
                                            selectedDoctorId={selectedDoctorId}
                                            onSelect={setSelectedDoctorId}
                                            t={t}
                                        />
                                    </div>
                                </>
                            )}

                            {hasActiveFilters && (
                                <>
                                    <div className="mx-4 h-px bg-gradient-to-r from-transparent via-[rgba(174,145,157,0.35)] to-transparent sm:mx-6 lg:mx-8" />
                                    <div className="px-4 py-3 sm:px-6 lg:px-8">
                                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                            <p className="text-[12px] leading-relaxed text-[#6A4A58]">
                                                {isSearchActive
                                                    ? t(
                                                          'pricing.searchAssist',
                                                          'Refine your search or clear filters to return to the full categorized list.'
                                                      )
                                                    : t(
                                                          'pricing.filterAssist',
                                                          'A physician filter is active. Clear filters to compare the full clinic price list.'
                                                      )}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={clearInteractiveFilters}
                                                className="inline-flex items-center justify-center rounded-full border border-[rgba(119,82,98,0.2)] bg-[rgba(240,232,223,0.7)] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#775262] transition-colors duration-200 hover:text-[#5B3B4A]"
                                            >
                                                {t('pricing.clearFilters', 'Clear filters')}
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/6 to-transparent" />
                        </div>

                        {/* Procedure Listings */}
                        <div data-bp="procedure-filters">
                            {!hasFilteredResults ? (
                                <div className="rounded-[1.25rem] border border-white/25 bg-white/30 backdrop-blur-2xl px-6 py-12 text-center shadow-[0_12px_40px_-16px_rgba(45,32,44,0.12),inset_0_1px_0_rgba(255,255,255,0.35)]">
                                    <p className="text-[13px] leading-relaxed text-[#6A4A58]">
                                        {isSearchActive
                                            ? t(
                                                  'pricing.noSearchResults',
                                                  'No procedures match your search.'
                                              )
                                            : t(
                                                  'pricing.noDoctorResults',
                                                  'No procedures match the selected physician.'
                                              )}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={clearInteractiveFilters}
                                        className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-[#775262] underline underline-offset-4 decoration-[#866877]/40 transition-colors duration-150 hover:text-[#5B3B4A]"
                                    >
                                        {t('pricing.clearFilters', 'Clear filters')}
                                    </button>
                                </div>
                            ) : isSearchActive ? (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-3.5">
                                    {flatSearchResults.map(
                                        ({ categoryKey, subCategoryKey, item }, idx) => (
                                            <ProcedureCard
                                                key={item.key}
                                                categoryKey={categoryKey}
                                                subCategoryKey={subCategoryKey}
                                                itemKey={item.key}
                                                name={item.name}
                                                image={item.image}
                                                description={item.description}
                                                duration={item.duration}
                                                price={item.price}
                                                index={idx}
                                                onClick={(e) =>
                                                    handleProcedureClickWithData(
                                                        e,
                                                        categoryKey,
                                                        subCategoryKey,
                                                        item.key
                                                    )
                                                }
                                            />
                                        )
                                    )}
                                </div>
                            ) : (
                                <ProcedureFilters
                                    categories={filteredCategories}
                                    expandedCategory={expandedCategory}
                                    expandedSubcategory={expandedSubcategory}
                                    onCategoryToggle={handleCategoryToggle}
                                    onSubcategoryToggle={handleSubcategoryToggle}
                                    onProcedureClick={handleProcedureClickWithData}
                                />
                            )}
                        </div>

                        {selectedProcedure && (
                            <ProcedureModal
                                selectedItem={selectedProcedure}
                                onClose={handleModalClose}
                            />
                        )}
                    </LayoutGroup>
                </div>
            </section>
        );
    }
);

DetailedProcedures.displayName = 'DetailedProcedures';

export default DetailedProcedures;
