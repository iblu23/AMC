'use client';
import { logger } from '@/lib/client-logger';

import { useCallback, useDeferredValue, useEffect, memo, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { LayoutGroup } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { STALE } from '@/lib/queryClient';
import { useProcedureFiltering } from '../hooks/useProcedureFiltering';
import ProcedureFilters from './ProcedureFilters';
import ProcedureCard from './ProcedureCard';
import {
    adminApi,
    AdminApiError,
    type ApiResponse,
    type ProcedureMediaAsset,
    type Procedure,
    type ProcedureCategory as DbProcedureCategory,
    type ProcedureStructuredSection,
} from '../services/adminApi';
import SectionIntroPanel from './SectionIntroPanel';
import {
    buildProcedureCategoryVisualMap,
    getProcedureCategoryMatchKey,
    normalizeProcedureCategoryName,
} from '@/lib/procedureCategoryVisuals';
import {
    resolveProcedureCategoryTitle,
    resolveProcedureSubcategoryTitle,
} from '@/lib/procedureTaxonomyI18n';
import {
    mergeProcedureStructuredSectionsFromTreatment,
    normalizeStructuredSectionsForModal,
} from '@/features/procedures/utils/treatmentStructuredSections';
import { usePricingDoctors } from '@/hooks/useDoctorPricing';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import PricingHeaderPanel from './pricing/PricingHeaderPanel';
import type { PriceListFilterChip } from './pricing/priceListFilters';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const ProcedureModal = dynamic(() => import('./ProcedureModalBridge'), {
    ssr: false,
    loading: () => null,
});

type ProcedureCategoryView = {
    key: string;
    name: string;
    canonicalName: string;
    iconUrl?: string;
    backgroundImageUrl?: string;
    subcategories?: ProcedureSubcategoryView[];
    items?: ProcedureItemView[];
};

type ProcedureSubcategoryView = {
    key: string;
    name: string;
    canonicalName: string;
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
        const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null);
        const [selectedSubcategoryKey, setSelectedSubcategoryKey] = useState<string | null>(null);
        const deferredSearchQuery = useDeferredValue(searchQuery);
        const debouncedSearchQuery = useDebouncedValue(deferredSearchQuery, 300);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState<string | null>(null);
        const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
        const openingSlugRef = useRef<string | null>(null);
        const initialSlugHandledRef = useRef(false);
        const latestLoadRequestRef = useRef(0);
        const latestProcedureRequestRef = useRef(0);
        const [loadingProcedureDetail, setLoadingProcedureDetail] = useState(false);
        const queryClient = useQueryClient();
        // Ref kept in sync each render — used in callbacks without closure staleness.
        const categoriesRef = useRef<ProcedureCategoryView[]>([]);
        categoriesRef.current = categories;

        const {
            selectedProcedure,
            setSelectedProcedure,
            expandedCategory,
            expandedSubcategory,
            handleCategoryToggle,
            handleSubcategoryToggle,
        } = useProcedureFiltering();
        const { doctors: pricingDoctors } = usePricingDoctors();

        const prefetchProcedureData = useCallback(
            (slug: string) => {
                // Prefetch procedure detail — resolved instantly by ensureQueryData on click.
                void queryClient.prefetchQuery({
                    queryKey: ['procedure', slug, currentLang],
                    queryFn: () => adminApi.getProcedure(slug, currentLang),
                    staleTime: STALE.content,
                });
                // Prefetch associated media.
                void queryClient.prefetchQuery({
                    queryKey: ['procedure-media', slug],
                    queryFn: () => fetchProcedureMediaAssets(slug),
                    staleTime: STALE.content,
                });
                // Warm the browser image cache so the hero image renders instantly.
                const allItems = categoriesRef.current.flatMap((c) => [
                    ...(c.items ?? []),
                    ...(c.subcategories ?? []).flatMap((s) => s.items),
                ]);
                const target = allItems.find((i) => i.key === slug);
                if (target?.image && typeof window !== 'undefined') {
                    const img = new window.Image();
                    img.src = target.image;
                }
            },
            [currentLang, queryClient]
        );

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
                        search: debouncedSearchQuery.trim() || undefined,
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
        }, [currentLang, debouncedSearchQuery]);

        const getCategoryLabel = useCallback(
            (category: Pick<ProcedureCategoryView, 'key' | 'name' | 'canonicalName'>) =>
                resolveProcedureCategoryTitle(
                    t,
                    [category.canonicalName, category.name, category.key],
                    category.name
                ),
            [t]
        );

        const getSubcategoryLabel = useCallback(
            (
                category: Pick<ProcedureCategoryView, 'key' | 'canonicalName'>,
                subcategory: Pick<ProcedureSubcategoryView, 'key' | 'name' | 'canonicalName'>
            ) =>
                resolveProcedureSubcategoryTitle(
                    t,
                    [
                        subcategory.canonicalName,
                        subcategory.name,
                        subcategory.key,
                        category.canonicalName,
                    ],
                    subcategory.name
                ),
            [t]
        );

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
                const categoryCanonicalName = normalizeProcedureCategoryName(
                    procedure.category_canonical ?? procedure.category
                );
                const categoryDisplayName = normalizeProcedureCategoryName(procedure.category);
                const subcategoryCanonicalName =
                    typeof procedure.subcategory_canonical === 'string' &&
                    procedure.subcategory_canonical.trim().length > 0
                        ? procedure.subcategory_canonical.trim()
                        : typeof procedure.subcategory === 'string' &&
                            procedure.subcategory.trim().length > 0
                          ? procedure.subcategory.trim()
                          : null;
                const subcategoryDisplayName =
                    typeof procedure.subcategory === 'string' &&
                    procedure.subcategory.trim().length > 0
                        ? procedure.subcategory.trim()
                        : subcategoryCanonicalName;

                const dbCategory = dbCategoryVisuals.get(
                    getProcedureCategoryMatchKey(categoryCanonicalName)
                );
                const categoryKey =
                    dbCategory?.key || categoryCanonicalName.toLowerCase().replace(/\s+/g, '-');

                if (!categoryMap.has(categoryKey)) {
                    categoryMap.set(categoryKey, {
                        key: categoryKey,
                        name: categoryDisplayName,
                        canonicalName: categoryCanonicalName,
                        iconUrl: dbCategory?.iconUrl
                            ? resolveMediaUrl(dbCategory.iconUrl)
                            : undefined,
                        backgroundImageUrl: dbCategory?.backgroundImageUrl
                            ? resolveMediaUrl(dbCategory.backgroundImageUrl)
                            : undefined,
                        subcategories: [],
                        items: [],
                    });
                }

                const category = categoryMap.get(categoryKey)!;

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

                if (subcategoryCanonicalName) {
                    const normalizedSubcategoryKey = subcategoryCanonicalName
                        .toLowerCase()
                        .replace(/\s+/g, '-');
                    let subcategory = category.subcategories?.find(
                        (s) => s.key === normalizedSubcategoryKey
                    );
                    if (!subcategory) {
                        subcategory = {
                            key: normalizedSubcategoryKey,
                            name: subcategoryDisplayName ?? subcategoryCanonicalName,
                            canonicalName: subcategoryCanonicalName,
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

                // OPTIMISTIC OPEN — show the modal immediately with card summary data
                // so the user sees a response on the same frame as the click.
                if (procedureSummary) {
                    setSelectedProcedure({
                        slug: procedureSummary.key,
                        title: procedureSummary.name || procedureSlug,
                        description: procedureSummary.description || '',
                        image: procedureSummary.image,
                        duration: procedureSummary.duration,
                        requirements: procedureSummary.requirements,
                        preparations: procedureSummary.preparations,
                        contraindications: procedureSummary.contraindications,
                        adverseEvents: procedureSummary.adverseEvents,
                        steps: [],
                        mediaAssets: [],
                        assignedStaff: [],
                        faqs: [],
                        structuredSections: [],
                    });
                    setLoadingProcedureDetail(true);
                }

                try {
                    // Use TanStack cache (populated by pointer-enter prefetch) or fetch fresh.
                    // If prefetched on hover, both calls resolve synchronously from cache (0 ms).
                    const [response, mediaAssets] = await Promise.all([
                        queryClient.ensureQueryData<ApiResponse<Procedure>>({
                            queryKey: ['procedure', procedureSlug, currentLang],
                            queryFn: () => adminApi.getProcedure(procedureSlug, currentLang),
                            staleTime: STALE.content,
                        }),
                        queryClient.ensureQueryData<ProcedureMediaAsset[]>({
                            queryKey: ['procedure-media', procedureSlug],
                            queryFn: () => fetchProcedureMediaAssets(procedureSlug),
                            staleTime: STALE.content,
                        }),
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
                        durationDisplay: fullProcedure.treatment?.duration?.trim() || undefined,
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
                        setLoadingProcedureDetail(false);
                    }
                }
            },
            [currentLang, pathname, queryClient, setSelectedProcedure, updateBrowserPath]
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

        const handleProcedureClickWithData = useCallback(
            async (
                e: React.MouseEvent,
                categoryKey: string,
                subCategoryKey: string | null,
                itemKey: string
            ) => {
                e.stopPropagation();

                await handleProcedureSelect(categoryKey, subCategoryKey, itemKey);
            },
            [handleProcedureSelect]
        );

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

        const categoryOptions = useMemo(
            () =>
                filteredCategories.map((category) => ({
                    key: category.key,
                    label: getCategoryLabel(category),
                })),
            [filteredCategories, getCategoryLabel]
        );

        const categoryConstrainedCategories = useMemo(() => {
            if (selectedCategoryKey === null) {
                return filteredCategories;
            }
            return filteredCategories.filter((category) => category.key === selectedCategoryKey);
        }, [filteredCategories, selectedCategoryKey]);

        const subcategoryOptions = useMemo(() => {
            const optionsMap = new Map<string, string>();
            categoryConstrainedCategories.forEach((category) => {
                (category.subcategories ?? []).forEach((subcategory) => {
                    optionsMap.set(subcategory.key, getSubcategoryLabel(category, subcategory));
                });
            });

            return Array.from(optionsMap.entries()).map(([key, label]) => ({ key, label }));
        }, [categoryConstrainedCategories, getSubcategoryLabel]);

        useEffect(() => {
            if (selectedCategoryKey) {
                const categoryStillAvailable = categoryOptions.some(
                    (category) => category.key === selectedCategoryKey
                );
                if (!categoryStillAvailable) {
                    setSelectedCategoryKey(null);
                }
            }

            if (selectedSubcategoryKey) {
                const subcategoryStillAvailable = subcategoryOptions.some(
                    (subcategory) => subcategory.key === selectedSubcategoryKey
                );
                if (!subcategoryStillAvailable) {
                    setSelectedSubcategoryKey(null);
                }
            }
        }, [categoryOptions, selectedCategoryKey, selectedSubcategoryKey, subcategoryOptions]);

        const taxonomyFilteredCategories = useMemo(() => {
            return categoryConstrainedCategories
                .map((category) => {
                    if (!selectedSubcategoryKey) {
                        return category;
                    }

                    const subcategories = (category.subcategories ?? []).filter(
                        (subcategory) => subcategory.key === selectedSubcategoryKey
                    );

                    return {
                        ...category,
                        subcategories,
                        items: selectedSubcategoryKey ? [] : category.items,
                    };
                })
                .filter(
                    (category) =>
                        (category.items?.length ?? 0) > 0 ||
                        (category.subcategories?.length ?? 0) > 0
                );
        }, [categoryConstrainedCategories, selectedSubcategoryKey]);

        const isSearchActive = deferredSearchQuery.trim().length > 0;
        const hasActiveFilters =
            isSearchActive ||
            selectedDoctorId !== null ||
            selectedCategoryKey !== null ||
            selectedSubcategoryKey !== null;

        const flatSearchResults = useMemo(() => {
            if (!isSearchActive) return [];
            const results: {
                categoryKey: string;
                subCategoryKey: string | null;
                item: ProcedureItemView;
            }[] = [];
            for (const category of taxonomyFilteredCategories) {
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
        }, [isSearchActive, taxonomyFilteredCategories]);

        const totalProcedures = useMemo(
            () =>
                taxonomyFilteredCategories.reduce(
                    (sum, category) =>
                        sum +
                        (category.items?.length ?? 0) +
                        (category.subcategories?.reduce((acc, sub) => acc + sub.items.length, 0) ??
                            0),
                    0
                ),
            [taxonomyFilteredCategories]
        );

        const handleModalClose = useCallback(() => {
            setSelectedProcedure(null);
            setLoadingProcedureDetail(false);
            updateBrowserPath(buildProceduresBasePath(pathname, currentLang), true);
        }, [currentLang, pathname, setSelectedProcedure, updateBrowserPath]);

        const clearInteractiveFilters = useCallback(() => {
            setSearchQuery('');
            setSelectedDoctorId(null);
            setSelectedCategoryKey(null);
            setSelectedSubcategoryKey(null);
        }, []);

        const filterChips = useMemo<PriceListFilterChip[]>(() => {
            const chips: PriceListFilterChip[] = [];

            if (selectedDoctorId !== null) {
                const selectedDoctor = pricingDoctors.find(
                    (doctor) => doctor.id === selectedDoctorId
                );
                if (selectedDoctor) {
                    chips.push({
                        id: `doctor-${selectedDoctor.id}`,
                        category: t('pricing.filterChip.doctorCategory', 'Doctor'),
                        value: selectedDoctor.name,
                        detail: selectedDoctor.specialization ?? selectedDoctor.title ?? undefined,
                        doctor: selectedDoctor,
                        removeAriaLabel: t('pricing.filterChip.removeAria', {
                            defaultValue: 'Remove filter: {label}',
                            label: selectedDoctor.name,
                        }),
                        onRemove: () => setSelectedDoctorId(null),
                    });
                }
            }

            if (selectedCategoryKey) {
                const categoryLabel =
                    categoryOptions.find((category) => category.key === selectedCategoryKey)
                        ?.label ?? selectedCategoryKey;
                chips.push({
                    id: `category-${selectedCategoryKey}`,
                    category: t('pricing.categoryFilterLabel', 'Category'),
                    value: categoryLabel,
                    removeAriaLabel: t('pricing.filterChip.removeAria', {
                        defaultValue: 'Remove filter: {label}',
                        label: categoryLabel,
                    }),
                    onRemove: () => {
                        setSelectedCategoryKey(null);
                        setSelectedSubcategoryKey(null);
                    },
                });
            }

            if (selectedSubcategoryKey) {
                const subcategoryLabel =
                    subcategoryOptions.find(
                        (subcategory) => subcategory.key === selectedSubcategoryKey
                    )?.label ?? selectedSubcategoryKey;
                chips.push({
                    id: `subcategory-${selectedSubcategoryKey}`,
                    category: t('pricing.subcategoryFilterLabel', 'Subcategory'),
                    value: subcategoryLabel,
                    removeAriaLabel: t('pricing.filterChip.removeAria', {
                        defaultValue: 'Remove filter: {label}',
                        label: subcategoryLabel,
                    }),
                    onRemove: () => setSelectedSubcategoryKey(null),
                });
            }

            const trimmedSearch = searchQuery.trim();
            if (trimmedSearch.length > 0) {
                chips.push({
                    id: 'search',
                    category: t('pricing.filterChip.searchCategory', 'Search'),
                    value: trimmedSearch,
                    removeAriaLabel: t('pricing.filterChip.removeAria', {
                        defaultValue: 'Remove filter: {label}',
                        label: trimmedSearch,
                    }),
                    onRemove: () => setSearchQuery(''),
                });
            }

            return chips;
        }, [
            categoryOptions,
            pricingDoctors,
            searchQuery,
            selectedCategoryKey,
            selectedDoctorId,
            selectedSubcategoryKey,
            subcategoryOptions,
            t,
        ]);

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

        const hasFilteredResults = taxonomyFilteredCategories.length > 0;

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
                        <PricingHeaderPanel
                            pricingDoctors={pricingDoctors}
                            selectedCurrency="PLN"
                            selectedDoctorId={selectedDoctorId}
                            selectedCategoryKey={selectedCategoryKey}
                            selectedSubcategoryKey={selectedSubcategoryKey}
                            categoryOptions={categoryOptions}
                            subcategoryOptions={subcategoryOptions}
                            searchQuery={searchQuery}
                            priceListFetching={loading}
                            totalProcedures={totalProcedures}
                            priceListView="card"
                            onSearchChange={setSearchQuery}
                            onCurrencyChange={() => {}}
                            onDoctorSelect={setSelectedDoctorId}
                            onCategorySelect={(categoryKey) => {
                                setSelectedCategoryKey(categoryKey);
                                setSelectedSubcategoryKey(null);
                            }}
                            onSubcategorySelect={setSelectedSubcategoryKey}
                            onPriceListViewChange={() => {}}
                            onClearFilters={clearInteractiveFilters}
                            filterChips={filterChips}
                            t={t}
                            showCurrencySelector={false}
                            showViewToggle={false}
                        />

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
                                                onClick={handleProcedureClickWithData}
                                                onPrefetchData={prefetchProcedureData}
                                            />
                                        )
                                    )}
                                </div>
                            ) : (
                                <ProcedureFilters
                                    categories={taxonomyFilteredCategories}
                                    expandedCategory={expandedCategory}
                                    expandedSubcategory={expandedSubcategory}
                                    onCategoryToggle={handleCategoryToggle}
                                    onSubcategoryToggle={handleSubcategoryToggle}
                                    onProcedureClick={handleProcedureClickWithData}
                                    onPrefetchData={prefetchProcedureData}
                                />
                            )}
                        </div>

                        {selectedProcedure && (
                            <ProcedureModal
                                selectedItem={selectedProcedure}
                                onClose={handleModalClose}
                                loading={loadingProcedureDetail}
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
