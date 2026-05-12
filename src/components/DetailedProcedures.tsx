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
    type Procedure,
    type ProcedureCategory as DbProcedureCategory,
} from '../services/adminApi';
import {
    buildProcedureCategoryVisualMap,
    getProcedureCategoryMatchKey,
    normalizeProcedureCategoryName,
} from '@/lib/procedureCategoryVisuals';
import SectionIntroPanel from './SectionIntroPanel';
import { usePricingDoctors } from '@/hooks/useDoctorPricing';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import PricingHeaderPanel from './pricing/PricingHeaderPanel';
import type { PriceListFilterChip } from './pricing/priceListFilters';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
    type ManagedTaxonomyLocale,
    resolveManagedTaxonomyLabel,
    toTaxonomyTranslationKey,
} from '@/lib/pricing/taxonomyTranslation';

const ProcedureModal = dynamic(() => import('./ProcedureModalBridge'), {
    ssr: false,
    loading: () => null,
});

let procedureModalChunkPrefetched = false;

const preloadProcedureModalChunk = (): void => {
    if (procedureModalChunkPrefetched) {
        return;
    }

    procedureModalChunkPrefetched = true;
    void import('./ProcedureModalBridge').catch(() => {
        procedureModalChunkPrefetched = false;
    });
};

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

type DetailedProceduresProps = {
    initialProcedureSlug?: string | null;
    initialProcedures?: Procedure[];
    initialCategories?: DbProcedureCategory[];
};

const getProceduresQueryKey = (locale: string, search?: string) =>
    ['procedures', locale, 'list', { activeOnly: true, search: search?.trim() || '' }] as const;

const getProcedureCategoriesQueryKey = (locale: string) =>
    ['procedures', locale, 'categories', { activeOnly: true }] as const;

const DEFAULT_PROCEDURE_PREFETCH_LIMIT = 8;

const PROCEDURE_PREFETCH_LIMIT = (() => {
    const parsed = Number.parseInt(process.env.NEXT_PUBLIC_PROCEDURE_PREFETCH_LIMIT ?? '', 10);

    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_PROCEDURE_PREFETCH_LIMIT;
})();

const isQueryFresh = (dataUpdatedAt: number | undefined, staleTime: number): boolean =>
    typeof dataUpdatedAt === 'number' &&
    dataUpdatedAt > 0 &&
    Date.now() - dataUpdatedAt < staleTime;

const buildSuccessResponse = <T,>(data: T): ApiResponse<T> => ({
    success: true,
    data,
});

type ProcedureTaxonomyLabelResolvers = {
    resolveCategoryLabel: (canonicalName: string, fallbackLabel: string) => string;
    resolveSubcategoryLabel: (
        canonicalName: string,
        fallbackLabel: string,
        managedLabels?:
            | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
            | null
    ) => string;
};

const formatProceduresToCategories = (
    procedures: Procedure[],
    dbCats: DbProcedureCategory[],
    labelResolvers?: ProcedureTaxonomyLabelResolvers
): ProcedureCategoryView[] => {
    const categoryMap = new Map<string, ProcedureCategoryView>();
    const dbCategoryVisuals = buildProcedureCategoryVisualMap(dbCats);

    // First, populate all categories from API with their icons
    // This ensures categories show even if matching logic fails
    dbCats.forEach((dbCat) => {
        const matchKey = getProcedureCategoryMatchKey(dbCat.name);
        const categoryKey = dbCat.slug || matchKey.replace(/\s+/g, '-');
        if (!categoryMap.has(categoryKey)) {
            const resolvedIconUrl = dbCat.icon_url ? resolveMediaUrl(dbCat.icon_url) : undefined;
            const canonicalCategoryName = normalizeProcedureCategoryName(dbCat.name);
            categoryMap.set(categoryKey, {
                key: categoryKey,
                name:
                    labelResolvers?.resolveCategoryLabel(
                        canonicalCategoryName,
                        canonicalCategoryName
                    ) ?? canonicalCategoryName,
                canonicalName: canonicalCategoryName,
                iconUrl: resolvedIconUrl,
                backgroundImageUrl: dbCat.background_image_url
                    ? resolveMediaUrl(dbCat.background_image_url)
                    : undefined,
                subcategories: [],
                items: [],
            });
        }
    });

    procedures.forEach((procedure) => {
        const categoryCanonicalName = normalizeProcedureCategoryName(
            procedure.category_canonical ?? procedure.category
        );
        const rawCategoryDisplayName = normalizeProcedureCategoryName(procedure.category);
        const categoryDisplayName =
            labelResolvers?.resolveCategoryLabel(categoryCanonicalName, rawCategoryDisplayName) ??
            rawCategoryDisplayName;
        const subcategoryCanonicalName =
            typeof procedure.subcategory_canonical === 'string' &&
            procedure.subcategory_canonical.trim().length > 0
                ? procedure.subcategory_canonical.trim()
                : typeof procedure.subcategory === 'string' &&
                    procedure.subcategory.trim().length > 0
                  ? procedure.subcategory.trim()
                  : null;
        const subcategoryDisplayName =
            typeof procedure.subcategory === 'string' && procedure.subcategory.trim().length > 0
                ? procedure.subcategory.trim()
                : subcategoryCanonicalName;
        const resolvedSubcategoryDisplayName =
            subcategoryCanonicalName != null
                ? (labelResolvers?.resolveSubcategoryLabel(
                      subcategoryCanonicalName,
                      subcategoryDisplayName ?? subcategoryCanonicalName,
                      procedure.subcategory_labels ?? null
                  ) ??
                  subcategoryDisplayName ??
                  subcategoryCanonicalName)
                : subcategoryDisplayName;

        const matchKey = getProcedureCategoryMatchKey(categoryCanonicalName);
        const dbCategory = dbCategoryVisuals.get(matchKey);
        const categoryKey =
            dbCategory?.key || categoryCanonicalName.toLowerCase().replace(/\s+/g, '-');

        if (!categoryMap.has(categoryKey)) {
            categoryMap.set(categoryKey, {
                key: categoryKey,
                name: categoryDisplayName,
                canonicalName: categoryCanonicalName,
                iconUrl: dbCategory?.iconUrl ? resolveMediaUrl(dbCategory.iconUrl) : undefined,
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
            image: resolveMediaUrl(procedure.image_url || '') || '/images/procedures/general.png',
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
                    name: resolvedSubcategoryDisplayName ?? subcategoryCanonicalName,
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

const DetailedProcedures = memo(
    ({ initialProcedureSlug, initialProcedures, initialCategories }: DetailedProceduresProps) => {
        const { t, i18n } = useTranslation();
        const pathname = usePathname();
        const currentLang = useMemo<ManagedTaxonomyLocale>(() => {
            const localeFromPath = resolveLocaleFromPathname(pathname);
            if (localeFromPath) {
                return localeFromPath as ManagedTaxonomyLocale;
            }

            const localeFromI18n = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
            return SUPPORTED_LOCALES.includes(localeFromI18n as (typeof SUPPORTED_LOCALES)[number])
                ? (localeFromI18n as ManagedTaxonomyLocale)
                : 'pl';
        }, [i18n.language, i18n.resolvedLanguage, pathname]);
        const resolveCategoryLabel = useCallback(
            (canonicalName: string, fallbackLabel: string) => {
                const sourceLabel = canonicalName.trim() || fallbackLabel.trim();
                if (!sourceLabel) {
                    return fallbackLabel;
                }

                return t(
                    `pricing.categoryLabels.${toTaxonomyTranslationKey(sourceLabel)}`,
                    fallbackLabel
                );
            },
            [t]
        );
        const resolveSubcategoryLabel = useCallback(
            (
                canonicalName: string,
                fallbackLabel: string,
                managedLabels?:
                    | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
                    | null
            ) => {
                const sourceLabel = canonicalName.trim() || fallbackLabel.trim();
                if (!sourceLabel) {
                    return fallbackLabel;
                }

                const managedLabel = resolveManagedTaxonomyLabel(
                    managedLabels,
                    currentLang,
                    fallbackLabel
                );
                if (managedLabel !== fallbackLabel) {
                    return managedLabel;
                }

                return t(
                    `pricing.subcategoryLabels.${toTaxonomyTranslationKey(sourceLabel)}`,
                    fallbackLabel
                );
            },
            [currentLang, t]
        );
        const hasInitialListingData =
            Array.isArray(initialProcedures) && Array.isArray(initialCategories);
        const initialFormattedCategories = useMemo(
            () =>
                hasInitialListingData
                    ? formatProceduresToCategories(initialProcedures, initialCategories, {
                          resolveCategoryLabel,
                          resolveSubcategoryLabel,
                      })
                    : [],
            [
                hasInitialListingData,
                initialCategories,
                initialProcedures,
                resolveCategoryLabel,
                resolveSubcategoryLabel,
            ]
        );
        const [categories, setCategories] = useState<ProcedureCategoryView[]>(
            () => initialFormattedCategories
        );
        const [searchQuery, setSearchQuery] = useState('');
        const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
        const deferredSearchQuery = useDeferredValue(searchQuery);
        const debouncedSearchQuery = useDebouncedValue(deferredSearchQuery, 300);
        const [loading, setLoading] = useState(() => !hasInitialListingData);
        const [error, setError] = useState<string | null>(null);
        const [hasLoadedOnce, setHasLoadedOnce] = useState(() => hasInitialListingData);
        const openingSlugRef = useRef<string | null>(null);
        const initialSlugHandledRef = useRef(false);
        const latestLoadRequestRef = useRef(0);
        const latestProcedureRequestRef = useRef(0);
        const [loadingProcedureDetail, setLoadingProcedureDetail] = useState(false);
        const queryClient = useQueryClient();
        const initialListingSeededLocaleRef = useRef<string | null>(null);
        const autoPrefetchedProcedureSlugsRef = useRef<Set<string>>(new Set());
        const categoryLabelResolverRef = useRef(resolveCategoryLabel);
        const subcategoryLabelResolverRef = useRef(resolveSubcategoryLabel);
        const baseProceduresQueryKey = useMemo(
            () => getProceduresQueryKey(currentLang),
            [currentLang]
        );
        const procedureCategoriesQueryKey = useMemo(
            () => getProcedureCategoriesQueryKey(currentLang),
            [currentLang]
        );

        useEffect(() => {
            categoryLabelResolverRef.current = resolveCategoryLabel;
            subcategoryLabelResolverRef.current = resolveSubcategoryLabel;
        }, [resolveCategoryLabel, resolveSubcategoryLabel]);

        if (hasInitialListingData && initialListingSeededLocaleRef.current !== currentLang) {
            queryClient.setQueryData(
                baseProceduresQueryKey,
                buildSuccessResponse(initialProcedures)
            );
            queryClient.setQueryData(
                procedureCategoriesQueryKey,
                buildSuccessResponse(initialCategories)
            );
            initialListingSeededLocaleRef.current = currentLang;
        }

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
                // Prefetch procedure detail with embedded media — resolved instantly by
                // ensureQueryData on click. Single request covers both data and assets.
                void queryClient.prefetchQuery({
                    queryKey: ['procedure', slug, currentLang],
                    queryFn: () => adminApi.getProcedure(slug, currentLang, { includeMedia: true }),
                    staleTime: STALE.content,
                });
                // Warm the browser image cache so the hero image renders instantly.
                const allItems = categories.flatMap((c) => [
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
            const trimmedSearch = debouncedSearchQuery.trim();
            const proceduresQueryKey = getProceduresQueryKey(currentLang, trimmedSearch);
            const categoriesQueryKey = getProcedureCategoriesQueryKey(currentLang);
            const cachedProcedures =
                queryClient.getQueryData<ApiResponse<Procedure[]>>(proceduresQueryKey);
            const cachedDbCategories =
                queryClient.getQueryData<ApiResponse<DbProcedureCategory[]>>(categoriesQueryKey);
            const proceduresQueryState =
                queryClient.getQueryState<ApiResponse<Procedure[]>>(proceduresQueryKey);
            const categoriesQueryState =
                queryClient.getQueryState<ApiResponse<DbProcedureCategory[]>>(categoriesQueryKey);
            const hasCachedListing = Boolean(cachedProcedures && cachedDbCategories);
            const hasRenderableData = categories.length > 0;

            try {
                setError(null);

                if (hasCachedListing) {
                    const procedures = cachedProcedures?.data || [];
                    const dbCats = cachedDbCategories?.data || [];
                    setCategories(
                        procedures.length > 0
                            ? formatProceduresToCategories(procedures, dbCats, {
                                  resolveCategoryLabel: categoryLabelResolverRef.current,
                                  resolveSubcategoryLabel: subcategoryLabelResolverRef.current,
                              })
                            : []
                    );
                    setHasLoadedOnce(true);
                }

                const isListingFresh =
                    hasCachedListing &&
                    isQueryFresh(proceduresQueryState?.dataUpdatedAt, STALE.content) &&
                    isQueryFresh(categoriesQueryState?.dataUpdatedAt, STALE.content);

                if (isListingFresh) {
                    setLoading(false);
                    return;
                }

                if (!hasCachedListing && !hasRenderableData) {
                    setLoading(true);
                }

                const [proceduresRes, dbCategoriesRes] = await Promise.all([
                    queryClient.fetchQuery({
                        queryKey: proceduresQueryKey,
                        queryFn: () =>
                            adminApi.getProcedures({
                                activeOnly: true,
                                lang: currentLang,
                                search: trimmedSearch || undefined,
                            }),
                        staleTime: STALE.content,
                    }),
                    queryClient.fetchQuery({
                        queryKey: categoriesQueryKey,
                        queryFn: () => adminApi.getProcedureCategories(true),
                        staleTime: STALE.content,
                    }),
                ]);

                if (latestLoadRequestRef.current !== requestId) {
                    return;
                }

                const procedures = proceduresRes.data || [];
                const dbCats = dbCategoriesRes.data || [];

                if (procedures.length > 0) {
                    const formattedCategories = formatProceduresToCategories(procedures, dbCats, {
                        resolveCategoryLabel: categoryLabelResolverRef.current,
                        resolveSubcategoryLabel: subcategoryLabelResolverRef.current,
                    });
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
        }, [currentLang, debouncedSearchQuery, queryClient]);

        useEffect(() => {
            loadProcedures();
        }, [loadProcedures]);

        useEffect(() => {
            if (!hasLoadedOnce || typeof window === 'undefined') {
                return;
            }

            let timeoutId: ReturnType<typeof setTimeout> | undefined;
            let idleId: number | undefined;

            const runPreload = () => {
                preloadProcedureModalChunk();
            };

            if ('requestIdleCallback' in window) {
                idleId = (
                    window as Window & {
                        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                    }
                ).requestIdleCallback(runPreload, { timeout: 2000 });
            } else {
                timeoutId = setTimeout(runPreload, 0);
            }

            return () => {
                if (timeoutId) {
                    clearTimeout(timeoutId);
                }

                if (typeof idleId === 'number' && 'cancelIdleCallback' in window) {
                    (
                        window as Window & {
                            cancelIdleCallback: (id: number) => void;
                        }
                    ).cancelIdleCallback(idleId);
                }
            };
        }, [hasLoadedOnce]);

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
                    // Media assets are embedded in the response via include_media=true.
                    const response = await queryClient.ensureQueryData<ApiResponse<Procedure>>({
                        queryKey: ['procedure', procedureSlug, currentLang],
                        queryFn: () =>
                            adminApi.getProcedure(procedureSlug, currentLang, {
                                includeMedia: true,
                            }),
                        staleTime: STALE.content,
                    });

                    if (latestProcedureRequestRef.current !== requestId || !response.data) {
                        return;
                    }

                    const fullProcedure = response.data;
                    const faqs = fullProcedure.normalizedFaqs ?? [];
                    const structuredSections = fullProcedure.normalizedStructuredSections ?? [];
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
                        mediaAssets: (fullProcedure.mediaAssets ?? []).map((asset) => ({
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

        const flatVisibleItems = useMemo<ProcedureItemView[]>(() => {
            if (isSearchActive) {
                return flatSearchResults.map(({ item }) => item);
            }
            return filteredCategories.flatMap((category) => [
                ...(category.items ?? []),
                ...(category.subcategories ?? []).flatMap((sub) => sub.items),
            ]);
        }, [isSearchActive, flatSearchResults, filteredCategories]);

        const visibleProcedureSlugs = useMemo(() => {
            const orderedSlugs = flatVisibleItems.map((item) => item.key);
            return Array.from(new Set(orderedSlugs)).slice(0, PROCEDURE_PREFETCH_LIMIT);
        }, [flatVisibleItems]);

        useEffect(() => {
            if (!hasLoadedOnce || typeof window === 'undefined') {
                return;
            }

            const queue = visibleProcedureSlugs.filter(
                (slug) => !autoPrefetchedProcedureSlugsRef.current.has(slug)
            );

            if (queue.length === 0) {
                return;
            }

            let timeoutId: ReturnType<typeof setTimeout> | undefined;
            let idleId: number | undefined;
            let cancelled = false;
            let nextIndex = 0;

            const scheduleNextPrefetch = () => {
                if (cancelled || nextIndex >= queue.length) {
                    return;
                }

                const runPrefetch = () => {
                    if (cancelled || nextIndex >= queue.length) {
                        return;
                    }

                    const slug = queue[nextIndex++];
                    autoPrefetchedProcedureSlugsRef.current.add(slug);
                    prefetchProcedureData(slug);
                    scheduleNextPrefetch();
                };

                if ('requestIdleCallback' in window) {
                    idleId = (
                        window as Window & {
                            requestIdleCallback: (
                                cb: () => void,
                                opts?: { timeout: number }
                            ) => number;
                        }
                    ).requestIdleCallback(runPrefetch, { timeout: 2000 });
                } else {
                    timeoutId = setTimeout(runPrefetch, 0);
                }
            };

            scheduleNextPrefetch();

            return () => {
                cancelled = true;

                if (timeoutId) {
                    clearTimeout(timeoutId);
                }

                if (typeof idleId === 'number' && 'cancelIdleCallback' in window) {
                    (
                        window as Window & {
                            cancelIdleCallback: (id: number) => void;
                        }
                    ).cancelIdleCallback(idleId);
                }
            };
        }, [hasLoadedOnce, prefetchProcedureData, visibleProcedureSlugs]);

        const handleModalClose = useCallback(() => {
            setSelectedProcedure(null);
            setLoadingProcedureDetail(false);
            updateBrowserPath(buildProceduresBasePath(pathname, currentLang), true);
        }, [currentLang, pathname, setSelectedProcedure, updateBrowserPath]);

        const currentProcedureIndex = useMemo(() => {
            if (!selectedProcedure) return -1;
            return flatVisibleItems.findIndex((item) => item.key === selectedProcedure.slug);
        }, [flatVisibleItems, selectedProcedure]);

        const hasPrevProcedure = currentProcedureIndex > 0;
        const hasNextProcedure =
            currentProcedureIndex >= 0 && currentProcedureIndex < flatVisibleItems.length - 1;

        const handleNavigateProcedure = useCallback(
            async (direction: 'prev' | 'next') => {
                if (currentProcedureIndex === -1) return;
                const nextIndex =
                    direction === 'prev' ? currentProcedureIndex - 1 : currentProcedureIndex + 1;
                if (nextIndex < 0 || nextIndex >= flatVisibleItems.length) return;
                const nextItem = flatVisibleItems[nextIndex];
                await openProcedureBySlug(nextItem.key, nextItem, {
                    updateUrl: true,
                    replaceHistory: true,
                });
            },
            [currentProcedureIndex, flatVisibleItems, openProcedureBySlug]
        );

        const clearInteractiveFilters = useCallback(() => {
            setSearchQuery('');
            setSelectedDoctorId(null);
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
        }, [pricingDoctors, searchQuery, selectedDoctorId, t]);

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
                        <PricingHeaderPanel
                            pricingDoctors={pricingDoctors}
                            selectedCurrency="PLN"
                            selectedDoctorId={selectedDoctorId}
                            searchQuery={searchQuery}
                            priceListFetching={loading}
                            onSearchChange={setSearchQuery}
                            onCurrencyChange={() => {}}
                            onDoctorSelect={setSelectedDoctorId}
                            onClearFilters={clearInteractiveFilters}
                            filterChips={filterChips}
                            t={t}
                            showCurrencySelector={false}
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
                                    categories={filteredCategories}
                                    expandedCategory={expandedCategory}
                                    expandedSubcategory={expandedSubcategory}
                                    onCategoryToggle={handleCategoryToggle}
                                    onSubcategoryToggle={handleSubcategoryToggle}
                                    onProcedureClick={handleProcedureClickWithData}
                                    onPrefetchData={prefetchProcedureData}
                                />
                            )}
                        </div>

                        {/* Pre-instantiate the modal component once the listing is loaded so
                            it is already in the React tree when a card is clicked.
                            ProcedureModalBridge renders nothing (TreatmentProcedureModal is
                            open={false}) until selectedProcedure is set, but all hooks are
                            already initialised — eliminating instantiation cost on first open. */}
                        {hasLoadedOnce && (
                            <ProcedureModal
                                selectedItem={selectedProcedure}
                                onClose={handleModalClose}
                                loading={loadingProcedureDetail}
                                hasPrev={hasPrevProcedure}
                                hasNext={hasNextProcedure}
                                onNavigatePrev={
                                    hasPrevProcedure
                                        ? () => void handleNavigateProcedure('prev')
                                        : undefined
                                }
                                onNavigateNext={
                                    hasNextProcedure
                                        ? () => void handleNavigateProcedure('next')
                                        : undefined
                                }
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
